import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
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
import { fetchServiceCatalog } from "@/FE/lib/service-catalog-api";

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
  component: ServicesRoute,
});

function ServicesRoute() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return pathname === "/dich-vu" ? <ServicesPage /> : <Outlet />;
}

const priceRanges = [
  { id: "all", label: "Tất cả mức giá", min: 0, max: Infinity },
  { id: "low", label: "Dưới 300.000đ", min: 0, max: 300000 },
  { id: "mid", label: "300.000đ – 700.000đ", min: 300000, max: 700000 },
  { id: "high", label: "Trên 700.000đ", min: 700000, max: Infinity },
];

function ServicesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [range, setRange] = useState("all");

  const { data: services } = useQuery({
    queryKey: ["services"],
    queryFn: fetchServiceCatalog,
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
      void navigate({ to: "/dang-nhap", search: { returnTo: "/dich-vu" } });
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
        Giá dưới đây là giá từ cho từng dịch vụ. Thuốc và vật tư phát sinh sẽ được báo trước khi thực hiện.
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

      <div className="mt-6 rounded-2xl border border-border/60 bg-surface/60 p-5">
        <p className="text-sm font-semibold">Năm nhóm dịch vụ</p>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Khám và điều trị", "Khi bé có biểu hiện lạ, bỏ ăn, mệt."],
            ["Phòng bệnh", "Khi bé khỏe, đến lịch định kỳ."],
            ["Xét nghiệm và chẩn đoán", "Khi bác sĩ cần thêm dữ liệu để kết luận."],
            ["Làm đẹp và chăm sóc", "Khi bé cần tắm, tỉa lông, vệ sinh."],
            ["Phẫu thuật", "Khi có chỉ định của bác sĩ sau khi khám."],
          ].map(([name, detail]) => (
            <div key={name}>
              <p className="font-medium">{name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-5 text-sm text-muted-foreground">Đang hiển thị {filtered.length} dịch vụ.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger-children scene-3d">
        {filtered.map((s) => {
          const isFav = favorites?.includes(s.id);
          return (
            <Tilt3D key={s.id} className="flex h-full flex-col rounded-2xl p-6 glass-card lift-hover shine-hover">
              {s.image_url && <img src={s.image_url} alt={s.name} className="mb-5 aspect-[4/3] w-full rounded-xl object-cover" />}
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
              <Link to="/dich-vu/$serviceId" params={{ serviceId: s.id }} className="mt-2 block text-lg font-semibold hover:text-primary">
                {s.name}
              </Link>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{s.description}</p>
              <div className="mt-5 flex items-center justify-between">
                <span className="font-display text-xl font-bold">Từ {formatVND(s.price)}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3.5" /> {s.duration_minutes} phút
                </span>
              </div>
              <Button
                variant="outline"
                className="mt-4 w-full"
                onClick={() => void navigate({ to: "/dich-vu/$serviceId", params: { serviceId: s.id } })}
              >
                Xem chi tiết
              </Button>
              <Button asChild className="mt-4 w-full">
                <Link to="/dat-lich" search={{ services: s.id }}>Đặt lịch</Link>
              </Button>
            </Tilt3D>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Không tìm thấy dịch vụ phù hợp với bộ lọc.
        </p>
      )}

      <section className="mt-12 rounded-2xl border border-primary/30 bg-primary/5 p-6">
        <h2 className="text-2xl font-bold">Chưa biết chọn dịch vụ nào?</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <p className="text-sm text-muted-foreground"><strong className="text-foreground">Bé bỏ ăn, nằm lì, nôn</strong><br />Đặt Khám tổng quát. Bác sĩ sẽ chỉ định thêm xét nghiệm nếu cần.</p>
          <p className="text-sm text-muted-foreground"><strong className="text-foreground">Bé mới về nhà, chưa tiêm gì</strong><br />Đặt Khám tổng quát kèm Tiêm phòng mũi đầu.</p>
          <p className="text-sm text-muted-foreground"><strong className="text-foreground">Bé khỏe, chỉ cần làm đẹp</strong><br />Đặt Tắm gội và cắt tỉa.</p>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Vẫn chưa chắc? Hỏi trợ lý ảo hoặc gọi 1900 6868, chúng tôi tư vấn miễn phí.</p>
      </section>
    </div>
  );
}
