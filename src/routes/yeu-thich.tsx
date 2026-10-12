import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Checkbox } from "@/FE/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/FE/hooks/useAuth";
import { formatVND } from "@/FE/lib/format";

export const Route = createFileRoute("/yeu-thich")({
  head: () => ({
    meta: [
      { title: "Dịch vụ yêu thích — PetCare Clinic" },
      {
        name: "description",
        content: "Danh sách dịch vụ bạn đã lưu, chọn nhanh và chuyển sang đặt lịch hẹn.",
      },
      { property: "og:title", content: "Dịch vụ yêu thích" },
      { property: "og:description", content: "Chọn dịch vụ đã lưu và đặt lịch chỉ với một chạm." },
    ],
  }),
  component: FavoritesPage,
});

type FavRow = {
  service_id: string;
  services: {
    id: string;
    name: string;
    category: string;
    price: number;
    duration_minutes: number;
    description: string;
  } | null;
};

function FavoritesPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      void navigate({ to: "/dang-nhap", search: { returnTo: "/yeu-thich" } });
    }
  }, [loading, navigate, user]);

  const { data } = useQuery({
    queryKey: ["favorites-full", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favorites")
        .select("service_id, services(id,name,category,price,duration_minutes,description)");
      if (error) throw error;
      return data as unknown as FavRow[];
    },
  });

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem dịch vụ yêu thích</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Bạn cần đăng nhập để xem và quản lý danh sách dịch vụ yêu thích.
        </p>
        <Button asChild className="mt-6">
          <Link to="/dang-nhap" search={{ returnTo: "/yeu-thich" }}>
            Đăng nhập
          </Link>
        </Button>
      </div>
    );
  }

  const rows = (data ?? []).filter((r) => r.services);
  const total = rows
    .filter((r) => selected.includes(r.service_id))
    .reduce((sum, r) => sum + (r.services?.price ?? 0), 0);

  const remove = async (serviceId: string) => {
    await supabase.from("favorites").delete().eq("service_id", serviceId);
    setSelected((s) => s.filter((id) => id !== serviceId));
    void qc.invalidateQueries({ queryKey: ["favorites-full"] });
    void qc.invalidateQueries({ queryKey: ["favorites"] });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-bold">Dịch vụ yêu thích</h1>
      <p className="mt-3 text-muted-foreground">
        Tích chọn các dịch vụ muốn sử dụng rồi chuyển sang trang đặt lịch.
      </p>

      <div className="mt-8 space-y-3 stagger-children">
        {rows.map((r) => (
          <div key={r.service_id} className="flex items-center gap-4 rounded-2xl p-5 glass-card lift-hover shine-hover">
            <Checkbox
              checked={selected.includes(r.service_id)}
              onCheckedChange={(checked) =>
                setSelected((s) =>
                  checked ? [...s, r.service_id] : s.filter((id) => id !== r.service_id),
                )
              }
              aria-label={`Chọn ${r.services?.name}`}
            />
            <div className="flex-1">
              <p className="text-xs uppercase tracking-wide text-primary">{r.services?.category}</p>
              <h2 className="text-base font-semibold">{r.services?.name}</h2>
              <p className="text-sm text-muted-foreground">
                {r.services?.duration_minutes} phút · {formatVND(r.services?.price ?? 0)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Xóa"
              onClick={() => void remove(r.service_id)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="rounded-2xl p-8 text-center text-sm text-muted-foreground glass-card lift-hover shine-hover">
            Bạn chưa lưu dịch vụ nào.{" "}
            <Link to="/dich-vu" className="text-primary underline">
              Khám phá dịch vụ
            </Link>
          </p>
        )}
      </div>

      {rows.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 glass-card lift-hover shine-hover">
          <div>
            <p className="text-sm text-muted-foreground">Đã chọn {selected.length} dịch vụ</p>
            <p className="font-display text-2xl font-bold">{formatVND(total)}</p>
          </div>
          <Button
            size="lg"
            disabled={selected.length === 0}
            onClick={() =>
              navigate({ to: "/dat-lich", search: { services: selected.join(",") } })
            }
          >
            Đặt lịch với dịch vụ đã chọn
          </Button>
        </div>
      )}
    </div>
  );
}
