import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { Tilt3D } from "@/FE/components/motion-3d";
import { Input } from "@/FE/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/FE/hooks/useAuth";
import { formatVND } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

export const Route = createFileRoute("/dich-vu")({
  head: () => ({
    meta: [
      { title: "Bảng giá dịch vụ thú cưng — PetCare Clinic" },
      {
        name: "description",
        content:
          "Khám bệnh, tiêm phòng, spa, xét nghiệm và phẫu thuật cho chó mèo với giá công khai.",
      },
      { property: "og:title", content: "Dịch vụ & bảng giá — PetCare Clinic" },
      {
        property: "og:description",
        content: "Lọc dịch vụ theo nhóm và mức giá, lưu vào danh sách yêu thích để đặt lịch.",
      },
    ],
  }),
  component: ServicesPage,
});

const priceRanges = [
  { id: "all", label: "Tất cả mức giá", min: 0, max: Infinity },
  { id: "low", label: "Dưới 300.000đ", min: 0, max: 300000 },
  { id: "mid", label: "300.000đ – 700.000đ", min: 300000, max: 700000 },
  { id: "high", label: "Trên 700.000đ", min: 700000, max: Infinity },
];

function ServicesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [range, setRange] = useState("all");

  const { data: services } = useQuery({
    queryKey: ["services"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("category");
      if (error) throw error;
      return data;
    },
  });

  const { data: favorites } = useQuery({
    queryKey: ["favorites", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("favorites").select("service_id");
      if (error) throw error;
      return data.map((f) => f.service_id);
    },
  });

  const categories = useMemo(
    () => Array.from(new Set((services ?? []).map((s) => s.category))),
    [services],
  );

  const filtered = (services ?? []).filter((s) => {
    const r = priceRanges.find((p) => p.id === range)!;
    return (
      (category === "all" || s.category === category) &&
      s.price >= r.min &&
      s.price <= r.max &&
      s.name.toLowerCase().includes(search.trim().toLowerCase())
    );
  });

  const toggleFavorite = async (serviceId: string) => {
    if (!user) {
      toast.error("Bạn cần đăng nhập để lưu dịch vụ yêu thích.");
      return;
    }
    const isFav = favorites?.includes(serviceId);
    if (isFav) {
      await supabase.from("favorites").delete().eq("service_id", serviceId).eq("user_id", user.id);
      toast.success("Đã bỏ khỏi danh sách yêu thích");
    } else {
      const { error } = await supabase
        .from("favorites")
        .insert({ service_id: serviceId, user_id: user.id });
      if (error) {
        toast.error("Không lưu được, vui lòng thử lại.");
        return;
      }
      toast.success("Đã thêm vào dịch vụ yêu thích");
    }
    void qc.invalidateQueries({ queryKey: ["favorites"] });
  };

  return (
    <div className="page-aura mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="animate-rise text-4xl font-bold">Dịch vụ & bảng giá</h1>
      <p className="animate-rise mt-3 max-w-2xl text-muted-foreground">
        Chọn dịch vụ phù hợp với bé cưng của bạn. Nhấn trái tim để lưu lại và đặt lịch sau.
      </p>

      <div className="animate-rise mt-8 grid gap-3 rounded-2xl p-4 glass-card lift-hover shine-hover sm:grid-cols-3">
        <Input
          placeholder="Tìm dịch vụ…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger>
            <SelectValue placeholder="Nhóm dịch vụ" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả nhóm dịch vụ</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={range} onValueChange={setRange}>
          <SelectTrigger>
            <SelectValue placeholder="Mức giá" />
          </SelectTrigger>
          <SelectContent>
            {priceRanges.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger-children scene-3d">
        {filtered.map((s) => {
          const isFav = favorites?.includes(s.id);
          return (
            <Tilt3D key={s.id} className="flex h-full flex-col rounded-2xl p-6 glass-card lift-hover shine-hover">
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs uppercase tracking-wide text-primary">{s.category}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Lưu yêu thích"
                  onClick={() => void toggleFavorite(s.id)}
                >
                  <Heart className={cn("size-5", isFav && "fill-accent text-accent")} />
                </Button>
              </div>
              <h2 className="mt-2 text-lg font-semibold">{s.name}</h2>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{s.description}</p>
              <div className="mt-5 flex items-center justify-between">
                <span className="font-display text-xl font-bold">{formatVND(s.price)}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3.5" /> {s.duration_minutes} phút
                </span>
              </div>
            </Tilt3D>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Không tìm thấy dịch vụ phù hợp với bộ lọc.
        </p>
      )}
    </div>
  );
}
