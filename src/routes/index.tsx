import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { CountUp } from "@/FE/components/motion-extra";
import { HeroGather } from "@/FE/components/hero-gather";
import { DirectorSlider } from "@/FE/components/director-slider";
import { ReviewMarquee } from "@/FE/components/review-marquee";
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

// "12 dịch vụ" và "1.284 đánh giá" lấy từ nội dung có sẵn của dự án (danh mục dv-01…dv-12, số đánh giá ở trang Về chúng tôi).
// "40+ bác sĩ" và "> 100.000" vẫn là số của banner mẫu.
// TODO: thay hai số còn lại bằng số liệu thật của phòng khám tại 120 Nguyễn Trãi.
const clinicStats = [
  { value: 12, prefix: "", suffix: "", label: "Dịch vụ" },
  { value: 1284, prefix: "", suffix: "", label: "Đánh giá từ khách hàng" },
  { value: 40, prefix: "", suffix: "+", label: "Bác sĩ" },
  { value: 100000, prefix: "> ", suffix: "", label: "Thú cưng" },
];

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";

function CareGrid() {
  return (
    // Tấm nền khác màu, bo hai góc trên và đè lên đáy hero 40px để tách hẳn hai khối
    <section
      className="relative z-30 -mt-10 rounded-t-[40px] bg-surface-2 pt-14 shadow-[0_-16px_40px_-24px_rgb(0_0_0/0.35)] md:pt-[72px] lg:pt-24 dark:border-t dark:border-primary/25 dark:bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-card))] dark:shadow-[0_-24px_48px_-20px_rgb(0_0_0/0.8)]">
      {/* Rộng hơn lưới chung 1180px theo yêu cầu, để 4 cột đỡ trống hai bên trên màn hình lớn */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <h2 data-reveal className="mx-auto max-w-3xl text-balance text-center font-display text-3xl font-bold tracking-[-0.02em] sm:text-5xl">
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
              <p className="mt-4 text-[15px] leading-[1.65] text-muted-foreground md:text-base">{item.desc}</p>
            </article>
          ))}
        </div>
      </div>

      {/* Banner số liệu tràn hết chiều ngang trang */}
      <div data-reveal className="mt-14 w-full rounded-[32px] bg-secondary-foreground px-4 py-14 text-center text-background sm:px-6 md:mt-[72px] md:py-24 lg:px-8">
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
                <CountUp value={stat.value} prefix={stat.prefix} suffix={stat.suffix} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Home() {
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
            <p className="mx-auto mt-6 max-w-xl text-base text-muted-foreground sm:text-lg">
              Đặt lịch khám, spa, tiêm phòng và theo dõi hồ sơ bệnh án của thú cưng trên một nền
              tảng duy nhất.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="shine-hover arrow-nudge">
                <Link to="/dat-lich">
                  Đặt lịch ngay <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="shine-hover">
                <Link to="/dich-vu">Xem bảng giá dịch vụ</Link>
              </Button>
            </div>
            <dl className="mx-auto mt-14 grid max-w-lg grid-cols-3 gap-6">
              {[
                { n: 12, suffix: "+", decimals: 0, v: "Năm kinh nghiệm" },
                { n: 20148, suffix: "", decimals: 0, v: "Lượt khám mỗi năm" },
                { n: 4.9, suffix: "/5", decimals: 1, v: "Đánh giá khách hàng" },
              ].map((s) => (
                <div key={s.v}>
                  <dt className="font-display text-2xl font-bold text-primary">
                    <CountUp value={s.n} decimals={s.decimals} suffix={s.suffix} />
                  </dt>
                  <dd className="mt-1 text-xs text-muted-foreground">{s.v}</dd>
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

      {/* Tấm nền riêng, bo tròn, khác màu vùng slider phía trên để tách hẳn hai phần */}
      <div data-reveal className="relative z-10 mx-2 mt-16 rounded-[40px] bg-surface-2 py-8 shadow-[0_-16px_40px_-24px_rgb(0_0_0/0.35)] sm:mx-4 md:mt-24 dark:border-t dark:border-primary/25 dark:bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-card))] dark:shadow-[0_-24px_48px_-20px_rgb(0_0_0/0.8)]">
        <ReviewMarquee />
      </div>

    </div>
  );
}
