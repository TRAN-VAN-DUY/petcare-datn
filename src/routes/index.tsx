import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { ArrowRight, Newspaper, Sparkles } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { CountUp } from "@/FE/components/motion-extra";
import { HeroGather } from "@/FE/components/hero-gather";
import { HERO_IMAGE_URLS } from "@/FE/components/hero-images";
import { DirectorSlider } from "@/FE/components/director-slider";
import { ReviewMarquee } from "@/FE/components/customer/review-marquee";
import { useCategories, useHome, useServices } from "@/FE/hooks/queries/use-public";
import { formatApiDate } from "@/FE/lib/format";
import careDoctor from "@/FE/assets/doctor-lan-chi.jpg";
import careTech from "@/FE/assets/pet-vet.jpg";
import careExpert from "@/FE/assets/slide-exam.jpg";
import careClient from "@/FE/assets/hero-pets.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PetCare Clinic — Đặt lịch khám & chăm sóc thú cưng" },
      {
        name: "description",
        content:
          "Phòng khám thú cưng hiện đại: đặt lịch online, hồ sơ bệnh án số và trợ lý ảo tư vấn 24/7.",
      },
      { property: "og:title", content: "PetCare Clinic — Chăm sóc thú cưng toàn diện" },
      {
        property: "og:description",
        content: "Đặt lịch khám, spa, tiêm phòng cho thú cưng chỉ trong vài bước.",
      },
    ],
    // Tải trước ảnh phần đầu trang ngay khi đọc HTML, không chờ JavaScript chạy xong mới tải
    links: HERO_IMAGE_URLS.map((href) => ({
      rel: "preload",
      as: "image",
      href,
      fetchPriority: "high" as const,
    })),
  }),
  component: Home,
});

// Nội dung giữ nguyên theo trang mẫu chủ dự án gửi; ảnh chụp lấy từ src/FE/assets.
const careItems = [
  {
    image: careDoctor,
    width: 600,
    height: 400,
    alt: "Bác sĩ thú y mặc áo blouse trắng, đeo ống nghe, khoanh tay đứng",
    title: "Các bác sĩ được đào tạo và có bằng cấp quốc tế",
    desc: "Thú cưng của bạn xứng đáng nhận được sự chăm sóc tốt nhất. Đó là những gì chúng tôi cam kết thực hiện.",
  },
  {
    image: careTech,
    width: 768,
    height: 512,
    alt: "Chó con lông vàng ngồi trên bàn khám, phía sau là màn hình thiết bị chẩn đoán",
    title: "Công Nghệ Y Học cao cấp và hiện đại",
    desc: "Điều cuối cùng chúng ta muốn thấy là thú cưng của mình khó chịu trong quá trình chẩn đoán. Chính vì vậy chúng tôi đầu tư vào cơ sở vật chất để đưa ra chẩn đoán nhanh chóng và chính xác",
  },
  {
    image: careExpert,
    width: 768,
    height: 960,
    alt: "Bác sĩ thú y dùng ống nghe khám cho chó Golden Retriever",
    title: "Những chuyên gia bạn có thể trông cậy",
    desc: "Giống như con người, sức khỏe của thú cưng phụ thuộc vào việc bác sĩ có điều trị đúng hay không. Để đảm bảo chúng tôi làm đúng, mọi thứ chúng tôi làm đều phù hợp hoặc vượt qua các tiêu chuẩn của các bệnh viện thú y hàng đầu.",
  },
  {
    image: careClient,
    width: 1600,
    height: 1104,
    alt: "Chó Golden Retriever và mèo mướp ngồi cạnh nhau",
    title: "Chăm sóc khách hàng",
    desc: "Khi thú cưng của bạn bị tổn thương, bản thân bạn cũng sẽ không vui. Chúng tôi hiểu và chúng tôi ở đây vì cả hai bạn. Chúng tôi sẽ hỗ trợ bạn bằng cách làm cho trải nghiệm của bạn trở nên thoải mái và dễ chịu nhất có thể.",
  },
];

type Stat = { value: number | null; decimals?: number; suffix?: string; label: string };

/**
 * Số liệu đếm trực tiếp từ API (không nhập tay): số dịch vụ đang mở, số nhóm dịch vụ,
 * số bác sĩ, tổng lượt đánh giá và điểm trung bình.
 * TODO: API chưa có số năm hoạt động, số lượt khám, số thú cưng đã chăm sóc nên không hiển thị.
 */
function useClinicStats() {
  const services = useServices();
  const categories = useCategories();
  const home = useHome();
  const list = services.data ?? [];
  const ratingCount = list.reduce((sum, s) => sum + (s.rating_count || 0), 0);
  const ratingAvg = ratingCount
    ? list.reduce((sum, s) => sum + Number(s.rating_avg ?? 0) * (s.rating_count || 0), 0) /
      ratingCount
    : null;
  return {
    services: services.data ? list.length : null,
    categories: categories.data ? categories.data.length : null,
    doctors: home.data ? home.data.doctors.length : null,
    ratingCount: services.data ? ratingCount : null,
    ratingAvg,
  };
}

function StatValue({ stat }: { stat: Stat }) {
  if (stat.value === null) return <span aria-label="Chưa có số liệu">—</span>;
  return <CountUp value={stat.value} decimals={stat.decimals ?? 0} suffix={stat.suffix ?? ""} />;
}

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";

function CareGrid() {
  const stats = useClinicStats();
  const clinicStats: Stat[] = [
    { value: stats.services, label: "Dịch vụ" },
    { value: stats.categories, label: "Nhóm dịch vụ" },
    { value: stats.doctors, label: "Bác sĩ" },
    { value: stats.ratingCount, label: "Lượt đánh giá" },
  ];
  return (
    // Tấm nền khác màu, bo hai góc trên và đè lên đáy hero 40px để tách hẳn hai khối
    <section className="relative z-30 -mt-10 rounded-t-[40px] bg-surface-2 pt-14 shadow-[0_-16px_40px_-24px_rgb(0_0_0/0.35)] md:pt-[72px] lg:pt-24 dark:border-t dark:border-primary/25 dark:bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-card))] dark:shadow-[0_-24px_48px_-20px_rgb(0_0_0/0.8)]">
      {/* Rộng hơn lưới chung 1180px theo yêu cầu, để 4 cột đỡ trống hai bên trên màn hình lớn */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <h2
          data-reveal
          className="mx-auto max-w-3xl text-balance text-center font-display text-3xl font-bold tracking-[-0.02em] sm:text-5xl"
        >
          Sự chăm sóc tốt nhất dành cho thú cưng
        </h2>

        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {careItems.map((item, index) => (
            <article
              key={item.title}
              data-reveal
              className="group"
              style={{ "--reveal-delay": `${120 + index * 80}ms` } as CSSProperties}
            >
              <div className="overflow-hidden rounded-3xl">
                <img
                  src={item.image}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  className={`aspect-[3/2] w-full object-cover transition-transform group-hover:scale-105 motion-reduce:group-hover:scale-100 ${quick}`}
                />
              </div>
              <h3 className="mt-6 text-balance font-display text-lg font-bold tracking-[-0.02em]">
                {item.title}
              </h3>
              <p className="mt-4 text-[15px] leading-[1.65] text-muted-foreground md:text-base">
                {item.desc}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Banner số liệu tràn hết chiều ngang trang */}
      <div
        data-reveal
        className="mt-14 w-full rounded-[32px] bg-secondary-foreground px-4 py-14 text-center text-background sm:px-6 md:mt-[72px] md:py-24 lg:px-8"
      >
        <dl className="mx-auto grid max-w-[1180px] grid-cols-2 gap-y-12 md:grid-cols-4">
          {clinicStats.map((stat, index) => (
            <div
              key={stat.label}
              data-reveal
              className="flex flex-col-reverse items-center gap-2"
              style={{ "--reveal-delay": `${200 + index * 80}ms` } as CSSProperties}
            >
              <dt className="text-[15px] font-medium md:text-base">{stat.label}</dt>
              <dd className="font-display text-4xl font-bold tracking-[-0.02em] sm:text-5xl">
                <StatValue stat={stat} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** 4 bài viết mới nhất từ GET /home (bài ghim lên trước) */
function LatestPosts() {
  const { data: home, isLoading, isError } = useHome();
  const posts = home?.posts ?? [];
  return (
    <section
      className="mx-auto max-w-[1180px] px-4 py-14 sm:px-6 md:py-[72px] lg:px-8 lg:py-24"
      aria-labelledby="latest-posts-title"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
            Góc chăm sóc
          </p>
          <h2
            id="latest-posts-title"
            className="mt-2 text-balance font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl"
          >
            Bài viết mới
          </h2>
        </div>
        <Link
          to="/goc-cham-soc"
          className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${quick}`}
        >
          Xem tất cả <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      {isLoading ? (
        <p className="mt-8 text-sm text-muted-foreground" role="status">
          Đang tải bài viết…
        </p>
      ) : isError ? (
        <p className="mt-8 text-sm text-muted-foreground" role="alert">
          Chưa tải được bài viết. Bạn tải lại trang nhé.
        </p>
      ) : posts.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-border px-4 py-12 text-center">
          <Newspaper className="size-6 text-muted-foreground" aria-hidden />
          <p className="mt-4 text-muted-foreground">
            Chúng tôi đang chuẩn bị những bài viết đầu tiên. Bạn quay lại sau nhé.
          </p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {posts.map((post) => (
            <li key={post.id}>
              <Link
                to="/goc-cham-soc/$postId"
                params={{ postId: String(post.id) }}
                className="group block h-full rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div className="overflow-hidden rounded-3xl bg-surface-2">
                  {post.image_url ? (
                    <img
                      src={post.image_url}
                      alt={`Ảnh minh hoạ bài viết: ${post.title}`}
                      width={600}
                      height={400}
                      loading="lazy"
                      className={`aspect-[3/2] w-full object-cover transition-transform group-hover:scale-105 motion-reduce:group-hover:scale-100 ${quick}`}
                    />
                  ) : (
                    <div className="grid aspect-[3/2] place-items-center text-muted-foreground">
                      <Newspaper className="size-8" aria-hidden />
                    </div>
                  )}
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  {formatApiDate(post.publish_at)}
                </p>
                <h3 className="mt-2 text-balance font-display text-lg font-bold tracking-[-0.02em] group-hover:text-primary">
                  {post.title}
                </h3>
                {post.summary && (
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.summary}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Home() {
  const { data: home } = useHome();
  const stats = useClinicStats();
  const intro = home?.contents?.intro?.body;
  const heroStats: Stat[] = [
    { value: stats.services, label: "Dịch vụ" },
    { value: stats.doctors, label: "Bác sĩ thú y" },
    { value: stats.ratingAvg, decimals: 1, suffix: "/5", label: "Đánh giá khách hàng" },
  ];
  return (
    <div>
      <section className="relative overflow-hidden hero-glow scene-3d">
        <div className="hero-grid" />
        <span className="orb-glow left-[-10%] top-[-10%] size-[420px] bg-primary/20" />
        <span
          className="orb-glow right-[-8%] top-[20%] size-[380px] bg-accent/15"
          style={{ animationDelay: "-6s" }}
        />

        {/* Bộ ảnh tản ra rồi tụ lại quanh tiêu đề */}
        <HeroGather />

        <div className="relative z-20 mx-auto w-full max-w-5xl px-4 pb-16 pt-24 text-center sm:px-6 lg:pb-24 lg:pt-32">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
              <Sparkles className="size-3.5 text-primary" />
              Trợ lý ảo thông minh hỗ trợ 24/7
            </span>
            <h1 className="mx-auto mt-6 text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Chăm sóc bé cưng
              <br />
              <span className="text-gradient">như người thân</span> trong nhà
            </h1>
            {/* Đoạn giới thiệu do Admin sửa ở mục Nội dung trang chủ (contents.intro) */}
            <p className="mx-auto mt-6 max-w-xl text-base text-muted-foreground sm:text-lg">
              {intro ||
                "Đặt lịch khám, spa, tiêm phòng và theo dõi hồ sơ bệnh án của bé cưng trên một nền tảng duy nhất."}
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="shine-hover arrow-nudge">
                <Link to="/dich-vu">
                  Đặt lịch ngay <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="shine-hover">
                <Link to="/dich-vu">Xem bảng giá dịch vụ</Link>
              </Button>
            </div>
            <dl className="mx-auto mt-14 grid max-w-lg grid-cols-3 gap-6">
              {heroStats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="mt-1 text-xs text-muted-foreground">{s.label}</dt>
                  <dd className="font-display text-2xl font-bold text-primary">
                    <StatValue stat={s} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <CareGrid />

      <div className="home-experience-zone">
        <DirectorSlider />
      </div>

      <div
        data-reveal
        className="relative z-10 mx-2 mt-16 rounded-[40px] bg-surface-2 py-8 shadow-[0_-16px_40px_-24px_rgb(0_0_0/0.35)] sm:mx-4 md:mt-24 dark:border-t dark:border-primary/25 dark:bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-card))] dark:shadow-[0_-24px_48px_-20px_rgb(0_0_0/0.8)]"
      >
        <ReviewMarquee />
      </div>

      <LatestPosts />
    </div>
  );
}
