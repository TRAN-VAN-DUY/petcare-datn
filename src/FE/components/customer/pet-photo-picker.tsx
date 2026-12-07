import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { ImagePlus, RefreshCw, X } from "lucide-react";
import { cn } from "@/FE/lib/utils";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

/**
 * Thu nhỏ ảnh còn cạnh dài tối đa 800px và đổi sang WebP trước khi tải lên (nhẹ, tải nhanh).
 * Trình duyệt không hỗ trợ WebP thì giữ JPEG.
 */
export async function shrinkPhoto(file: File, maxSide = 800): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  return (await toBlob("image/webp")) ?? (await toBlob("image/jpeg")) ?? file;
}

/**
 * Ô chọn ảnh thú cưng: bấm để chọn hoặc kéo thả ảnh vào, xem trước, đổi/bỏ ảnh.
 * Chỉ nhận JPG, PNG, WebP tối đa 5MB; báo lỗi ngay dưới ô.
 */
export function PetPhotoPicker({
  file,
  onChange,
  existingUrl = null,
  onRemoveExisting,
  label = "Ảnh bé cưng",
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  /** Ảnh đang có (khi sửa thông tin bé); chọn ảnh mới sẽ thay ảnh này */
  existingUrl?: string | null;
  onRemoveExisting?: () => void;
  label?: string;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  // Tạo và dọn đường dẫn xem trước khi đổi ảnh
  useEffect(() => {
    if (!file) {
      setFilePreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const preview = filePreview ?? existingUrl;

  const pick = (next: File | undefined) => {
    if (!next) return;
    if (!ACCEPT.includes(next.type)) {
      setError("Chỉ nhận ảnh JPG, PNG hoặc WebP.");
      return;
    }
    if (next.size > MAX_BYTES) {
      setError("Ảnh lớn hơn 5MB, bạn chọn ảnh khác nhé.");
      return;
    }
    setError("");
    onChange(next);
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files[0]);
  };

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">{label}</span>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPT.join(",")}
        className="sr-only"
        onChange={(event) => {
          pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {preview ? (
        <div className="relative overflow-hidden rounded-2xl ring-1 ring-border">
          <img
            src={preview}
            alt="Ảnh xem trước của bé cưng"
            width={800}
            height={600}
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 bg-linear-to-t from-black/60 to-transparent p-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full bg-background/90 px-3 text-sm font-medium backdrop-blur transition-colors hover:bg-background ${quick} ${focusRing}`}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Đổi ảnh
            </button>
            <button
              type="button"
              aria-label="Bỏ ảnh"
              onClick={() => (file ? onChange(null) : onRemoveExisting?.())}
              className={`flex size-11 items-center justify-center rounded-full bg-background/90 backdrop-blur transition-colors hover:text-destructive ${quick} ${focusRing}`}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            `flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 text-center transition-colors ${quick} ${focusRing}`,
            dragging
              ? "border-primary bg-primary/[0.06]"
              : "border-border bg-surface-2/40 hover:border-primary/50",
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-primary/12 text-primary">
            <ImagePlus className="size-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold">Bấm để chọn ảnh hoặc kéo ảnh vào đây</span>
          <span className="text-xs text-muted-foreground">JPG, PNG, WebP · tối đa 5MB</span>
        </label>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
