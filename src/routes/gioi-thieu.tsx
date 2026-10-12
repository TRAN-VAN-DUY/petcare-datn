import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin, Phone } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Reveal, Tilt3D } from "@/FE/components/motion-3d";

export const Route = createFileRoute("/gioi-thieu")({
  head: () => ({
    meta: [
      { title: "Về chúng tôi — PetCare Clinic" },
      { name: "description", content: "Câu chuyện, cơ sở vật chất và đội ngũ PetCare Clinic tại Hà Nội." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { data: doctors } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase.from("doctors").select("*").eq("is_active", true).order("years_experience", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="page-aura mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <section className="max-w-3xl animate-rise">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">B1 · Về PetCare</p>
        <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Chúng tôi chăm sóc thú cưng bằng cả trái tim</h1>
        <p className="mt-5 text-muted-foreground">PetCare Clinic ra đời với mong muốn mang tới dịch vụ thú y minh bạch và dễ tiếp cận cho mọi gia đình. Từ khám tổng quát, tiêm phòng, spa đến phẫu thuật, tất cả đều diễn ra tại một chi nhánh duy nhất với quy trình khép kín.</p>
        <p className="mt-3 text-muted-foreground">Chúng tôi cố tình giữ quy mô một cơ sở, để mỗi bé cưng đều có một bác sĩ nhớ mặt và nhớ bệnh.</p>
      </section>

      <section className="mt-16 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">B2 · Câu chuyện phòng khám</p>
          <h2 className="mt-3 text-3xl font-bold">Bắt đầu từ một con mèo không ai nhận chữa</h2>
          <div className="mt-5 space-y-4 text-sm leading-7 text-muted-foreground">
            <p>Năm 2013, bác sĩ Nguyễn Minh Anh nhận một con mèo hoang gãy chân sau mà ba phòng khám trước đó đều từ chối vì nó quá dữ và chủ nuôi không có đủ tiền. Ca mổ kéo dài bốn tiếng trong một phòng khám đi mượn. Con mèo sống, và người phụ nữ mang nó đến hôm ấy trở thành khách hàng đầu tiên của PetCare.</p>
            <p>Một năm sau, phòng khám mở cửa tại 120 Nguyễn Trãi với hai bác sĩ, một bàn khám và một chiếc máy siêu âm cũ. Nguyên tắc đặt ra từ ngày đầu vẫn giữ tới giờ: báo giá trước khi làm, không bán thuốc bé không cần, và không từ chối ca khó chỉ vì nó khó.</p>
            <p>Mười hai năm sau, chúng tôi vẫn chỉ có một cơ sở. Đó là lựa chọn, không phải giới hạn. Chúng tôi muốn khi bạn bước vào, người cầm hồ sơ của bé đã biết lần trước bé bị gì.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 self-start">
          <img src="/petcare-images/png/gt-01-cau-chuyen.png" alt="Câu chuyện phòng khám PetCare" width="1200" height="800" className="h-64 w-full rounded-2xl object-cover" />
          <img src="/petcare-images/png/gt-04-chi-nhanh.png" alt="Chi nhánh PetCare hôm nay" width="1200" height="800" className="mt-8 h-64 w-full rounded-2xl object-cover" />
        </div>
      </section>

      <section className="mt-16">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">B3 · Cột mốc</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[["2014", "Mở phòng khám đầu tiên tại Thanh Xuân với hai bác sĩ."], ["2018", "Trang bị phòng xét nghiệm và chẩn đoán hình ảnh tại chỗ."], ["2022", "Mở khu spa và lưu trú ngắn ngày."], ["2026", "Đưa vào vận hành hệ thống đặt lịch và hồ sơ bệnh án trực tuyến."]].map(([year, text]) => <div key={year} className="border-l-2 border-primary/40 pl-4"><p className="font-display text-xl font-bold text-primary">{year}</p><p className="mt-2 text-sm text-muted-foreground">{text}</p></div>)}
        </div>
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["12 năm", "hoạt động liên tục tại cùng một địa chỉ"], ["6 bác sĩ", "thú y đa khoa, tổng cộng 54 năm kinh nghiệm"], ["20.148", "lượt khám mỗi năm"], ["4,9/5", "từ 1.284 đánh giá của khách hàng"]].map(([number, label]) => <div key={number} className="rounded-2xl p-5 glass-card"><p className="font-display text-3xl font-bold text-primary">{number}</p><p className="mt-2 text-sm text-muted-foreground">{label}</p></div>)}
      </section>

      <section className="mt-16">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">B5 · Cơ sở vật chất</p>
        <h2 className="mt-3 text-3xl font-bold">Đi một vòng phòng khám</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">Bốn khu vực khép kín trong cùng một tầng, bé cưng không phải di chuyển ra ngoài giữa các bước điều trị.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[["/petcare-images/png/csvc-01-phong-kham.png", "Phòng khám", "Hai phòng tách biệt cho chó và mèo, giảm căng thẳng cho bé nhát."], ["/petcare-images/png/csvc-02-xet-nghiem.png", "Phòng xét nghiệm", "Máy huyết học, sinh hóa, siêu âm và X-quang kỹ thuật số."], ["/petcare-images/png/csvc-03-phong-mo.png", "Phòng mổ và hậu phẫu", "Có máy gây mê hô hấp và lồng hồi sức riêng."], ["/petcare-images/png/csvc-04-spa-luu-tru.png", "Khu spa và lưu trú", "Bồn tắm điều nhiệt, khu sấy tách biệt, lồng lưu trú có camera."]].map(([image, title, text]) => <article key={title} className="group overflow-hidden rounded-2xl glass-card"><img src={image} alt={title} width="1200" height="800" loading="lazy" className="aspect-[3/2] w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]" /><div className="p-5"><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm text-muted-foreground">{text}</p></div></article>)}
        </div>
      </section>

      <section className="mt-16">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">B6 · Đội ngũ đầy đủ</p>
        <h2 className="mt-3 text-3xl font-bold">Đội ngũ bác sĩ</h2>
        <p className="mt-2 text-muted-foreground">Tất cả bác sĩ đều là bác sĩ thú y đa khoa, khác biệt ở số năm kinh nghiệm và thành tựu.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(doctors ?? []).map((doctor, index) => <Reveal key={doctor.id} delay={index * 80}><Tilt3D className="h-full rounded-2xl p-5 glass-card lift-hover"><div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-display text-xl font-bold text-primary">{doctor.photo_url ? <img src={doctor.photo_url} alt={doctor.full_name} width="800" height="800" className="size-full object-cover" /> : doctor.full_name.split(" ").at(-1)?.[0]}</div><h3 className="mt-4 font-semibold">{doctor.full_name}</h3><p className="text-sm text-primary">{doctor.years_experience} năm kinh nghiệm</p><p className="mt-2 text-sm text-muted-foreground">{doctor.bio}</p><Button asChild variant="ghost" className="mt-3 px-0"><Link to="/dat-lich">Đặt lịch với bác sĩ <ArrowRight className="size-4" /></Link></Button></Tilt3D></Reveal>)}
        </div>
      </section>

      <section className="mt-16 border-t border-border/60 pt-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">B7 · Tuyển dụng</p>
        <h2 className="mt-3 text-2xl font-bold">Làm việc cùng chúng tôi</h2>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">Chúng tôi tuyển bác sĩ thú y và kỹ thuật viên quanh năm. Không yêu cầu nhiều năm kinh nghiệm, yêu cầu kiên nhẫn với con vật đang sợ.</p>
        <a href="mailto:vieclam@petcare.vn" className="mt-4 inline-block text-sm font-semibold text-primary underline">Gửi hồ sơ: vieclam@petcare.vn</a>
      </section>

      <section className="mt-16 border-t border-border/60 pt-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">B8 · Chi nhánh và giờ làm việc</p>
        <h2 className="mt-3 text-2xl font-bold">Một chi nhánh, một đội ngũ</h2>
        <div className="mt-4 space-y-2 text-sm text-muted-foreground"><p className="flex gap-2"><MapPin className="size-4 text-primary" />120 Nguyễn Trãi, Thanh Xuân, Hà Nội</p><p className="flex gap-2"><Phone className="size-4 text-primary" />1900 6868</p><p>Mở cửa 08:00 – 20:00 tất cả các ngày trong tuần. Bác sĩ nhận lịch hẹn từ thứ Hai đến thứ Bảy, 08:00 – 16:00.</p></div>
      </section>
    </div>
  );
}
