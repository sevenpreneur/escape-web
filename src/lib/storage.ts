import { createUploadURL } from "@/app/admin/storage-actions";
import type { StorageFolder } from "./storage-folders";

export async function uploadToStorage(file: File, folder: StorageFolder): Promise<string | null> {
  try {
    const result = await createUploadURL({
      folder,
      contentType: file.type,
      extension: file.name.split(".").pop() ?? "",
      size: file.size,
    });
    if ("error" in result) {
      console.error("Storage upload error:", result.error);
      return null;
    }

    const response = await fetch(result.uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    });
    if (!response.ok) {
      console.error("Storage upload error: status", response.status);
      return null;
    }
    return result.publicUrl;
  } catch (error) {
    console.error("Storage upload error:", error);
    return null;
  }
}
