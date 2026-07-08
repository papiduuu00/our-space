import { PHOTO_BUCKET } from "./constants";

/** Public URL for any file in a public Supabase Storage bucket. */
export function bucketUrl(bucket: string, path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/${bucket}/${path}`;
}

/** Public URL for a photo stored in the meal-photos bucket. */
export function photoUrl(path: string) {
  return bucketUrl(PHOTO_BUCKET, path);
}

export function fileExt(name: string) {
  const parts = name.split(".");
  return parts.length > 1 ? parts.pop()!.toLowerCase() : "jpg";
}
