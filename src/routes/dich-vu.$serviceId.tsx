import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Check,
  Clock3,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { useAuth } from "@/FE/hooks/useAuth";
import { formatVND } from "@/FE/lib/format";
import { fetchServiceDetail } from "@/FE/lib/service-detail-api";
import { supabase } from "@/integrations/supabase/client";
import { Tilt3D } from "@/FE/components/motion-3d";

export const Route = createFileRoute("/dich-vu/$serviceId")({
  head: () => ({
    meta: [
      { title: "Chi tiết dịch vụ — PetCare Clinic" },
      {
        name: "description",
        content: "Mô tả, quy trình, lưu ý và giá dịch vụ tại PetCare Clinic.",
      },
    ],
  }),
  component: ServiceDetailPage,
});

function ServiceDetailPage() {
  const { serviceId } = useParams({ from: "/dich-vu/$serviceId" });
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeImage, setActiveImage] = useState(0);
  const [tab, setTab] = useState<"description" | "steps" | "prep" | "reviews">("description");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["service-detail", serviceId],
    queryFn: () => fetchServiceDetail(serviceId),
  });

  const { data: favorites } = useQuery({
    queryKey: ["favorites", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("favorites").select("service_id");
      if (error) throw error;
      return rows.map((item) => item.service_id);
    },
  });

  if (isLoading) {
    return <div className="px-4 py-24 text-center text-muted-foreground">Đang tải dịch vụ…</div>;
  }

  if (isError || !data) {
    return (
      <div className="px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Không tìm thấy dịch vụ</h1>
        <Button asChild className="mt-5">
          <Link to="/dich-vu">Quay lại bảng giá</Link>
        </Button>
      </div>
    );
  }

  const { service, gallery, description, when, steps, prep, reviews, doctors, related } = data;
  const isFavorite = favorites?.includes(service.id) ?? false;
  const currentImage = gallery[activeImage] ?? gallery[0];

  const toggleFavorite = async () => {
    if (!user) {
      toast.error("Bạn cần đăng nhập để lưu dịch vụ yêu thích.");
      void navigate({ to: "/dang-nhap", search: { returnTo: `/dich-vu/${service.id}` } });
      return;
    }

    const result = isFavorite
      ? await supabase.from("favorites").delete().eq("service_id", service.id).eq("user_id", user.id)
      : await supabase.from("favorites").insert({ service_id: service.id, user_id: user.id });

    if (result.error) {
      toast.error("Không cập nhật được dịch vụ yêu thích.");
      return;
    }

    void queryClient.invalidateQueries({ queryKey: ["favorites"] });
    toast.success(isFavorite ? "Đã bỏ khỏi dịch vụ yêu thích." : "Đã lưu dịch vụ yêu thích.");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-32 pt-6 sm:px-6">
      <p className="text-xs text-muted-foreground sm:text-sm">
        <Link to="/" className="hover:text-foreground">Trang chủ</Link> ·{" "}
        <Link to="/dich-vu" className="hover:text-foreground">Dịch vụ</Link> · {service.category} · {service.name}
      </p>

      <div className="mt-5 grid gap-7 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        <Tilt3D className="rounded-2xl" max={6}>
          <section>
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-surface-2">
            {currentImage ? (
              <img src={currentImage} alt={service.name} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-sm text-muted-foreground">
                Ảnh dịch vụ sẽ được cung cấp từ API
              </div>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {gallery.slice(0, 4).map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  aria-label={`Xem ảnh ${index + 1}`}
                  aria-pressed={activeImage === index}
                  onClick={() => setActiveImage(index)}
                  className={`aspect-square overflow-hidden rounded-xl border-2 bg-surface-2 ${activeImage === index ? "border-primary" : "border-border"}`}
                >
                  <img src={image} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
          </section>
        </Tilt3D>

        <aside className="rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-20">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{service.category}</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight">{service.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1 text-amber-500"><Star className="size-4 fill-current" /> 4,9</span>
            <span>Được đặt nhiều</span>
            <span>{service.duration_minutes} phút</span>
          </div>
          <div className="mt-5 rounded-xl bg-primary/10 p-4">
            <p className="font-display text-3xl font-bold text-primary">{formatVND(service.price)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Giá từ · thuốc và vật tư phát sinh sẽ được báo trước</p>
          </div>
          <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2"><Clock3 className="mt-0.5 size-4 shrink-0 text-primary" /><span><b className="text-foreground">{service.duration_minutes} phút</b> · dùng để tìm bác sĩ rảnh đủ lâu</span></li>
            <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" /><span>Kết quả và ghi chú được lưu vào <b className="text-foreground">hồ sơ bệnh án</b></span></li>
            <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" /><span>120 Nguyễn Trãi, Thanh Xuân, Hà Nội</span></li>
          </ul>
          <div className="mt-6 flex gap-3">
            <Button variant="outline" size="icon" aria-label="Lưu vào yêu thích" onClick={() => void toggleFavorite()}>
              <Heart className={isFavorite ? "fill-rose-500 text-rose-500" : ""} />
            </Button>
            <Button asChild className="flex-1"><Link to="/dat-lich" search={{ services: service.id }}><CalendarDays className="size-4" /> Đặt lịch dịch vụ này</Link></Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Bạn chọn bé cưng, ngày giờ và bác sĩ ở bước tiếp theo. Chưa trừ tiền ở bước này.</p>
        </aside>
      </div>

      <div className="mt-12 border-b border-border">
        <div className="flex gap-2 overflow-x-auto" role="tablist">
          {([["description", "Mô tả"], ["steps", "Quy trình"], ["prep", "Trước khi đến"], ["reviews", "Đánh giá"]] as const).map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium ${tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className="max-w-3xl py-8">
        {tab === "description" && <><h2 className="text-2xl font-bold">Dịch vụ này làm gì</h2>{description.map((text) => <p key={text} className="mt-4 leading-7 text-muted-foreground">{text}</p>)}{when.length > 0 && <><h2 className="mt-8 text-xl font-semibold">Nên đặt khi nào</h2><ul className="mt-3 space-y-2 text-muted-foreground">{when.map((text) => <li key={text} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-primary" />{text}</li>)}</ul></>}</>}
        {tab === "steps" && (steps.length > 0 ? <><h2 className="text-2xl font-bold">Diễn ra thế nào</h2><ol className="mt-6 space-y-5">{steps.map((step, index) => <li key={step.title} className="flex gap-4"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">{index + 1}</span><div><h3 className="font-semibold">{step.title}</h3><p className="mt-1 text-sm text-muted-foreground">{step.description}</p></div></li>)}</ol></> : <p className="text-muted-foreground">Nội dung quy trình sẽ được cập nhật từ API.</p>)}
        {tab === "prep" && <><h2 className="text-2xl font-bold">Trước khi đến cần lưu ý</h2><div className="mt-5 rounded-xl border-l-4 border-amber-500 bg-amber-500/10 p-4 text-sm leading-6 text-muted-foreground">{prep || "Lưu ý trước khi đến sẽ được cập nhật từ API."}</div></>}
        {tab === "reviews" && <><h2 className="text-2xl font-bold">Đánh giá từ chủ nuôi</h2><div className="mt-5 space-y-5">{reviews.length > 0 ? reviews.map((review) => <blockquote key={`${review.author}-${review.content}`} className="border-t border-border pt-4 text-sm leading-6 text-muted-foreground">“{review.content}”<footer className="mt-2 font-medium text-foreground">{review.author}, chủ bé {review.pet} {review.date ? `· ${review.date}` : ""}</footer></blockquote>) : <p className="text-muted-foreground">Đánh giá sẽ được cập nhật từ API.</p>}</div></>}
      </div>

      {doctors.length > 0 && <section className="mt-8"><h2 className="text-2xl font-bold">Bác sĩ có thể thực hiện</h2><p className="mt-2 text-sm text-muted-foreground">Bạn chọn bác sĩ ở bước đặt lịch, sau khi đã chọn ngày và khung giờ.</p><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{doctors.map((doctor) => <div key={doctor.id} className="rounded-xl border border-border bg-surface p-4 text-center"><div className="mx-auto flex size-16 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-semibold text-primary">{doctor.photoUrl ? <img src={doctor.photoUrl} alt={doctor.name} className="size-full object-cover" /> : doctor.name.split(" ").at(-1)?.[0]}</div><p className="mt-3 font-semibold">{doctor.name}</p><p className="text-xs text-primary">{doctor.experience} năm · {doctor.specialty}</p></div>)}</div></section>}
      <section className="mt-10"><h2 className="text-2xl font-bold">Thường được đặt cùng</h2><p className="mt-2 text-sm text-muted-foreground">Đặt chung trong một buổi để bé chỉ phải tới một lần.</p><div className="mt-5 grid gap-4 sm:grid-cols-3">{related.map((item) => <Link key={item.id} to="/dich-vu/$serviceId" params={{ serviceId: item.id }} className="rounded-xl border border-border bg-surface p-4 transition-transform duration-200 hover:-translate-y-1 hover:border-primary hover:shadow-glow"><p className="font-semibold">{item.name}</p><p className="mt-2 text-sm text-muted-foreground">{item.duration_minutes} phút</p><p className="mt-3 font-display font-bold text-primary">{formatVND(item.price)}</p></Link>)}</div></section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3"><div className="min-w-0 flex-1 text-sm text-muted-foreground">Tổng tạm tính<p className="font-display text-lg font-bold text-primary">{formatVND(service.price)}</p></div><Button variant="outline" size="icon" aria-label="Lưu vào yêu thích" onClick={() => void toggleFavorite()}><Heart className={isFavorite ? "fill-rose-500 text-rose-500" : ""} /></Button><Button asChild><Link to="/dat-lich" search={{ services: service.id }}>Đặt lịch</Link></Button></div>
      </div>
    </div>
  );
}
