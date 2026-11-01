import { CalendarDays } from "lucide-react";
import { useRef, useState } from "react";
import { Input } from "@/FE/components/ui/input";
import { formatDateDMY, parseDateDMY } from "@/FE/lib/pet-format";

// Ô ngày hiển thị dd/mm/yyyy, gõ tay được; nút lịch mở bộ chọn ngày gốc của trình duyệt.
// value và onChange dùng định dạng "YYYY-MM-DD" (rỗng nếu chưa chọn).
export function DateField({
  id,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value ? formatDateDMY(value) : "");
  const [lastValue, setLastValue] = useState(value);

  // Đồng bộ lại chữ hiển thị khi giá trị đổi từ bên ngoài (ví dụ bấm tuần trước/sau).
  if (value !== lastValue) {
    setLastValue(value);
    setText(value ? formatDateDMY(value) : "");
  }

  const handleText = (raw: string) => {
    setText(raw);
    if (raw.trim() === "") {
      onChange("");
      return;
    }
    const iso = parseDateDMY(raw);
    if (iso) onChange(iso);
  };

  const handleBlur = () => {
    setText(value ? formatDateDMY(value) : "");
  };

  const openPicker = () => {
    const picker = pickerRef.current;
    if (!picker) return;
    if (typeof picker.showPicker === "function") {
      picker.showPicker();
    } else {
      picker.focus();
    }
  };

  return (
    <div className="relative">
      <Input
        id={id}
        aria-label={ariaLabel}
        inputMode="numeric"
        placeholder="dd/mm/yyyy"
        maxLength={10}
        value={text}
        onChange={(event) => handleText(event.target.value)}
        onBlur={handleBlur}
        className={`pr-12 ${className ?? ""}`}
      />
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="pointer-events-none absolute right-0 top-0 h-px w-px opacity-0"
      />
      <button
        type="button"
        aria-label="Mở lịch chọn ngày"
        onClick={openPicker}
        className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
      >
        <CalendarDays className="size-4" />
      </button>
    </div>
  );
}
