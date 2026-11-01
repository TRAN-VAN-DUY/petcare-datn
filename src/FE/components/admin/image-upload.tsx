import { useId, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/FE/lib/errors";
import { uploadImage, type UploadFolder } from "@/FE/services/upload.service";
import { AdminButton } from "@/FE/components/admin/admin-ui";

/** Chọn ảnh, tải lên POST /uploads/image và trả URL qua onChange */
export function ImageUpload({
  label,
  value,
  onChange,
  folder,
  alt,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: UploadFolder;
  alt: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      onChange(await uploadImage(file, folder));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-secondary">
          {uploading ? (
            <Loader2
              className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden
            />
          ) : value ? (
            <img
              src={value}
              alt={alt}
              width={112}
              height={80}
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <ImagePlus className="size-6 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="peer sr-only"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          <label
            htmlFor={id}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:bg-secondary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2"
          >
            <ImagePlus className="size-4" aria-hidden />
            {value ? "Đổi ảnh" : "Chọn ảnh"}
          </label>
          {value && (
            <AdminButton variant="ghost" icon={Trash2} onClick={() => onChange("")}>
              Bỏ ảnh
            </AdminButton>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">JPG, PNG hoặc WebP, tối đa 2 MB.</p>
    </div>
  );
}
