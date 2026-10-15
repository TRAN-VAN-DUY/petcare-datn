import { createFileRoute, Link, useCanGoBack, useNavigate, useParams, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronRight,
  Home,
  Clock3,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { useFavorites } from "@/FE/hooks/use-favorites";
import { formatVND } from "@/FE/lib/format";
import { fetchServiceDetail } from "@/FE/lib/service-detail-api";
import { ServiceGallery } from "@/FE/components/service-gallery";
import { ServiceCard } from "@/FE/components/service-card";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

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
  const navigate = useNavigate();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const [tab, setTab] = useState<"description" | "steps" | "prep" | "reviews">("description");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["service-detail", serviceId],
    queryFn: () => fetchServiceDetail(serviceId),
  });

  const favorites = useFavorites();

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
  const isFavorite = favorites.isFavorite(service.id);

  const toggleFavorite = (serviceId: string = service.id) => favorites.toggle(serviceId);

  // Quay lại đúng chỗ đã đứng ở trang trước (giữ bộ lọc, trang đang xem); mở thẳng link thì về trang Dịch vụ
  const goBack = () => {
    if (canGoBack) router.history.back();
    else void navigate({ to: "/dich-vu" });
  };

  const crumbLink = `inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground ${quick} ${focusRing}`;

  return (
    <>
    <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={goBack}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-card pl-3 pr-4 text-sm font-semibold shadow-[0_8px_20px_-16px_rgb(0_0_0/0.5)] transition-[border-color,color,transform] hover:-translate-x-0.5 hover:border-primary/50 hover:text-primary motion-reduce:hover:translate-x-0 ${quick} ${focusRing}`}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Quay lại
        </button>

        {/* Đường dẫn: Trang chủ > Dịch vụ > nhóm > dịch vụ đang xem */}
        <nav aria-label="Đường dẫn" className="min-w-0">
          <ol className="flex flex-wrap items-center text-sm">
            <li>
              <Link to="/" className={crumbLink}>
                <Home className="size-4" aria-hidden="true" />
                Trang chủ
              </Link>
            </li>
            <li className="flex items-center">
              <ChevronRight className="size-4 text-muted-foreground/60" aria-hidden="true" />
              <Link to="/dich-vu" className={crumbLink}>Dịch vụ</Link>
            </li>
            <li className="flex items-center">
              <ChevronRight className="size-4 text-muted-foreground/60" aria-hidden="true" />
              <span className="px-2 text-muted-foreground">{service.category}</span>
            </li>
            <li className="flex min-w-0 items-center">
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
              <span aria-current="page" className="ml-1 truncate rounded-lg bg-primary/12 px-2.5 py-1 font-semibold text-primary">
                {service.name}
              </span>
            </li>
          </ol>
        </nav>
      </div>

      <div className="mt-5 grid gap-7 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        <ServiceGallery images={gallery} name={service.name} />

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
            <Button variant="outline" size="icon" aria-label={isFavorite ? "Bỏ khỏi yêu thích" : "Lưu vào yêu thích"} aria-pressed={isFavorite} onClick={() => void toggleFavorite()}>
              <Heart className={isFavorite ? "fill-destructive text-destructive" : ""} />
            </Button>
            <Button asChild className="flex-1"><Link to="/dat-lich" search={{ services: service.id }}><CalendarDays className="size-4" /> Đặt lịch dịch vụ này</Link></Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Bạn chọn bé cưng, ngày giờ và bác sĩ ở bước tiếp theo. Chưa trừ tiền ở bước này.</p>
        </aside>
      </div>

      {/* Thanh tab hiện cả khối một lần: không để hiệu ứng cuộn ẩn từng nút tab khi bấm đổi tab */}
      <div data-reveal className="mt-12 border-b border-border">
        <div className="flex gap-2 overflow-x-auto" role="tablist">
          {([["description", "Mô tả"], ["steps", "Quy trình"], ["prep", "Trước khi đến"], ["reviews", "Đánh giá"]] as const).map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`min-h-11 whitespace-nowrap rounded-t-md border-b-2 px-4 py-3 text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(.2,0,.2,1)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none ${tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}>{label}</button>
          ))}
        </div>
      </div>

      {/* Nội dung tab đổi theo lựa chọn: hiện ngay, không gắn hiệu ứng cuộn cho từng đoạn */}
      <div data-reveal role="tabpanel" className="max-w-3xl py-8">
        {tab === "description" && <><h2 className="text-2xl font-bold">Dịch vụ này làm gì</h2>{description.map((text) => <p key={text} className="mt-4 leading-7 text-muted-foreground">{text}</p>)}{when.length > 0 && <><h2 className="mt-8 text-xl font-semibold">Nên đặt khi nào</h2><ul className="mt-3 space-y-2 text-muted-foreground">{when.map((text) => <li key={text} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-primary" />{text}</li>)}</ul></>}</>}
        {tab === "steps" && (steps.length > 0 ? <><h2 className="text-2xl font-bold">Diễn ra thế nào</h2><ol className="mt-6 space-y-5">{steps.map((step, index) => <li key={step.title} className="flex gap-4"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">{index + 1}</span><div><h3 className="font-semibold">{step.title}</h3><p className="mt-1 text-sm text-muted-foreground">{step.description}</p></div></li>)}</ol></> : <p className="text-muted-foreground">Nội dung quy trình sẽ được cập nhật từ API.</p>)}
        {tab === "prep" && <><h2 className="text-2xl font-bold">Trước khi đến cần lưu ý</h2><div className="mt-5 rounded-xl border-l-4 border-amber-500 bg-amber-500/10 p-4 text-sm leading-6 text-muted-foreground">{prep || "Lưu ý trước khi đến sẽ được cập nhật từ API."}</div></>}
        {tab === "reviews" && <><h2 className="text-2xl font-bold">Đánh giá từ chủ nuôi</h2><div className="mt-5 space-y-5">{reviews.length > 0 ? reviews.map((review) => <blockquote key={`${review.author}-${review.content}`} className="border-t border-border pt-4 text-sm leading-6 text-muted-foreground">“{review.content}”<footer className="mt-2 font-medium text-foreground">{review.author}, chủ bé {review.pet} {review.date ? `· ${review.date}` : ""}</footer></blockquote>) : <p className="text-muted-foreground">Đánh giá sẽ được cập nhật từ API.</p>}</div></>}
      </div>

      {doctors.length > 0 && <section className="mt-8"><h2 className="text-2xl font-bold">Bác sĩ có thể thực hiện</h2><p className="mt-2 text-sm text-muted-foreground">Bạn chọn bác sĩ ở bước đặt lịch, sau khi đã chọn ngày và khung giờ.</p><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{doctors.map((doctor) => <div key={doctor.id} className="rounded-xl border border-border bg-surface p-4 text-center"><div className="mx-auto flex size-16 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-semibold text-primary">{doctor.photoUrl ? <img src={doctor.photoUrl} alt={doctor.name} className="size-full object-cover" /> : doctor.name.split(" ").at(-1)?.[0]}</div><p className="mt-3 font-semibold">{doctor.name}</p><p className="text-xs text-primary">{doctor.experience} năm · {doctor.specialty}</p></div>)}</div></section>}
    </div>

    {/* Khối gợi ý tách riêng: nền khác màu, bo góc trên, chạy hết chiều ngang để không lẫn với phần tab phía trên */}
    <section className="relative mt-8 rounded-t-[40px] border-t border-primary/20 bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-background))] pb-24 pt-16 shadow-[0_-24px_48px_-40px_rgb(0_0_0/0.35)] dark:bg-[color-mix(in_oklab,var(--color-primary)_6%,var(--color-card))] md:pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">Gợi ý thêm</p>
        <h2 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">Thường được đặt cùng</h2>
        <p className="mt-3 max-w-[65ch] text-[15px] leading-[1.65] text-muted-foreground md:text-base">Đặt chung trong một buổi để bé chỉ phải tới một lần.</p>
        {related.length > 0 ? (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <li key={item.id}>
                <ServiceCard
                  service={item}
                  isFav={favorites.isFavorite(item.id)}
                  onToggleFav={() => void toggleFavorite(item.id)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
            Chưa có dịch vụ cùng nhóm để gợi ý.{" "}
            <Link to="/dich-vu" className={`rounded font-semibold text-primary hover:underline ${focusRing}`}>Xem tất cả dịch vụ</Link>
          </div>
        )}
      </div>
    </section>
    </>
  );
}
