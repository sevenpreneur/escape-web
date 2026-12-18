import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

for (const file of ['.env.local', '.env']) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not configured');
if (new URL(connectionString).hostname.includes('-pooler.')) {
  throw new Error('Set DIRECT_URL to a direct connection for migrations');
}

const client = new pg.Client({ connectionString, ssl: true });
const migrationsPath = path.resolve('docs/db/migrations');
const migrations = fs.readdirSync(migrationsPath)
  .filter((file) => /^\d+_.+\.sql$/.test(file))
  .sort();

try {
  await client.connect();
  await client.query("SELECT pg_advisory_lock(hashtext('escape-schema-migrations'))");
  for (const file of migrations) {
    console.log(`Applying ${file}`);
    // Numbered SQL files own their transaction and must be idempotent.
    await client.query(fs.readFileSync(path.join(migrationsPath, file), 'utf8'));
  }
  console.log('Database migrations applied successfully.');
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
} finally {
  // Closing the session also releases the advisory lock.
  await client.end();
}
