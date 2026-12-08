"use server";
import crypto from "crypto";
import { auth } from "@/lib/auth/server";
import { cdnUrl, STORAGE_PREFIX } from "@/lib/cdn";
import { query } from "@/lib/db";
import { createPresignedUploadURL } from "@/lib/r2";
import { STORAGE_FOLDERS, type StorageFolder } from "@/lib/storage-folders";

const IMAGE_TYPES: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/avif": ["avif"],
};

const MAX_BYTES = 10 * 1024 * 1024;

interface UploadRequest {
  folder: StorageFolder;
  contentType: string;
  extension: string;
  size: number;
}

type UploadURLResult =
  | { success: true; uploadUrl: string; publicUrl: string }
  | { success: false; error: string };

async function isAdmin(): Promise<boolean> {
  const { data } = await auth.getSession();
  const email = data?.user?.email;
  if (!email) return false;
  const { rows } = await query("SELECT 1 FROM admin_users WHERE email = $1 LIMIT 1", [email]);
  return rows.length > 0;
}

export async function createUploadURL(req: UploadRequest): Promise<UploadURLResult> {
  if (!(await isAdmin())) {
    return { success: false, error: "Not authorized to upload." };
  }
  if (!STORAGE_FOLDERS.includes(req.folder)) {
    return { success: false, error: "Unknown upload folder." };
  }
  const extension = req.extension.toLowerCase();
  if (!IMAGE_TYPES[req.contentType]?.includes(extension)) {
    return { success: false, error: "This file type is not allowed." };
  }
  if (!Number.isInteger(req.size) || req.size <= 0 || req.size > MAX_BYTES) {
    return { success: false, error: "File must be smaller than 10MB." };
  }

  const unique = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const key = `${STORAGE_PREFIX}/${req.folder}/${unique}.${extension}`;

  return {
    success: true,
    uploadUrl: await createPresignedUploadURL(key, req.contentType),
    publicUrl: cdnUrl(key),
  };
}
