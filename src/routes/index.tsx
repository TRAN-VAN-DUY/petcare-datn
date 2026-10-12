import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowRight, HeartPulse, Microscope, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatVND } from "@/FE/lib/format";
import { Marquee, Reveal, Tilt3D } from "@/FE/components/motion-3d";
import { CountUp } from "@/FE/components/motion-extra";
import { HeroGather } from "@/FE/components/hero-gather";
import { DirectorSlider } from "@/FE/components/director-slider";
import { DoctorMarquee } from "@/FE/components/doctor-marquee";
import { fetchServiceCatalog } from "@/FE/lib/service-catalog-api";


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

const highlights = [
  {
    icon: Stethoscope,
    title: "Bác sĩ theo suốt ca",
    desc: "Một bác sĩ phụ trách bé cưng từ lúc khám tới lúc xuất viện, không chuyển tay giữa chừng.",
  },
  {
    icon: Microscope,
    title: "Xét nghiệm tại chỗ",
    desc: "Máy xét nghiệm máu, siêu âm và X-quang ngay tại phòng khám, có kết quả trong ngày.",
  },
  {
    icon: ShieldCheck,
    title: "Giá công khai trước",
    desc: "Bảng giá hiển thị trên web; phát sinh ngoài dự kiến đều được gọi xác nhận trước khi làm.",
  },
  {
    icon: HeartPulse,
    title: "An toàn khi bé ở lại",
    desc: "Khu lưu trú có camera, lồng chó và lồng mèo tách riêng, dụng cụ tiệt trùng theo từng ca.",
  },
];

function Home() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveStep((step) => (step + 1) % 4);
    }, 2200);
    return () => window.clearInterval(timer);
  }, []);

  const { data: services } = useQuery({
    queryKey: ["featured-services"],
    queryFn: async () => (await fetchServiceCatalog()).sort((a, b) => a.price - b.price).slice(0, 6),
  });

  const { data: doctors } = useQuery({
    queryKey: ["featured-doctors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("*")
        .eq("is_active", true)
        .order("years_experience", { ascending: false })
        .limit(4);
      if (error) throw error;
      return data;
    },
  });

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


        <div className="relative z-20 mx-auto max-w-5xl px-4 pb-28 pt-24 text-center sm:px-6 lg:pb-36 lg:pt-32">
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
                { n: 20.148, suffix: "", decimals: 0, v: "Lượt khám mỗi năm" },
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

      <div className="home-experience-zone">
        <DirectorSlider />
      </div>

      <section className="home-block home-block--contained home-block--base mx-auto px-4 py-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((h, i) => (
            <Reveal key={h.title} delay={i * 90}>
              <Tilt3D className="h-full rounded-2xl p-6 glass-card lift-hover shine-hover">
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <h.icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{h.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{h.desc}</p>
              </Tilt3D>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="home-block home-block--contained home-block--panel mx-auto px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Dịch vụ của chúng tôi</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Giá minh bạch, thời lượng rõ ràng cho từng dịch vụ.
            </p>
          </div>
          <Button asChild variant="ghost" className="arrow-nudge">
            <Link to="/dich-vu">
              Xem tất cả 12 dịch vụ <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>

        <Marquee className="mt-8" duration={55}>
          {(services ?? []).map((s) => (
            <Tilt3D key={s.id} className="w-[320px] rounded-2xl p-6 glass-card lift-hover shine-hover">
              <Link to="/dich-vu/$serviceId" params={{ serviceId: s.id }} className="block">
                <span className="text-xs uppercase tracking-wide text-primary">{s.category}</span>
                <h3 className="mt-2 text-lg font-semibold">{s.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="font-display text-xl font-bold">Từ {formatVND(s.price)}</p>
                  <p className="text-xs text-muted-foreground">{s.duration_minutes} phút</p>
                </div>
              </Link>
            </Tilt3D>
          ))}
        </Marquee>
      </section>

      <section className="home-band mx-auto max-w-7xl px-4 py-16 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">A5 · Quy trình</p>
          <h2 className="mt-3 text-3xl font-bold">Đặt lịch trong bốn bước</h2>
          <p className="mt-3 text-muted-foreground">
            Chọn dịch vụ trước, sau đó chọn bé, khung giờ và bác sĩ còn trống. Mỗi lịch hẹn dành cho một bé cưng.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {[
            ["01", "Chọn dịch vụ", "Chọn một hoặc nhiều dịch vụ, chúng tôi cộng tổng thời lượng cho bạn."],
            ["02", "Chọn bé cưng và khung giờ", "Mỗi lịch hẹn dành cho một bé. Chọn ngày và giờ bạn tiện đến."],
            ["03", "Chọn bác sĩ còn trống", "Chỉ hiện những bác sĩ rảnh trọn khung giờ đó, bạn không phải đoán."],
            ["04", "Xác nhận và nhận email", "Quét mã QR hoặc trả tại quầy. Email xác nhận gửi ngay sau đó."],
          ].map(([number, title, description], index) => (
            <div
              key={number}
              className={`home-step border-t-2 border-primary/50 pt-4 ${index === activeStep ? "is-active" : "is-muted"}`}
              aria-current={index === activeStep ? "step" : undefined}
            >
              <p className="font-display text-sm font-bold text-primary">{number}</p>
              <h3 className="mt-2 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="home-block home-block--base mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div className="rounded-2xl p-8 glass-card lift-hover">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">A5 · Hồ sơ bệnh án số</p>
          <h2 className="mt-3 text-3xl font-bold">Hai thứ bạn không tìm thấy ở phòng khám khác</h2>
          <p className="mt-4 text-muted-foreground">
            Mỗi bé có một trang riêng: thông tin cơ bản, toàn bộ lịch hẹn và ghi chú của bác sĩ ở từng lần khám.
          </p>
          <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
            <li>✓ Xem lại chẩn đoán và cân nặng của mọi lần khám trước.</li>
            <li>✓ Biết bé đã tiêm mũi nào, còn thiếu mũi nào.</li>
            <li>✓ Bác sĩ mới đọc được toàn bộ tiền sử ngay khi bạn tới.</li>
          </ul>
          <Button asChild variant="ghost" className="mt-4 px-0"><Link to="/thu-cung">Xem thú cưng của tôi <ArrowRight className="size-4" /></Link></Button>
        </div>
        <div className="rounded-2xl p-8 glass-card lift-hover">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">A5 · Trợ lý ảo 24/7</p>
          <h2 className="mt-3 text-3xl font-bold">Hỏi gì cũng được, trả lời bằng dữ liệu thật</h2>
          <p className="mt-4 text-muted-foreground">
            Trợ lý ảo đọc trực tiếp bảng giá, lịch bác sĩ và danh mục dịch vụ của phòng khám, nên không bịa ra dịch vụ không có.
          </p>
          <div className="mt-5 space-y-2 text-sm">
            <p className="rounded-xl bg-surface-2 p-3">“Tắm cho chó Poodle hết bao nhiêu?”</p>
            <p className="rounded-xl bg-surface-2 p-3">“Mèo 3 tháng tiêm mũi gì?”</p>
            <p className="rounded-xl bg-surface-2 p-3">“Chủ nhật có mở cửa không?”</p>
          </div>
          <Button variant="ghost" className="mt-4 px-0" onClick={() => window.dispatchEvent(new CustomEvent("petcare:open-chat"))}>Hỏi trợ lý ảo <ArrowRight className="size-4" /></Button>
        </div>
      </section>

      <div className="home-block home-block--panel py-8">
        <DoctorMarquee doctors={doctors ?? []} />
      </div>

      <section className="home-block home-block--base mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">A7 · Tin từ chủ nuôi</p>
        <h2 className="mt-2 text-3xl font-bold">Cảm nhận khách hàng</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ["Mochi", "Chị Hà", "Khám da liễu", "Mochi bị viêm da hơn một tháng không khỏi. Bác sĩ Dương làm xét nghiệm ngay hôm đó và đổi phác đồ, một tuần sau là đỡ hẳn."],
            ["Bơ", "Anh Tuấn", "Tiêm phòng", "Đặt lịch xong là có mail, đến nơi không phải chờ. Trước đi chỗ khác toàn gọi điện rồi vẫn phải xếp hàng."],
            ["Sushi", "Chị Linh", "Chăm sóc bé cao tuổi", "Bé nhà mình 9 tuổi rồi, đi khám định kỳ ở đây vì xem lại được hết hồ sơ cũ."],
          ].map(([pet, owner, service, quote]) => (
            <blockquote key={pet} className="rounded-2xl p-6 glass-card lift-hover">
              <p className="text-sm leading-6 text-muted-foreground">“{quote}”</p>
              <footer className="mt-5 text-sm font-semibold">{owner}, chủ bé {pet}</footer>
              <p className="mt-1 text-xs text-primary">{service}</p>
            </blockquote>
          ))}
        </div>
      </section>

      <section className="home-band mx-auto max-w-4xl px-4 py-16 sm:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">A8 · Giải đáp</p>
        <h2 className="mt-2 text-3xl font-bold">Câu hỏi thường gặp</h2>
        <div className="home-faq mt-6 divide-y divide-border rounded-2xl border border-border px-6">
          {[
            ["Tôi có phải đăng nhập mới xem được giá không?", "Không. Bảng giá, chi tiết dịch vụ và thông tin bác sĩ mở cho tất cả. Chỉ lưu dịch vụ yêu thích hoặc đặt lịch mới cần đăng nhập."],
            ["Một lần đặt lịch được mấy bé?", "Một bé. Xong bé thứ nhất, bạn quay lại chọn dịch vụ và đặt tiếp cho bé thứ hai."],
            ["Tôi chọn được bác sĩ không?", "Được. Sau khi chọn ngày giờ, hệ thống hiện danh sách bác sĩ còn trống trọn khung giờ đó."],
            ["Hủy lịch thế nào?", "Vào Lịch hẹn của tôi, chọn lịch cần hủy. Nên hủy trước giờ hẹn để nhường chỗ cho khách khác."],
            ["Thanh toán bằng cách nào?", "Quét mã QR khi đặt lịch, hoặc trả tại quầy sau khi làm xong dịch vụ."],
          ].map(([question, answer], index) => (
            <details key={question} open={index === 0} className="group py-4">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">{question}<span className="float-right text-primary transition-transform group-open:rotate-180">⌄</span></summary>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-8">
          <h2 className="text-3xl font-bold">Bé cưng nhà bạn đến lịch khám chưa?</h2>
          <p className="mt-3 text-muted-foreground">Bảng giá, chi tiết dịch vụ và thông tin bác sĩ luôn mở cho tất cả.</p>
          <Button asChild className="mt-6"><Link to="/dat-lich">Đặt lịch ngay <ArrowRight className="size-4" /></Link></Button>
        </div>
      </section>

    </div>
  );
}
