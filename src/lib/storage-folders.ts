export const STORAGE_FOLDERS = ["banner", "events", "hero", "merch", "playlist"] as const;

export type StorageFolder = (typeof STORAGE_FOLDERS)[number];
