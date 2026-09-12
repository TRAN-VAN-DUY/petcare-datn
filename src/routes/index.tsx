import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarCheck, HeartPulse, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";
import heroPets from "@/assets/hero-pets.jpg";
import petCorgi from "@/assets/pet-corgi.jpg";
import petCat from "@/assets/pet-cat.jpg";
import petVet from "@/assets/pet-vet.jpg";
import petRabbit from "@/assets/pet-rabbit.jpg";
import petSpa from "@/assets/pet-spa.jpg";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatVND } from "@/lib/format";
import { Marquee, Reveal, Tilt3D } from "@/components/motion-3d";
import { Carousel, CountUp } from "@/components/motion-extra";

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
    title: "Bác sĩ giàu kinh nghiệm",
    desc: "Đội ngũ bác sĩ thú y đa khoa, theo dõi sát từng ca bệnh.",
  },
  {
    icon: CalendarCheck,
    title: "Đặt lịch trong 1 phút",
    desc: "Chọn bác sĩ, chọn giờ và nhận xác nhận ngay trên hệ thống.",
  },
  {
    icon: HeartPulse,
    title: "Hồ sơ bệnh án số",
    desc: "Lịch sử khám, đơn thuốc và ghi chú luôn sẵn sàng khi bạn cần.",
  },
  {
    icon: ShieldCheck,
    title: "Thanh toán an toàn",
    desc: "Quét mã QR tại quầy hoặc thanh toán online, minh bạch từng dịch vụ.",
  },
];

function Home() {
  const { data: services } = useQuery({
    queryKey: ["featured-services"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("price")
        .limit(6);
      if (error) throw error;
      return data;
    },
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

        {/* Bộ ảnh xếp nghiêng trôi phía sau tiêu đề */}
        <div className="hero-fan" aria-hidden="true">
          <div className="fan-card" style={{ left: "6%", top: "8%", ["--fan-rot" as string]: "-9deg", ["--fan-delay" as string]: "0.05s" }}>
            <img src={petCorgi} alt="" loading="lazy" width={768} height={512} />
          </div>
          <div className="fan-card fan-hide-sm" style={{ left: "34%", top: "2%", ["--fan-rot" as string]: "4deg", ["--fan-delay" as string]: "0.15s" }}>
            <img src={petVet} alt="" loading="lazy" width={768} height={512} />
          </div>
          <div className="fan-card" style={{ right: "5%", top: "10%", ["--fan-rot" as string]: "8deg", ["--fan-delay" as string]: "0.25s" }}>
            <img src={petCat} alt="" loading="lazy" width={768} height={512} />
          </div>
          <div className="fan-card" style={{ left: "2%", bottom: "6%", ["--fan-rot" as string]: "7deg", ["--fan-delay" as string]: "0.35s" }}>
            <img src={petSpa} alt="" loading="lazy" width={768} height={512} />
          </div>
          <div className="fan-card fan-hide-sm" style={{ left: "30%", bottom: "-4%", ["--fan-rot" as string]: "-6deg", ["--fan-delay" as string]: "0.45s" }}>
            <img src={heroPets} alt="" loading="lazy" width={1600} height={1104} />
          </div>
          <div className="fan-card" style={{ right: "3%", bottom: "4%", ["--fan-rot" as string]: "-8deg", ["--fan-delay" as string]: "0.55s" }}>
            <img src={petRabbit} alt="" loading="lazy" width={768} height={512} />
          </div>
          <div className="fan-dim" />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 pb-28 pt-24 text-center sm:px-6 lg:pb-36 lg:pt-32">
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
                { n: 20, suffix: "K+", decimals: 0, v: "Lượt khám mỗi năm" },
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

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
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

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Dịch vụ nổi bật</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Giá minh bạch, thời lượng rõ ràng cho từng dịch vụ.
            </p>
          </div>
          <Button asChild variant="ghost" className="arrow-nudge">
            <Link to="/dich-vu">
              Tất cả dịch vụ <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>

        <Marquee className="mt-8" duration={55}>
          {(services ?? []).map((s) => (
            <Tilt3D key={s.id} className="w-[320px] rounded-2xl p-6 glass-card lift-hover shine-hover">
              <Link to="/dich-vu" className="block">
                <span className="text-xs uppercase tracking-wide text-primary">{s.category}</span>
                <h3 className="mt-2 text-lg font-semibold">{s.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
                <p className="mt-4 font-display text-xl font-bold">{formatVND(s.price)}</p>
              </Link>
            </Tilt3D>
          ))}
        </Marquee>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 scene-3d">
        <Reveal as="div">
          <h2 className="text-3xl font-bold">Đội ngũ bác sĩ</h2>
        </Reveal>
        <Carousel
          className="mt-8"
          perView={3}
          items={(doctors ?? []).map((d) => (
            <Tilt3D key={d.id} className="h-full rounded-2xl p-6 glass-card lift-hover shine-hover shine-hover">
              <div className="flex size-14 items-center justify-center rounded-full bg-accent/20 font-display text-lg font-bold text-accent">
                {d.full_name.split(" ").slice(-1)[0]?.[0]}
              </div>
              <h3 className="mt-4 text-base font-semibold">{d.full_name}</h3>
              <p className="text-sm text-primary">{d.years_experience} năm kinh nghiệm</p>
              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{d.achievements}</p>
            </Tilt3D>
          ))}
        />
      </section>
    </div>
  );
}
