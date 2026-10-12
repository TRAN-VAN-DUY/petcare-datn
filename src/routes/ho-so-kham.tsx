import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { Badge } from "@/FE/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/FE/hooks/useAuth";
import { APPOINTMENT_STATUS, PAYMENT_STATUS, formatDateTime, formatVND } from "@/FE/lib/format";

export const Route = createFileRoute("/ho-so-kham")({
  head: () => ({
    meta: [
      { title: "Hồ sơ khám bệnh — PetCare Clinic" },
      {
        name: "description",
        content: "Theo dõi lịch hẹn, tiến độ dịch vụ, chẩn đoán và trạng thái thanh toán.",
      },
      { property: "og:title", content: "Hồ sơ khám bệnh của thú cưng" },
      { property: "og:description", content: "Lịch sử khám và đơn thuốc luôn sẵn sàng." },
    ],
  }),
  component: RecordsPage,
});

type ApptRow = {
  id: string;
  scheduled_at: string;
  status: string;
  payment_status: string;
  total_amount: number;
  note: string | null;
  pets: { name: string } | null;
  doctors: { full_name: string } | null;
  appointment_services: { id: string; is_done: boolean; price: number; services: { name: string } | null }[];
  medical_records: { diagnosis: string; prescription: string; doctor_note: string; is_completed: boolean }[];
};

function RecordsPage() {
  const { user, loading } = useAuth();

  const { data, refetch } = useQuery({
    queryKey: ["my-appointments", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select(
          "id,scheduled_at,status,payment_status,total_amount,note,pets(name),doctors(full_name),appointment_services(id,is_done,price,services(name)),medical_records(diagnosis,prescription,doctor_note,is_completed)",
        )
        .eq("owner_id", user!.id)
        .order("scheduled_at", { ascending: false });
      if (error) throw error;
      return data as unknown as ApptRow[];
    },
  });

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem hồ sơ</h1>
        <Button asChild className="mt-6">
          <Link to="/dang-nhap">Đăng nhập</Link>
        </Button>
      </div>
    );
  }

  const cancel = async (id: string) => {
    const { error } = await supabase.from("appointments").update({ status: "cancelled" }).eq("id", id);
    if (error) {
      toast.error("Không hủy được lịch hẹn.");
      return;
    }
    await refetch();
    toast.success("Đã hủy lịch hẹn");
  };

  return (
    <div className="page-aura mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="animate-rise text-4xl font-bold">Hồ sơ khám bệnh</h1>
      <p className="mt-3 text-muted-foreground">
        Xem lại chẩn đoán, cân nặng, mũi tiêm và ghi chú của bác sĩ trong từng lần khám.
      </p>

      <div className="mt-10 space-y-4 stagger-children">
        {(data ?? []).map((a) => (
          <article key={a.id} className="rounded-2xl p-6 glass-card lift-hover shine-hover">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  {a.pets?.name} · {formatDateTime(a.scheduled_at)}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Bác sĩ: {a.doctors?.full_name ?? "Chờ sắp xếp"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{APPOINTMENT_STATUS[a.status] ?? a.status}</Badge>
                <Badge variant={a.payment_status === "paid" ? "default" : "outline"}>
                  {PAYMENT_STATUS[a.payment_status] ?? a.payment_status}
                </Badge>
              </div>
            </div>

            <ul className="mt-4 space-y-1 text-sm">
              {a.appointment_services.map((s) => (
                <li key={s.id} className="flex justify-between gap-3">
                  <span className={s.is_done ? "text-success" : "text-muted-foreground"}>
                    {s.is_done ? "✓ " : "• "}
                    {s.services?.name}
                  </span>
                  <span className="text-muted-foreground">{formatVND(s.price)}</span>
                </li>
              ))}
            </ul>

            {a.note && <p className="mt-3 text-sm text-muted-foreground">Ghi chú: {a.note}</p>}

            {a.medical_records.map((r, i) => (
              <div key={i} className="mt-4 rounded-xl bg-surface-2 p-4 text-sm">
                <p>
                  <span className="text-muted-foreground">Chẩn đoán: </span>
                  {r.diagnosis || "—"}
                </p>
                <p className="mt-1">
                  <span className="text-muted-foreground">Đơn thuốc: </span>
                  {r.prescription || "—"}
                </p>
                <p className="mt-1">
                  <span className="text-muted-foreground">Ghi chú bác sĩ: </span>
                  {r.doctor_note || "—"}
                </p>
              </div>
            ))}

            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="font-display text-lg font-bold">{formatVND(a.total_amount)}</span>
              {["pending", "confirmed"].includes(a.status) && (
                <Button variant="secondary" size="sm" onClick={() => void cancel(a.id)}>
                  Hủy lịch
                </Button>
              )}
            </div>
          </article>
        ))}

        {(data ?? []).length === 0 && (
          <p className="rounded-2xl p-8 text-center text-sm text-muted-foreground glass-card lift-hover shine-hover">
            Chưa có lịch hẹn nào.{" "}
            <Link to="/dat-lich" className="text-primary underline">
              Đặt lịch ngay
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
