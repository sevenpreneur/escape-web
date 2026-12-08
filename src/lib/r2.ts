import "server-only";

import { AwsClient } from "aws4fetch";

const R2_BUCKET_NAME = "sevenpreneur";
const PRESIGNED_URL_TTL_SECONDS = 60 * 10;

let client: AwsClient | null = null;

function getEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not configured`);
  }
  return value;
}

function getClient(): AwsClient {
  if (!client) {
    client = new AwsClient({
      accessKeyId: getEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: getEnv("R2_SECRET_ACCESS_KEY"),
      service: "s3",
      region: "auto",
    });
  }
  return client;
}

function objectEndpoint(key: string): URL {
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return new URL(
    `https://${getEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${R2_BUCKET_NAME}/${encodedKey}`
  );
}

export async function createPresignedUploadURL(
  key: string,
  contentType: string
): Promise<string> {
  const url = objectEndpoint(key);
  url.searchParams.set("X-Amz-Expires", String(PRESIGNED_URL_TTL_SECONDS));
  // allHeaders signs Content-Type so the browser cannot upload a different type.
  const signed = await getClient().sign(url.toString(), {
    method: "PUT",
    headers: { "Content-Type": contentType },
    aws: { signQuery: true, allHeaders: true },
  });
  return signed.url;
}
