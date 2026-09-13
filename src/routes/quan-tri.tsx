import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { Badge } from "@/FE/components/ui/badge";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { Textarea } from "@/FE/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/FE/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/FE/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, type AppRole } from "@/FE/hooks/useAuth";
import { APPOINTMENT_STATUS, PAYMENT_STATUS, formatDateTime, formatVND } from "@/FE/lib/format";

export const Route = createFileRoute("/quan-tri")({
  head: () => ({
    meta: [
      { title: "Khu vực nhân viên — PetCare Clinic" },
      {
        name: "description",
        content: "Quản lý lịch hẹn, hồ sơ bệnh án, dịch vụ, bác sĩ và tài khoản người dùng.",
      },
      { property: "og:title", content: "Khu vực nhân viên PetCare" },
      { property: "og:description", content: "Bảng điều khiển dành cho bác sĩ, y tá và quản trị." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StaffPage,
});

type StaffAppt = {
  id: string;
  scheduled_at: string;
  status: string;
  payment_status: string;
  total_amount: number;
  note: string | null;
  doctor_id: string | null;
  pet_id: string;
  pets: { name: string; species: string } | null;
  doctors: { full_name: string } | null;
  profiles: { full_name: string; phone: string | null; email: string } | null;
  appointment_services: { id: string; is_done: boolean; services: { name: string } | null }[];
  medical_records: {
    id: string;
    diagnosis: string;
    prescription: string;
    doctor_note: string;
    is_completed: boolean;
  }[];
};

function StaffPage() {
  const { user, loading, isStaff, hasRole } = useAuth();

  if (loading) {
    return <div className="px-4 py-24 text-center text-muted-foreground">Đang tải…</div>;
  }

  if (!user || !isStaff) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Khu vực dành cho nhân viên</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Tài khoản của bạn không có quyền truy cập trang này.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Về trang chủ</Link>
        </Button>
      </div>
    );
  }

  const isAdmin = hasRole("admin");

  return (
    <div className="page-aura mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="animate-rise text-4xl font-bold">Khu vực nhân viên</h1>
      <p className="mt-3 text-muted-foreground">
        Quản lý toàn bộ hoạt động của phòng khám theo vai trò của bạn.
      </p>

      <Tabs defaultValue="appointments" className="mt-10">
        <TabsList className="flex-wrap">
          <TabsTrigger value="appointments">Lịch hẹn</TabsTrigger>
          {isAdmin && <TabsTrigger value="services">Dịch vụ</TabsTrigger>}
          {isAdmin && <TabsTrigger value="doctors">Bác sĩ</TabsTrigger>}
          {isAdmin && <TabsTrigger value="users">Tài khoản & vai trò</TabsTrigger>}
        </TabsList>

        <TabsContent value="appointments" className="pt-6">
          <AppointmentsPanel />
        </TabsContent>
        {isAdmin && (
          <TabsContent value="services" className="pt-6">
            <ServicesPanel />
          </TabsContent>
        )}
        {isAdmin && (
          <TabsContent value="doctors" className="pt-6">
            <DoctorsPanel />
          </TabsContent>
        )}
        {isAdmin && (
          <TabsContent value="users" className="pt-6">
            <UsersPanel />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function AppointmentsPanel() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");

  const { data: appts } = useQuery({
    queryKey: ["staff-appointments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select(
          "id,scheduled_at,status,payment_status,total_amount,note,doctor_id,pet_id,pets(name,species),doctors(full_name),profiles:owner_id(full_name,phone,email),appointment_services(id,is_done,services(name)),medical_records(id,diagnosis,prescription,doctor_note,is_completed)",
        )
        .order("scheduled_at", { ascending: false });
      if (error) throw error;
      return data as unknown as StaffAppt[];
    },
  });

  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase.from("doctors").select("*").order("full_name");
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => void qc.invalidateQueries({ queryKey: ["staff-appointments"] });

  const update = async (
    id: string,
    patch: { doctor_id?: string; status?: string; payment_status?: string },
  ) => {
    const { error } = await supabase.from("appointments").update(patch).eq("id", id);
    if (error) {
      toast.error("Cập nhật thất bại.");
      return;
    }
    refresh();
    toast.success("Đã cập nhật");
  };

  const toggleService = async (id: string, isDone: boolean) => {
    await supabase.from("appointment_services").update({ is_done: isDone }).eq("id", id);
    refresh();
  };

  const rows = (appts ?? []).filter((a) => filter === "all" || a.status === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            {Object.entries(APPOINTMENT_STATUS).map(([k, v]) => (
              <SelectItem key={k} value={k}>
                {v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{rows.length} lịch hẹn</span>
      </div>

      <div className="mt-6 space-y-4">
        {rows.map((a) => (
          <article key={a.id} className="rounded-2xl p-6 glass-card lift-hover shine-hover">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">
                  {a.pets?.name} · {formatDateTime(a.scheduled_at)}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Chủ nuôi: {a.profiles?.full_name || a.profiles?.email} · {a.profiles?.phone ?? "—"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{APPOINTMENT_STATUS[a.status] ?? a.status}</Badge>
                <Badge variant={a.payment_status === "paid" ? "default" : "outline"}>
                  {PAYMENT_STATUS[a.payment_status]}
                </Badge>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <Label className="text-xs">Bác sĩ phụ trách</Label>
                <Select
                  value={a.doctor_id ?? ""}
                  onValueChange={(v) => void update(a.id, { doctor_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn bác sĩ" />
                  </SelectTrigger>
                  <SelectContent>
                    {(doctors ?? []).map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Trạng thái lịch</Label>
                <Select value={a.status} onValueChange={(v) => void update(a.id, { status: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(APPOINTMENT_STATUS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Thanh toán</Label>
                <Select
                  value={a.payment_status}
                  onValueChange={(v) => void update(a.id, { payment_status: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PAYMENT_STATUS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {a.appointment_services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void toggleService(s.id, !s.is_done)}
                  className={
                    s.is_done
                      ? "rounded-lg bg-success/15 px-3 py-1.5 text-xs text-success"
                      : "rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary"
                  }
                >
                  {s.is_done ? "✓ " : ""}
                  {s.services?.name}
                </button>
              ))}
            </div>

            {a.note && <p className="mt-3 text-sm text-muted-foreground">Ghi chú: {a.note}</p>}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="font-display text-lg font-bold">{formatVND(a.total_amount)}</span>
              <div className="flex flex-wrap gap-2">
                <PaymentDialog appointment={a} />
                <RecordDialog appointment={a} onSaved={refresh} />
              </div>
            </div>
          </article>
        ))}
        {rows.length === 0 && (
          <p className="rounded-2xl p-8 text-center text-sm text-muted-foreground glass-card lift-hover shine-hover">
            Không có lịch hẹn nào.
          </p>
        )}
      </div>
    </div>
  );
}

function PaymentDialog({ appointment }: { appointment: StaffAppt }) {
  const content = `PETCARE|${appointment.id}|${appointment.total_amount}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(content)}`;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          Mã QR thanh toán
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Quét mã để thanh toán</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4">
          <img
            src={qrUrl}
            alt="Mã QR thanh toán lịch hẹn"
            width={280}
            height={280}
            loading="lazy"
            className="rounded-xl bg-foreground p-3"
          />
          <p className="font-display text-2xl font-bold">{formatVND(appointment.total_amount)}</p>
          <p className="text-center text-xs text-muted-foreground">
            Khách hàng quét mã tại quầy hoặc trên điện thoại. Sau khi nhận tiền, đổi trạng thái sang
            “Đã thanh toán”.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RecordDialog({
  appointment,
  onSaved,
}: {
  appointment: StaffAppt;
  onSaved: () => void;
}) {
  const existing = appointment.medical_records[0];
  const [form, setForm] = useState({
    diagnosis: existing?.diagnosis ?? "",
    prescription: existing?.prescription ?? "",
    doctor_note: existing?.doctor_note ?? "",
    is_completed: existing?.is_completed ?? false,
  });

  const save = async () => {
    if (existing) {
      const { error } = await supabase
        .from("medical_records")
        .update(form)
        .eq("id", existing.id);
      if (error) {
        toast.error("Lưu thất bại.");
        return;
      }
    } else {
      const { error } = await supabase.from("medical_records").insert({
        ...form,
        appointment_id: appointment.id,
        pet_id: appointment.pet_id,
        doctor_id: appointment.doctor_id,
      });
      if (error) {
        toast.error("Lưu thất bại.");
        return;
      }
    }
    onSaved();
    toast.success("Đã lưu hồ sơ bệnh án");
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm">Hồ sơ bệnh án</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hồ sơ bệnh án · {appointment.pets?.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Chẩn đoán</Label>
            <Textarea
              value={form.diagnosis}
              onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Đơn thuốc</Label>
            <Textarea
              value={form.prescription}
              onChange={(e) => setForm({ ...form, prescription: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Ghi chú khám chữa bệnh</Label>
            <Textarea
              value={form.doctor_note}
              onChange={(e) => setForm({ ...form, doctor_note: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_completed}
              onChange={(e) => setForm({ ...form, is_completed: e.target.checked })}
            />
            Đã hoàn tất toàn bộ dịch vụ
          </label>
          <Button className="w-full" onClick={() => void save()}>
            Lưu hồ sơ
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ServicesPanel() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    category: "Khám bệnh",
    price: "",
    duration_minutes: "30",
    description: "",
  });

  const { data: services } = useQuery({
    queryKey: ["all-services"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*").order("category");
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["all-services"] });
    void qc.invalidateQueries({ queryKey: ["services"] });
  };

  const add = async () => {
    const { error } = await supabase.from("services").insert({
      name: form.name,
      category: form.category,
      description: form.description,
      price: Number(form.price || 0),
      duration_minutes: Number(form.duration_minutes || 30),
    });
    if (error) {
      toast.error("Không thêm được dịch vụ.");
      return;
    }
    setForm({ ...form, name: "", price: "", description: "" });
    refresh();
    toast.success("Đã thêm dịch vụ");
  };

  const updatePrice = async (id: string, price: number) => {
    await supabase.from("services").update({ price }).eq("id", id);
    refresh();
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    await supabase.from("services").update({ is_active: isActive }).eq("id", id);
    refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-3">
        {(services ?? []).map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl p-4 glass-card lift-hover shine-hover">
            <div className="min-w-48 flex-1">
              <p className="font-semibold">{s.name}</p>
              <p className="text-xs text-muted-foreground">
                {s.category} · {s.duration_minutes} phút
              </p>
            </div>
            <Input
              type="number"
              defaultValue={s.price}
              className="w-36"
              onBlur={(e) => void updatePrice(s.id, Number(e.target.value))}
            />
            <Button
              variant={s.is_active ? "secondary" : "outline"}
              size="sm"
              onClick={() => void toggleActive(s.id, !s.is_active)}
            >
              {s.is_active ? "Đang mở" : "Đã ẩn"}
            </Button>
          </div>
        ))}
      </div>

      <aside className="h-fit space-y-3 rounded-2xl p-6 glass-card lift-hover shine-hover">
        <h3 className="text-lg font-semibold">Thêm dịch vụ</h3>
        <Input
          placeholder="Tên dịch vụ"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <Input
          placeholder="Nhóm dịch vụ"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        />
        <Input
          placeholder="Giá (đ)"
          type="number"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
        />
        <Input
          placeholder="Thời lượng (phút)"
          type="number"
          value={form.duration_minutes}
          onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
        />
        <Textarea
          placeholder="Mô tả"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <Button className="w-full" onClick={() => void add()}>
          Thêm dịch vụ
        </Button>
      </aside>
    </div>
  );
}

function DoctorsPanel() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    full_name: "",
    years_experience: "1",
    achievements: "",
    bio: "",
  });

  const { data: doctors } = useQuery({
    queryKey: ["all-doctors"],
    queryFn: async () => {
      const { data, error } = await supabase.from("doctors").select("*").order("full_name");
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["all-doctors"] });
    void qc.invalidateQueries({ queryKey: ["doctors"] });
  };

  const add = async () => {
    const { error } = await supabase.from("doctors").insert({
      full_name: form.full_name,
      years_experience: Number(form.years_experience || 1),
      achievements: form.achievements,
      bio: form.bio,
    });
    if (error) {
      toast.error("Không thêm được bác sĩ.");
      return;
    }
    setForm({ full_name: "", years_experience: "1", achievements: "", bio: "" });
    refresh();
    toast.success("Đã thêm bác sĩ");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="grid gap-3 sm:grid-cols-2">
        {(doctors ?? []).map((d) => (
          <div key={d.id} className="rounded-2xl p-5 glass-card lift-hover shine-hover">
            <p className="font-semibold">{d.full_name}</p>
            <p className="text-sm text-primary">{d.years_experience} năm kinh nghiệm</p>
            <p className="mt-2 text-sm text-muted-foreground">{d.achievements}</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={async () => {
                await supabase.from("doctors").update({ is_active: !d.is_active }).eq("id", d.id);
                refresh();
              }}
            >
              {d.is_active ? "Đang làm việc" : "Tạm nghỉ"}
            </Button>
          </div>
        ))}
      </div>

      <aside className="h-fit space-y-3 rounded-2xl p-6 glass-card lift-hover shine-hover">
        <h3 className="text-lg font-semibold">Thêm bác sĩ</h3>
        <Input
          placeholder="Họ tên"
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
        />
        <Input
          placeholder="Số năm kinh nghiệm"
          type="number"
          value={form.years_experience}
          onChange={(e) => setForm({ ...form, years_experience: e.target.value })}
        />
        <Textarea
          placeholder="Thành tựu"
          value={form.achievements}
          onChange={(e) => setForm({ ...form, achievements: e.target.value })}
        />
        <Textarea
          placeholder="Giới thiệu"
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
        />
        <Button className="w-full" onClick={() => void add()}>
          Thêm bác sĩ
        </Button>
      </aside>
    </div>
  );
}

const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Quản trị viên",
  doctor: "Bác sĩ",
  nurse: "Y tá",
  user: "Khách hàng",
};

function UsersPanel() {
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["all-users"],
    queryFn: async () => {
      const [{ data: profiles }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id,role"),
      ]);
      return (profiles ?? []).map((p) => ({
        ...p,
        roles: (roles ?? []).filter((r) => r.user_id === p.id).map((r) => r.role as AppRole),
      }));
    },
  });

  const setRole = async (userId: string, role: AppRole, enabled: boolean) => {
    if (enabled) {
      const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
      if (error) {
        toast.error("Không cấp được quyền.");
        return;
      }
    } else {
      await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
    }
    void qc.invalidateQueries({ queryKey: ["all-users"] });
    toast.success("Đã cập nhật quyền");
  };

  return (
    <div className="space-y-3">
      {(data ?? []).map((u) => (
        <div key={u.id} className="flex flex-wrap items-center gap-4 rounded-2xl p-5 glass-card lift-hover shine-hover">
          <div className="min-w-56 flex-1">
            <p className="font-semibold">{u.full_name || "(chưa đặt tên)"}</p>
            <p className="text-sm text-muted-foreground">
              {u.email} · {u.phone ?? "—"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ROLE_LABEL) as AppRole[]).map((role) => {
              const on = u.roles.includes(role);
              return (
                <Button
                  key={role}
                  size="sm"
                  variant={on ? "default" : "outline"}
                  onClick={() => void setRole(u.id, role, !on)}
                >
                  {ROLE_LABEL[role]}
                </Button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
