import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { Checkbox } from "@/FE/components/ui/checkbox";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { Textarea } from "@/FE/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/FE/hooks/useAuth";
import { formatVND, SPECIES } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import { fetchServiceCatalog } from "@/FE/lib/service-catalog-api";

export const Route = createFileRoute("/dat-lich")({
  validateSearch: (search: Record<string, unknown>): { services?: string } => {
    const value = search["services"];
    return typeof value === "string" && value ? { services: value } : {};
  },
  head: () => ({
    meta: [
      { title: "Đặt lịch hẹn khám thú cưng — PetCare Clinic" },
      {
        name: "description",
        content: "Chọn thú cưng, dịch vụ, bác sĩ và khung giờ phù hợp để đặt lịch khám online.",
      },
      { property: "og:title", content: "Đặt lịch hẹn — PetCare Clinic" },
      { property: "og:description", content: "Đặt lịch khám thú cưng chỉ trong vài bước." },
    ],
  }),
  component: BookingPage,
});

const SLOTS = Array.from({ length: 24 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

function BookingPage() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const { services: preselected } = Route.useSearch();

  const [petId, setPetId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState("");
  const [note, setNote] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [newPet, setNewPet] = useState({ name: "", species: "dog", breed: "" });

  // Effect có thể chạy lại vài lần trong lúc đang chuyển trang (navigate đổi tham chiếu),
  // nên chỉ báo và chuyển hướng một lần; id cố định để sonner gộp thông báo trùng.
  const redirectedRef = useRef(false);
  useEffect(() => {
    if (loading || user || redirectedRef.current) return;
    redirectedRef.current = true;
    toast.info("Bạn cần đăng nhập để đặt lịch cho bé cưng.", { id: "booking-login-required" });
    void navigate({ to: "/dang-nhap", search: { returnTo: "/dat-lich" } });
  }, [loading, navigate, user]);

  useEffect(() => {
    if (preselected) setChosen(preselected.split(",").filter(Boolean));
  }, [preselected]);

  const { data: pets, refetch: refetchPets } = useQuery({
    queryKey: ["my-pets", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("pets").select("*").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: services } = useQuery({
    queryKey: ["services"],
    queryFn: fetchServiceCatalog,
  });

  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("*")
        .eq("is_active", true)
        .order("years_experience", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: taken } = useQuery({
    queryKey: ["taken-slots", doctorId, date],
    enabled: !!doctorId && !!date,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("scheduled_at")
        .eq("doctor_id", doctorId)
        .gte("scheduled_at", `${date}T00:00:00`)
        .lte("scheduled_at", `${date}T23:59:59`)
        .neq("status", "cancelled");
      if (error) throw error;
      return data.map((a) =>
        new Date(a.scheduled_at).toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    },
  });

  const total = useMemo(
    () => (services ?? []).filter((s) => chosen.includes(s.id)).reduce((a, s) => a + s.price, 0),
    [services, chosen],
  );

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để đặt lịch</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Hệ thống cần thông tin chủ nuôi để xác nhận lịch hẹn.
        </p>
        <Button asChild className="mt-6">
          <Link to="/dang-nhap" search={{ returnTo: "/dat-lich" }}>
            Đăng nhập / Đăng ký
          </Link>
        </Button>
      </div>
    );
  }

  const addPet = async () => {
    if (!user || !newPet.name.trim()) return;
    const { data, error } = await supabase
      .from("pets")
      .insert({ ...newPet, owner_id: user.id })
      .select()
      .single();
    if (error) {
      toast.error("Không thêm được thú cưng.");
      return;
    }
    setNewPet({ name: "", species: "dog", breed: "" });
    await refetchPets();
    setPetId(data.id);
    toast.success("Đã thêm thú cưng");
  };

  const submit = async () => {
    if (!user) return;
    if (!petId) {
      toast.error("Vui lòng chọn thú cưng.");
      return;
    }
    if (chosen.length === 0) {
      toast.error("Vui lòng chọn ít nhất một dịch vụ.");
      return;
    }
    if (!doctorId) {
      toast.error("Vui lòng chọn bác sĩ.");
      return;
    }
    if (!slot) {
      toast.error("Vui lòng chọn khung giờ.");
      return;
    }

    setSubmitting(true);
    const { data: appt, error } = await supabase
      .from("appointments")
      .insert({
        owner_id: user.id,
        pet_id: petId,
        doctor_id: doctorId,
        scheduled_at: new Date(`${date}T${slot}:00`).toISOString(),
        note,
        total_amount: total,
      })
      .select()
      .single();

    if (error || !appt) {
      setSubmitting(false);
      toast.error("Đặt lịch thất bại, vui lòng thử lại.");
      return;
    }

    const rows = (services ?? [])
      .filter((s) => chosen.includes(s.id))
      .map((s) => ({ appointment_id: appt.id, service_id: s.id, price: s.price }));
    await supabase.from("appointment_services").insert(rows);

    setSubmitting(false);
    toast.success("Đặt lịch thành công! Chúng tôi sẽ xác nhận sớm nhất.");
    void navigate({ to: "/ho-so-kham" });
  };

  return (
    <div className="page-aura mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="animate-rise text-4xl font-bold">Đặt lịch hẹn</h1>
      <p className="mt-3 text-muted-foreground">
      Chọn dịch vụ, bé cưng, ngày giờ và bác sĩ. Phòng khám nhận lịch hẹn từ thứ Hai đến thứ Bảy, 08:00 – 16:00.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="rounded-2xl p-6 glass-card lift-hover shine-hover">
            <h2 className="text-lg font-semibold">Thông tin chủ nuôi</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Họ và tên</Label>
                <Input value={profile?.full_name ?? ""} readOnly />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={profile?.email ?? ""} readOnly />
              </div>
              <div className="space-y-2">
                <Label>Số điện thoại</Label>
                <Input value={profile?.phone ?? ""} readOnly />
              </div>
              <div className="space-y-2">
                <Label>Địa chỉ</Label>
                <Input value={profile?.address ?? ""} readOnly />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Cập nhật thông tin tại trang{" "}
              <Link to="/tai-khoan" className="text-primary underline">
                tài khoản
              </Link>
              .
            </p>
          </section>

          <section className="rounded-2xl p-6 glass-card lift-hover shine-hover">
            <h2 className="text-lg font-semibold">Bước 1 — Chọn bé cưng</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(pets ?? []).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPetId(p.id)}
                  className={cn(
                    "rounded-xl border border-border p-4 text-left transition-colors hover:bg-secondary",
                    petId === p.id && "border-primary bg-primary/10",
                  )}
                >
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {SPECIES[p.species] ?? p.species} {p.breed ? `· ${p.breed}` : ""}
                  </p>
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-3 rounded-xl border border-dashed border-border p-4 sm:grid-cols-4">
              <Input
                placeholder="Tên bé"
                value={newPet.name}
                onChange={(e) => setNewPet({ ...newPet, name: e.target.value })}
              />
              <Select
                value={newPet.species}
                onValueChange={(v) => setNewPet({ ...newPet, species: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SPECIES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Giống"
                value={newPet.breed}
                onChange={(e) => setNewPet({ ...newPet, breed: e.target.value })}
              />
              <Button variant="secondary" onClick={() => void addPet()}>
                Thêm thú cưng
              </Button>
            </div>
          </section>

          <section className="rounded-2xl p-6 glass-card lift-hover shine-hover">
            <h2 className="text-lg font-semibold">Bước 2 — Chọn dịch vụ</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {(services ?? []).map((s) => (
                <label
                  key={s.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 hover:bg-secondary"
                >
                  <Checkbox
                    checked={chosen.includes(s.id)}
                    onCheckedChange={(c) =>
                      setChosen((prev) => (c ? [...prev, s.id] : prev.filter((x) => x !== s.id)))
                    }
                  />
                  <span className="flex-1 text-sm">{s.name}</span>
                  <span className="text-sm text-muted-foreground">{formatVND(s.price)}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-2xl p-6 glass-card lift-hover shine-hover">
            <h2 className="text-lg font-semibold">Bước 3 — Ngày, giờ và bác sĩ</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(doctors ?? []).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setDoctorId(d.id);
                    setSlot("");
                  }}
                  className={cn(
                    "rounded-xl border border-border p-4 text-left transition-colors hover:bg-secondary",
                    doctorId === d.id && "border-primary bg-primary/10",
                  )}
                >
                  <p className="font-semibold">{d.full_name}</p>
                  <p className="text-xs text-primary">{d.years_experience} năm kinh nghiệm</p>
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-2">
              <Label htmlFor="date">Ngày hẹn</Label>
              <Input
                id="date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSlot("");
                }}
                className="sm:w-56"
              />
            </div>

            {doctorId ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {SLOTS.map((s) => {
                  const busy = (taken ?? []).includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={busy}
                      onClick={() => setSlot(s)}
                      className={cn(
                        "rounded-lg border border-border px-3 py-2 text-sm transition-colors",
                        busy && "cursor-not-allowed opacity-35 line-through",
                        slot === s && "border-primary bg-primary text-primary-foreground",
                        !busy && slot !== s && "hover:bg-secondary",
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">
                Vui lòng chọn bác sĩ trước để xem khung giờ trống.
              </p>
            )}

            <div className="mt-5 space-y-2">
              <Label htmlFor="note">Ghi chú thêm</Label>
              <Textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Triệu chứng, lưu ý về tính cách của bé…"
              />
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl p-6 glass-card lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold">Bước 4 — Xác nhận và thanh toán</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex justify-between gap-3">
              <span className="text-muted-foreground">Thú cưng</span>
              <span>{pets?.find((p) => p.id === petId)?.name ?? "—"}</span>
            </li>
            <li className="flex justify-between gap-3">
              <span className="text-muted-foreground">Bác sĩ</span>
              <span className="text-right">
                {doctors?.find((d) => d.id === doctorId)?.full_name ?? "—"}
              </span>
            </li>
            <li className="flex justify-between gap-3">
              <span className="text-muted-foreground">Thời gian</span>
              <span>{slot ? `${slot} ${date.split("-").reverse().join("/")}` : "—"}</span>
            </li>
            <li className="flex justify-between gap-3">
              <span className="text-muted-foreground">Số dịch vụ</span>
              <span>{chosen.length}</span>
            </li>
          </ul>
          <div className="mt-5 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">Tạm tính</p>
            <p className="font-display text-2xl font-bold">{formatVND(total)}</p>
          </div>
          <Button className="mt-5 w-full" size="lg" disabled={submitting} onClick={() => void submit()}>
            Xác nhận đặt lịch
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            Bạn có thể quét mã QR hoặc trả tại quầy sau khi hoàn tất dịch vụ.
          </p>
        </aside>
      </div>
    </div>
  );
}
