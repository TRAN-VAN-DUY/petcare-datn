import { Link } from "@tanstack/react-router";
import { ArrowRight, Quote } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { Marquee } from "@/FE/components/motion-3d";
import doctorMinhAnh from "@/FE/assets/doctor-minh-anh.jpg";
import doctorLanChi from "@/FE/assets/doctor-lan-chi.jpg";
import doctorQuocHuy from "@/FE/assets/doctor-quoc-huy.jpg";
import doctorThuHa from "@/FE/assets/doctor-thu-ha.jpg";

type Doctor = Database["public"]["Tables"]["doctors"]["Row"];
type DoctorCardData = Pick<Doctor, "id" | "full_name" | "years_experience" | "achievements" | "bio" | "photo_url">;

const doctorImages = [doctorMinhAnh, doctorLanChi, doctorQuocHuy, doctorThuHa];

const fallbackDoctors: DoctorCardData[] = [
  {
    id: "demo-minh-anh",
    full_name: "BS. Nguyễn Minh Anh",
    years_experience: 12,
    achievements: "Chuyên khoa nội tổng quát và chăm sóc thú cưng cao tuổi.",
    bio: "Tận tâm đồng hành cùng sức khỏe thú cưng.",
    photo_url: doctorMinhAnh,
  },
  {
    id: "demo-lan-chi",
    full_name: "BS. Trần Lan Chi",
    years_experience: 9,
    achievements: "Chuyên gia da liễu, dinh dưỡng và phục hồi cho chó mèo.",
    bio: "Tận tâm đồng hành cùng sức khỏe thú cưng.",
    photo_url: doctorLanChi,
  },
  {
    id: "demo-quoc-huy",
    full_name: "BS. Lê Quốc Huy",
    years_experience: 10,
    achievements: "Phụ trách phẫu thuật, chấn thương và cấp cứu thú y.",
    bio: "Tận tâm đồng hành cùng sức khỏe thú cưng.",
    photo_url: doctorQuocHuy,
  },
  {
    id: "demo-thu-ha",
    full_name: "BS. Phạm Thu Hà",
    years_experience: 8,
    achievements: "Chuyên khoa răng miệng và chăm sóc sức khỏe dự phòng.",
    bio: "Tận tâm đồng hành cùng sức khỏe thú cưng.",
    photo_url: doctorThuHa,
  },
];

function DoctorCard({ doctor }: { doctor: DoctorCardData }) {
  const initials = doctor.full_name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(-2)
    .toUpperCase();

  return (
    <article className="doctor-marquee-card group w-[min(360px,calc(100vw-2rem))] shrink-0 rounded-2xl p-5 glass-card">
      <div className="doctor-marquee-card-top">
        <div className="doctor-marquee-avatar" aria-hidden="true">
          {doctor.photo_url ? (
            <img src={doctor.photo_url} alt="" loading="lazy" />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold">{doctor.full_name}</h3>
          <p className="mt-1 text-sm text-primary">{doctor.years_experience} năm kinh nghiệm</p>
        </div>
        <Quote className="doctor-marquee-quote" aria-hidden="true" />
      </div>
      <p className="mt-4 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">
        {doctor.achievements || doctor.bio || "Tận tâm đồng hành cùng sức khỏe thú cưng."}
      </p>
      <Link to="/dat-lich" className="doctor-marquee-link mt-4">
        Đặt lịch với bác sĩ <ArrowRight className="size-4" />
      </Link>
    </article>
  );
}

export function DoctorMarquee({ doctors }: { doctors: Doctor[] }) {
  const displayDoctors: DoctorCardData[] = doctors.length
    ? doctors.map((doctor, index) => ({
        ...doctor,
        photo_url: doctor.photo_url || doctorImages[index % doctorImages.length] || null,
      }))
    : fallbackDoctors;
  const marqueeDoctors = [...displayDoctors, ...displayDoctors];

  return (
    <section className="doctor-marquee-section" aria-labelledby="doctor-team-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <header className="doctor-marquee-header">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Đội ngũ chuyên môn</p>
            <h2 id="doctor-team-title" className="mt-3 text-3xl font-bold sm:text-4xl">
              Những người chăm sóc <span className="text-gradient">bé cưng</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            Kinh nghiệm vững vàng, thái độ dịu dàng và luôn dành thời gian lắng nghe từng người bạn nhỏ.
          </p>
        </header>
      </div>

      <div className="mt-10 space-y-4" aria-label="Đội ngũ bác sĩ">
        <Marquee duration={48} className="doctor-marquee-row">
          {marqueeDoctors.map((doctor, index) => (
            <DoctorCard key={`top-${doctor.id}-${index}`} doctor={doctor} />
          ))}
        </Marquee>
        <Marquee duration={54} className="doctor-marquee-row doctor-marquee-row-reverse">
          {[...marqueeDoctors].reverse().map((doctor, index) => (
            <DoctorCard key={`bottom-${doctor.id}-${index}`} doctor={doctor} />
          ))}
        </Marquee>
      </div>
    </section>
  );
}
