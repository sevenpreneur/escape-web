export const CDN_BASE_URL = "https://cdn.sevenpreneur.com";

// Escape files live under this prefix in the shared sevenpreneur R2 bucket.
export const STORAGE_PREFIX = "escape";

export function cdnUrl(key: string): string {
  return `${CDN_BASE_URL}/${key.replace(/^\/+/, "")}`;
}
