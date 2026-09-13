import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PawPrint, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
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
import { formatDate, SPECIES } from "@/FE/lib/format";

export const Route = createFileRoute("/thu-cung")({
  head: () => ({
    meta: [
      { title: "Thú cưng của tôi — PetCare Clinic" },
      { name: "description", content: "Quản lý danh sách thú cưng, cân nặng và ghi chú sức khỏe." },
      { property: "og:title", content: "Thú cưng của tôi" },
      { property: "og:description", content: "Một tài khoản có thể quản lý nhiều bé cưng." },
    ],
  }),
  component: PetsPage,
});

const empty = {
  name: "",
  species: "dog",
  breed: "",
  gender: "male",
  birth_date: "",
  weight_kg: "",
  notes: "",
};

function PetsPage() {
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState(empty);

  const { data: pets } = useQuery({
    queryKey: ["my-pets", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("pets").select("*").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để quản lý thú cưng</h1>
        <Button asChild className="mt-6">
          <Link to="/dang-nhap">Đăng nhập</Link>
        </Button>
      </div>
    );
  }

  const addPet = async () => {
    if (!user || !form.name.trim()) {
      toast.error("Vui lòng nhập tên thú cưng.");
      return;
    }
    const { error } = await supabase.from("pets").insert({
      owner_id: user.id,
      name: form.name,
      species: form.species,
      breed: form.breed || null,
      gender: form.gender,
      birth_date: form.birth_date || null,
      weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
      notes: form.notes || null,
    });
    if (error) {
      toast.error("Không thêm được thú cưng.");
      return;
    }
    setForm(empty);
    void qc.invalidateQueries({ queryKey: ["my-pets"] });
    toast.success("Đã thêm thú cưng");
  };

  const removePet = async (id: string) => {
    const { error } = await supabase.from("pets").delete().eq("id", id);
    if (error) {
      toast.error("Không xóa được (bé đang có lịch hẹn).");
      return;
    }
    void qc.invalidateQueries({ queryKey: ["my-pets"] });
    toast.success("Đã xóa");
  };

  return (
    <div className="page-aura mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="animate-rise text-4xl font-bold">Thú cưng của tôi</h1>
      <p className="mt-3 text-muted-foreground">
        Một tài khoản có thể quản lý nhiều bé cưng khác nhau.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-4 sm:grid-cols-2 stagger-children">
          {(pets ?? []).map((p) => (
            <article key={p.id} className="rounded-2xl p-6 glass-card lift-hover shine-hover">
              <div className="flex items-start justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <PawPrint className="size-5" />
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Xóa"
                  onClick={() => void removePet(p.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <h2 className="mt-4 text-lg font-semibold">{p.name}</h2>
              <p className="text-sm text-muted-foreground">
                {SPECIES[p.species] ?? p.species}
                {p.breed ? ` · ${p.breed}` : ""}
                {p.gender ? ` · ${p.gender === "male" ? "Đực" : "Cái"}` : ""}
              </p>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {p.birth_date && <li>Ngày sinh: {formatDate(p.birth_date)}</li>}
                {p.weight_kg && <li>Cân nặng: {p.weight_kg} kg</li>}
                {p.notes && <li>Ghi chú: {p.notes}</li>}
              </ul>
            </article>
          ))}
          {(pets ?? []).length === 0 && (
            <p className="rounded-2xl p-8 text-sm text-muted-foreground glass-card lift-hover shine-hover">
              Bạn chưa thêm bé cưng nào.
            </p>
          )}
        </div>

        <aside className="h-fit space-y-4 rounded-2xl p-6 glass-card lift-hover shine-hover">
          <h2 className="text-lg font-semibold">Thêm thú cưng</h2>
          <div className="space-y-2">
            <Label htmlFor="p-name">Tên</Label>
            <Input
              id="p-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Loài</Label>
              <Select value={form.species} onValueChange={(v) => setForm({ ...form, species: v })}>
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
            </div>
            <div className="space-y-2">
              <Label>Giới tính</Label>
              <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Đực</SelectItem>
                  <SelectItem value="female">Cái</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-breed">Giống</Label>
            <Input
              id="p-breed"
              value={form.breed}
              onChange={(e) => setForm({ ...form, breed: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="p-birth">Ngày sinh</Label>
              <Input
                id="p-birth"
                type="date"
                value={form.birth_date}
                onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-weight">Cân nặng (kg)</Label>
              <Input
                id="p-weight"
                type="number"
                step="0.1"
                value={form.weight_kg}
                onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-notes">Ghi chú</Label>
            <Textarea
              id="p-notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <Button className="w-full" onClick={() => void addPet()}>
            Thêm thú cưng
          </Button>
        </aside>
      </div>
    </div>
  );
}
