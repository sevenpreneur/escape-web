import crypto from "crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { cdnUrl, STORAGE_PREFIX } from "@/lib/cdn";
import { createPresignedUploadURL } from "@/lib/r2";
import { STORAGE_FOLDERS } from "@/lib/storage-folders";
import { adminProcedure } from "@/trpc/init";

const IMAGE_TYPES: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/avif": ["avif"],
};

const MAX_BYTES = 10 * 1024 * 1024;

export const createStorage = {
  uploadURL: adminProcedure
    .input(
      z.object({
        folder: z.enum(STORAGE_FOLDERS),
        contentType: z.string().min(1),
        extension: z.string().min(1),
        size: z.number().int().positive().max(MAX_BYTES),
      })
    )
    .mutation(async ({ input }) => {
      const extension = input.extension.toLowerCase();
      if (!IMAGE_TYPES[input.contentType]?.includes(extension)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This file type is not allowed.",
        });
      }

      const unique = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
      const key = `${STORAGE_PREFIX}/${input.folder}/${unique}.${extension}`;

      return {
        uploadUrl: await createPresignedUploadURL(key, input.contentType),
        publicUrl: cdnUrl(key),
      };
    }),
};
