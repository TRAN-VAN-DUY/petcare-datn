import { http } from "./http-client";
import { ApiError } from "@/FE/lib/errors";

export type UploadFolder = "pets" | "services" | "avatars" | "posts";

/** Tải ảnh (JPG, PNG, WebP, tối đa 2 MB) lên Cloudinary qua backend, trả về URL ảnh */
export async function uploadImage(file: File, folder: UploadFolder) {
  if (file.size > 2 * 1024 * 1024) throw new ApiError(400, "Ảnh tối đa 2 MB.");
  const form = new FormData();
  form.append("file", file);
  const data = await http.upload<{ url: string }>("/uploads/image", form, { folder });
  return data.url;
}
