import { createClient } from "./client";

const BUCKET_NAME = "snapbooth-photos";

/**
 * Upload a finished photo strip to the private Supabase bucket.
 * The signed-in user's ID is used as the first folder in the object path.
 * Storage RLS policies should restrict users to their own folder.
 */
export async function uploadPhotoStrip(
  userId: string,
  blob: Blob,
  fileName: string
) {
  if (!userId) throw new Error("A signed-in user is required to upload photos.");

  const supabase = createClient();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${userId}/${Date.now()}-${safeName}`;

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(path, blob, {
      contentType: blob.type || "image/png",
      upsert: false,
    });

  if (error) throw error;
  return data;
}
