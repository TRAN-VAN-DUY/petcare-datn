import { Link } from "@tanstack/react-router";
import { ArrowRight, Quote } from "lucide-react";
import type { Doctor } from "@/FE/lib/api-types";
import { Marquee } from "@/FE/components/motion-3d";

function DoctorCard({ doctor }: { doctor: Doctor }) {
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
          {doctor.avatar_url ? (
            <img src={doctor.avatar_url} alt="" width={56} height={56} loading="lazy" />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold">{doctor.full_name}</h3>
          {doctor.experience_years ? (
            <p className="mt-1 text-sm text-primary">{doctor.experience_years} năm kinh nghiệm</p>
          ) : null}
        </div>
        <Quote className="doctor-marquee-quote" aria-hidden="true" />
      </div>
      <p className="mt-4 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">
        {doctor.achievements || "Bác sĩ thú y tại phòng khám."}
      </p>
      <Link to="/dich-vu" className="doctor-marquee-link mt-4">
        Đặt lịch với bác sĩ <ArrowRight className="size-4" />
      </Link>
    </article>
  );
}

export function DoctorMarquee({ doctors }: { doctors: Doctor[] }) {
  const marqueeDoctors = [...doctors, ...doctors];

  return (
    <section className="doctor-marquee-section" aria-labelledby="doctor-team-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <header className="doctor-marquee-header">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Đội ngũ chuyên môn
            </p>
            <h2 id="doctor-team-title" className="mt-3 text-3xl font-bold sm:text-4xl">
              Những người chăm sóc <span className="text-gradient">bé cưng</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            Kinh nghiệm vững vàng, thái độ dịu dàng và luôn dành thời gian lắng nghe từng người bạn
            nhỏ.
          </p>
        </header>
      </div>

      {doctors.length === 0 ? (
        <p className="mx-auto mt-10 max-w-7xl px-4 text-sm text-muted-foreground sm:px-6">
          Danh sách bác sĩ đang được cập nhật.
        </p>
      ) : (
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
      )}
    </section>
  );
}
