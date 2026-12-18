import fs from 'fs';
import path from 'path';
import pg from 'pg';

for (const file of ['.env.local', '.env']) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not configured');

const client = new pg.Client({
  connectionString,
  ssl: true,
});

const ddlPath = path.resolve(process.cwd(), 'docs/db/escape-ddl.sql');
const sql = fs.readFileSync(ddlPath, 'utf8');

try {
  await client.connect();
  console.log('Connected!');
  await client.query(sql);
  console.log('Database schema applied successfully from docs/db/escape-ddl.sql!');
} catch (err) {
  console.error('Error:', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
