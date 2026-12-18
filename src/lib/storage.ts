import { trpcVanillaClient } from "@/trpc/client";
import type { StorageFolder } from "./storage-folders";

export async function uploadToStorage(file: File, folder: StorageFolder): Promise<string | null> {
  try {
    const result = await trpcVanillaClient.create.uploadURL.mutate({
      folder,
      contentType: file.type,
      extension: file.name.split(".").pop() ?? "",
      size: file.size,
    });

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
