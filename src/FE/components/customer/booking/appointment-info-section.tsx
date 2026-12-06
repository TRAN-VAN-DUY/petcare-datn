import { QrCode, Store } from "lucide-react";
import { Label } from "@/FE/components/ui/label";
import { Textarea } from "@/FE/components/ui/textarea";
import { FieldError, focusRing, quick } from "@/FE/components/customer/booking/booking-parts";
import { ChosenServices } from "@/FE/components/customer/booking/chosen-services";
import {
  BookingDateField,
  DoctorField,
  PetField,
  SlotField,
  SlotNotices,
} from "@/FE/components/customer/booking/schedule-fields";
import type {
  BookingSlots,
  useBookingDoctors,
  useBookingSlots,
} from "@/FE/hooks/queries/use-public";
import { cn } from "@/FE/lib/utils";
import type { Doctor, PaymentMethod, Pet, Service } from "@/FE/types";

const PAYMENT_OPTIONS = [
  {
    id: "ONLINE",
    icon: QrCode,
    title: "Thanh toán online",
    text: "Quét mã QR chuyển khoản ngay sau khi bấm Đặt lịch.",
  },
  {
    id: "COUNTER",
    icon: Store,
    title: "Thanh toán tại quầy",
    text: "Trả tiền khi đưa bé đến phòng khám.",
  },
] as const;

/** Thông tin lịch hẹn: dịch vụ → bé cưng → ngày → giờ → bác sĩ → thanh toán → ghi chú */
export function AppointmentInfoSection({
  chosen,
  catalogLoading,
  droppedCount = 0,
  totalMinutes,
  totalPrice,
  pets,
  petsLoading,
  petId,
  onPetChange,
  date,
  onDateChange,
  slot,
  onSlotChange,
  slots,
  slotsQuery,
  doctorsQuery,
  freeDoctors,
  doctorId,
  onDoctorChange,
  payment,
  onPaymentChange,
  note,
  onNoteChange,
  errors = {},
  returnTo,
}: {
  returnTo: string;
  /** Lời nhắc cho các ô bắt buộc chưa điền (chỉ có sau khi bấm Xác nhận) */
  errors?: Partial<Record<"pet" | "date" | "slot" | "doctor" | "payment", string>>;
  chosen: Service[];
  catalogLoading: boolean;
  /** Số dịch vụ trên URL không còn cung cấp, đã bị bỏ khỏi danh sách */
  droppedCount?: number;
  totalMinutes: number;
  totalPrice: number;
  pets: Pet[];
  petsLoading: boolean;
  petId: string;
  onPetChange: (petId: string) => void;
  date: string;
  onDateChange: (date: string) => void;
  slot: string;
  onSlotChange: (slot: string) => void;
  slots: BookingSlots["slots"];
  slotsQuery: ReturnType<typeof useBookingSlots>;
  doctorsQuery: ReturnType<typeof useBookingDoctors>;
  freeDoctors: Doctor[];
  doctorId: string;
  onDoctorChange: (doctorId: string) => void;
  payment: PaymentMethod | "";
  onPaymentChange: (payment: PaymentMethod) => void;
  note: string;
  onNoteChange: (note: string) => void;
}) {
  return (
    <section
      data-reveal
      className="rounded-3xl bg-card p-5 shadow-[0_16px_40px_-34px_rgb(0_0_0/0.5)] ring-1 ring-border sm:p-6"
    >
      <h2 className="font-display text-lg font-bold tracking-[-0.01em]">Thông tin lịch hẹn</h2>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <ChosenServices
          chosen={chosen}
          loading={catalogLoading}
          droppedCount={droppedCount}
          totalMinutes={totalMinutes}
          totalPrice={totalPrice}
        />
        <PetField
          pets={pets}
          loading={petsLoading}
          petId={petId}
          onChange={onPetChange}
          error={errors.pet}
          returnTo={returnTo}
        />
        <BookingDateField date={date} onChange={onDateChange} error={errors.date} />
        <SlotField
          date={date}
          slot={slot}
          onChange={onSlotChange}
          slots={slots}
          slotsQuery={slotsQuery}
          totalMinutes={totalMinutes}
          error={errors.slot}
        />
        <SlotNotices date={date} slots={slots} slotsQuery={slotsQuery} />

        {slot && (
          <DoctorField
            doctors={freeDoctors}
            loading={doctorsQuery.isLoading}
            isError={doctorsQuery.isError}
            error={doctorsQuery.error}
            doctorId={doctorId}
            onChange={onDoctorChange}
            required={errors.doctor}
          />
        )}

        {/* Phương thức thanh toán */}
        <fieldset id="field-payment" className="scroll-mt-28 space-y-2 sm:col-span-2">
          <legend className="mb-2 text-sm font-medium">Phương thức thanh toán</legend>
          <div
            className="grid gap-3 sm:grid-cols-2"
            role="radiogroup"
            aria-label="Phương thức thanh toán"
            aria-invalid={!!errors.payment}
            aria-describedby={errors.payment ? "payment-error" : undefined}
          >
            {PAYMENT_OPTIONS.map((option) => {
              const active = payment === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onPaymentChange(option.id)}
                  className={cn(
                    `flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${quick} ${focusRing}`,
                    active
                      ? "border-primary bg-primary/[0.08]"
                      : errors.payment
                        ? "border-destructive bg-card ring-2 ring-destructive/20"
                        : "border-border bg-card hover:border-primary/50",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      active ? "bg-primary text-primary-foreground" : "bg-primary/12 text-primary",
                    )}
                  >
                    <option.icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-semibold">{option.title}</span>
                    <span className="text-sm text-muted-foreground">{option.text}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <FieldError id="payment-error" message={errors.payment} />
        </fieldset>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="note">Ghi chú cho bác sĩ (không bắt buộc)</Label>
          <Textarea
            id="note"
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Triệu chứng, lưu ý về tính cách của bé…"
            className="rounded-xl"
          />
        </div>
      </div>
    </section>
  );
}
