import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, PawPrint, Plus } from "lucide-react";
import { vi } from "react-day-picker/locale";
import { Button } from "@/FE/components/ui/button";
import { Label } from "@/FE/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/FE/components/ui/popover";
import { Calendar } from "@/FE/components/ui/calendar";
import { Hint, focusRing, quick } from "@/FE/components/customer/booking/booking-parts";
import {
  dateToIso,
  formatDuration,
  hhmm,
  isoToDate,
  lastBookableDay,
  longDate,
  toMinutes,
} from "@/FE/components/customer/booking/booking-format";
import type { BookingSlots } from "@/FE/hooks/queries/use-public";
import { errorMessage } from "@/FE/lib/errors";
import { todayVN } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { Doctor, Pet } from "@/FE/types";

// Các ô chọn của khối Thông tin lịch hẹn: bé cưng → ngày → giờ → bác sĩ

/** Bé cưng: danh sách Thú cưng của tôi */
export function PetField({
  pets,
  loading,
  petId,
  onChange,
}: {
  pets: Pet[];
  loading: boolean;
  petId: string;
  onChange: (petId: string) => void;
}) {
  return (
    <div className="space-y-2 sm:col-span-2">
      <Label htmlFor="pet">Bé cưng</Label>
      {loading ? (
        <div className="h-12 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
      ) : pets.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-surface-2/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-sm">
            <PawPrint className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <span className="block font-semibold">Bạn chưa có bé cưng nào trong danh sách</span>
              <span className="text-muted-foreground">
                Thêm bé ở mục Thú cưng của tôi rồi quay lại đặt lịch nhé.
              </span>
            </span>
          </p>
          <Button asChild className="h-11 shrink-0 gap-2 rounded-xl">
            <Link to="/thu-cung">
              <Plus className="size-4" />
              Thêm thú cưng
            </Link>
          </Button>
        </div>
      ) : (
        <Select value={petId} onValueChange={onChange}>
          <SelectTrigger id="pet" className="h-12 rounded-xl">
            <SelectValue placeholder="Chọn bé cưng của bạn" />
          </SelectTrigger>
          <SelectContent>
            {pets.map((p) => (
              <SelectItem key={p.id} value={String(p.id)} className="min-h-11">
                {p.name} · {p.species}
                {p.breed ? ` · ${p.breed}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}

/** Ngày: từ hôm nay tới hết 30 ngày, trừ Chủ nhật */
export function BookingDateField({
  date,
  onChange,
}: {
  date: string;
  onChange: (date: string) => void;
}) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor="date">Ngày hẹn</Label>
      <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
        <PopoverTrigger asChild>
          <button
            id="date"
            type="button"
            className={cn(
              `flex h-12 w-full items-center gap-2.5 rounded-xl border border-input bg-background px-3 text-left text-sm transition-colors hover:border-primary/50 ${quick} ${focusRing}`,
              !date && "text-muted-foreground",
            )}
          >
            <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="flex-1 truncate">{date ? longDate(date) : "Chọn ngày"}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            locale={vi}
            selected={date ? isoToDate(date) : undefined}
            onSelect={(day) => {
              if (!day) return;
              onChange(dateToIso(day));
              setCalendarOpen(false);
            }}
            disabled={[
              { before: isoToDate(todayVN()) },
              { after: lastBookableDay() },
              { dayOfWeek: [0] },
            ]}
            defaultMonth={date ? isoToDate(date) : isoToDate(todayVN())}
          />
        </PopoverContent>
      </Popover>
      <p className="text-xs text-muted-foreground">Chủ nhật phòng khám nghỉ.</p>
    </div>
  );
}

type SlotsQuery = {
  isFetching: boolean;
  isError: boolean;
  isSuccess: boolean;
  error: unknown;
  refetch: () => unknown;
};

/** Giờ: các giờ còn ít nhất một bác sĩ rảnh suốt tổng thời gian dịch vụ */
export function SlotField({
  date,
  slot,
  onChange,
  slots,
  slotsQuery,
  totalMinutes,
}: {
  date: string;
  slot: string;
  onChange: (slot: string) => void;
  slots: BookingSlots["slots"];
  slotsQuery: SlotsQuery;
  totalMinutes: number;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor="slot">Giờ hẹn</Label>
      <Select
        value={slot}
        onValueChange={onChange}
        disabled={!date || slotsQuery.isFetching || slotsQuery.isError || slots.length === 0}
      >
        <SelectTrigger id="slot" className="h-12 rounded-xl">
          <SelectValue
            placeholder={
              !date
                ? "Chọn ngày trước"
                : slotsQuery.isError
                  ? "Chưa tải được khung giờ"
                  : slotsQuery.isFetching
                    ? "Đang tải khung giờ…"
                    : slots.length === 0
                      ? "Hết khung giờ trống"
                      : "Chọn giờ"
            }
          />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {slots.map((item) => (
            <SelectItem key={item.time} value={item.time} className="min-h-11">
              <span className="tabular-nums">
                {item.time} – {hhmm(toMinutes(item.time) + totalMinutes)}
              </span>
              {item.doctorCount !== undefined && (
                <span className="ml-2 text-xs text-muted-foreground">
                  {item.doctorCount} bác sĩ rảnh
                </span>
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {date && totalMinutes > 0 && (
        <p className="text-xs text-muted-foreground">
          Mỗi khung dài {formatDuration(totalMinutes)} theo các dịch vụ đã chọn.
        </p>
      )}
    </div>
  );
}

/** Báo lỗi tải khung giờ, hoặc ngày đã hết giờ trống (chiếm cả hàng) */
export function SlotNotices({
  date,
  slots,
  slotsQuery,
}: {
  date: string;
  slots: BookingSlots["slots"];
  slotsQuery: SlotsQuery;
}) {
  return (
    <>
      {date && slotsQuery.isError && (
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Hint warn>{errorMessage(slotsQuery.error)}</Hint>
          <Button variant="outline" className="h-11" onClick={() => void slotsQuery.refetch()}>
            Thử lại
          </Button>
        </div>
      )}
      {date && slotsQuery.isSuccess && !slotsQuery.isFetching && slots.length === 0 && (
        <div className="sm:col-span-2">
          <Hint warn>Ngày này không còn khung giờ trống. Bạn chọn ngày khác nhé.</Hint>
        </div>
      )}
    </>
  );
}

/**
 * Bác sĩ: hiện sau khi chọn giờ, gồm các bác sĩ rảnh trong toàn bộ khoảng thời gian.
 * Token "base" 300ms cho bước mới hiện ra (lớp admin-enter dùng chung trong styles.css).
 */
export function DoctorField({
  doctors,
  loading,
  isError,
  error,
  doctorId,
  onChange,
}: {
  doctors: Doctor[];
  loading: boolean;
  isError: boolean;
  error: unknown;
  doctorId: string;
  onChange: (doctorId: string) => void;
}) {
  return (
    <div className="admin-enter space-y-2 sm:col-span-2">
      <Label htmlFor="doctor">Bác sĩ</Label>
      {loading ? (
        <div className="h-12 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
      ) : isError ? (
        <Hint warn>{errorMessage(error)}</Hint>
      ) : doctors.length === 0 ? (
        <Hint warn>Không còn bác sĩ rảnh vào giờ này. Bạn chọn giờ hoặc ngày khác nhé.</Hint>
      ) : (
        <Select value={doctorId} onValueChange={onChange}>
          <SelectTrigger id="doctor" className="h-12 rounded-xl">
            <SelectValue placeholder={`Chọn bác sĩ (${doctors.length} bác sĩ rảnh)`} />
          </SelectTrigger>
          <SelectContent>
            {doctors.map((d) => (
              <SelectItem key={d.id} value={String(d.id)} className="min-h-11">
                <span className="flex items-center gap-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/12 text-xs font-bold text-primary">
                    {d.avatar_url ? (
                      <img
                        src={d.avatar_url}
                        alt={`Ảnh chân dung ${d.full_name}`}
                        width={56}
                        height={56}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="size-full object-cover object-top"
                      />
                    ) : (
                      d.full_name.trim().split(" ").at(-1)?.[0]
                    )}
                  </span>
                  {d.full_name}
                  {!!d.experience_years && (
                    <span className="text-xs text-muted-foreground">
                      · {d.experience_years} năm kinh nghiệm
                    </span>
                  )}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
