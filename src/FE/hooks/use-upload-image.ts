import { useMutation } from "@tanstack/react-query";
import { uploadImage, type UploadFolder } from "@/FE/services/upload.service";

export type { UploadFolder };

/** Tải ảnh lên (ảnh bé cưng, ảnh đại diện, ảnh dịch vụ, ảnh bài viết); mutateAsync trả về URL ảnh */
export function useUploadImage() {
  return useMutation({
    mutationFn: ({ file, folder }: { file: File; folder: UploadFolder }) =>
      uploadImage(file, folder),
  });
}
