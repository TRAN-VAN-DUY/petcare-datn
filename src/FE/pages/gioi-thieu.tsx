import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Award, HeartHandshake, Microscope } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Reveal, Tilt3D } from "@/FE/components/motion-3d";

export const Route = createFileRoute("/gioi-thieu")({
  head: () => ({
    meta: [
      { title: "Về chúng tôi — PetCare Clinic" },
      {
        name: "description",
        content:
          "Câu chuyện, giá trị và đội ngũ bác sĩ thú y của PetCare Clinic tại Hà Nội.",
      },
      { property: "og:title", content: "Về PetCare Clinic" },
      {
        property: "og:description",
        content: "Đội ngũ bác sĩ thú y tận tâm cùng trang thiết bị chẩn đoán hiện đại.",
      },
    ],
  }),
  component: AboutPage,
});

const values = [
  {
    icon: HeartHandshake,
    title: "Tận tâm",
    desc: "Mỗi bé cưng được theo dõi bởi một bác sĩ phụ trách xuyên suốt quá trình điều trị.",
  },
  {
    icon: Microscope,
    title: "Chuẩn xác",
    desc: "Xét nghiệm, siêu âm và X-quang ngay tại chỗ để rút ngắn thời gian chẩn đoán.",
  },
  {
    icon: Award,
    title: "Minh bạch",
    desc: "Bảng giá công khai, mọi dịch vụ phát sinh đều được xác nhận trước khi thực hiện.",
  },
];

function AboutPage() {
  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("*")
        .eq("is_active", true)
        .order("years_experience", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="page-aura mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="max-w-3xl animate-rise">
        <h1 className="text-4xl font-bold sm:text-5xl">
          Chúng tôi chăm sóc thú cưng <span className="text-gradient">bằng cả trái tim</span>
        </h1>
        <p className="mt-5 text-muted-foreground">
          PetCare Clinic ra đời với mong muốn mang tới dịch vụ thú y minh bạch và dễ tiếp cận cho
          mọi gia đình. Từ khám tổng quát, tiêm phòng, spa đến phẫu thuật, tất cả đều diễn ra tại
          một chi nhánh duy nhất với quy trình khép kín.
        </p>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3 scene-3d">
        {values.map((v, i) => (
          <Reveal key={v.title} delay={i * 90}>
            <Tilt3D className="h-full rounded-2xl p-6 glass-card lift-hover shine-hover">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <v.icon className="size-5" />
            </span>
            <h2 className="mt-4 text-lg font-semibold">{v.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{v.desc}</p>
            </Tilt3D>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <h2 className="mt-16 text-3xl font-bold">Đội ngũ bác sĩ</h2>
      </Reveal>
      <p className="mt-2 text-sm text-muted-foreground">
        Tất cả bác sĩ đều là bác sĩ thú y đa khoa, khác biệt ở số năm kinh nghiệm và thành tựu.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(doctors ?? []).map((d, i) => (
          <Reveal key={d.id} delay={i * 80}>
            <Tilt3D className="h-full rounded-2xl p-6 glass-card lift-hover shine-hover">
            <div className="flex size-14 items-center justify-center rounded-full bg-accent/20 font-display text-lg font-bold text-accent">
              {d.full_name.split(" ").slice(-1)[0]?.[0]}
            </div>
            <h3 className="mt-4 text-base font-semibold">{d.full_name}</h3>
            <p className="text-sm text-primary">{d.years_experience} năm kinh nghiệm</p>
            <p className="mt-3 text-sm text-muted-foreground">{d.bio}</p>
            <p className="mt-3 text-xs text-muted-foreground">{d.achievements}</p>
            </Tilt3D>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
