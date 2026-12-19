import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, type CSSProperties } from "react";
import { useDoctors, useHome } from "@/FE/hooks/queries/use-public";
import { CareTabs } from "@/FE/components/care-tabs";
import { FacilityBento } from "@/FE/components/facility-bento";
import aboutBanner from "@/FE/assets/slide-exam.jpg";
import petVet from "@/FE/assets/pet-vet.jpg";

export const Route = createFileRoute("/gioi-thieu")({
  head: () => ({
    meta: [
      { title: "Về chúng tôi — PetCare Clinic" },
      {
        name: "description",
        content: "Câu chuyện, cơ sở vật chất và đội ngũ PetCare Clinic tại Hà Nội.",
      },
    ],
  }),
  component: AboutPage,
});

// TODO: các cột mốc dưới đây chưa có trong API; cần chủ phòng khám xác nhận hoặc thêm vào nội dung do Admin quản lý.
const milestones = [
  { year: "2014", text: "Mở phòng khám đầu tiên tại Thanh Xuân với hai bác sĩ." },
  { year: "2018", text: "Trang bị phòng xét nghiệm và chẩn đoán hình ảnh tại chỗ." },
  { year: "2022", text: "Mở khu spa và lưu trú ngắn ngày." },
  { year: "2026", text: "Đưa vào vận hành hệ thống đặt lịch và hồ sơ bệnh án trực tuyến." },
];

// Gắn hiệu ứng "cuộn tới mới hiện" cho từng khối; step tăng thì khối hiện trễ hơn 80ms (tối đa 6 bậc).
const reveal = (step = 0) => ({
  "data-reveal": "",
  style: { "--reveal-delay": `${Math.min(step, 6) * 80}ms` } as CSSProperties,
});

function AboutPage() {
  // Parallax nhẹ cho ảnh banner: ảnh trôi chậm hơn nội dung khi cuộn. Tắt khi bật giảm chuyển động.
  const bannerImageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = bannerImageRef.current;
    if (!layer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const offset = Math.min(window.scrollY, 600) * 0.15;
        layer.style.transform = `translate3d(0, ${offset}px, 0)`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const { data: home } = useHome();
  const { data: doctors, isLoading: doctorsLoading, isError: doctorsError } = useDoctors();
  // Các bác sĩ cùng chuyên môn chính, khác nhau ở số năm kinh nghiệm và thành tựu: xếp nhiều kinh nghiệm lên trước
  const teamDoctors = [...(doctors ?? [])].sort(
    (x, y) => (y.experience_years ?? 0) - (x.experience_years ?? 0),
  );
  const intro = home?.contents?.intro;

  return (
    <div data-reveal-replay="">
      {/* Banner đầu trang tràn hết chiều ngang. Ảnh gốc chỉ rộng 768px nên đặt ở nửa phải
          (phóng ~1,3 lần, vẫn nét) và hòa dần vào nền tối bên trái thay vì kéo phủ cả banner. */}
      <section className="relative flex h-[488px] items-center overflow-hidden bg-surface-2">
        {/* Ảnh gốc tông tối: nền sáng chỉ tăng sáng nhẹ để không chói, nền tối giữ gần như ảnh gốc */}
        <div
          ref={bannerImageRef}
          className="absolute -top-24 bottom-0 right-0 w-full will-change-transform md:w-[60%]"
        >
          <img
            src={aboutBanner}
            alt="Bác sĩ thú y dùng ống nghe khám cho chú chó Golden Retriever"
            width={768}
            height={960}
            className="about-hero-img h-full w-full object-cover object-[50%_35%] brightness-[1.3] saturate-[1.05] dark:brightness-[0.9] dark:saturate-100"
          />
        </div>
        <div
          className="absolute inset-0 bg-surface-2/80 md:bg-transparent md:bg-linear-to-r md:from-surface-2 md:from-40% md:via-surface-2/70 md:via-55% md:to-transparent"
          aria-hidden="true"
        />
        <div className="relative mx-auto w-full max-w-7xl px-4 text-center sm:px-6 md:text-left">
          <div className="md:max-w-[48%]">
            {/* Tiêu đề trồi lên từng dòng sau mặt nạ, rồi nét gạch chân tự vẽ dưới chữ PetCare */}
            <h1 className="font-display text-4xl font-bold tracking-[-0.02em] sm:text-6xl">
              <span className="line-mask">
                <span style={{ "--line-delay": "120ms" } as CSSProperties}>Câu chuyện</span>
              </span>
              <span className="line-mask">
                <span style={{ "--line-delay": "240ms" } as CSSProperties}>
                  của{" "}
                  <span className="relative inline-block">
                    <span className="text-gradient">PetCare</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 200 12"
                      preserveAspectRatio="none"
                      className="absolute -bottom-1 left-0 h-3 w-full text-primary"
                    >
                      <path
                        className="draw-line"
                        pathLength={1}
                        d="M2 8 Q 60 2 110 6 T 198 4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </span>
              </span>
            </h1>
            <p
              {...reveal(5)}
              className="mt-6 max-w-[65ch] text-base leading-[1.65] text-muted-foreground sm:text-lg"
            >
              {intro?.body ||
                "Nơi những tấm lòng nhân ái, những con người ân cần, tận tuỵ vì sức khoẻ và hạnh phúc của thú cưng."}
            </p>
          </div>
        </div>
      </section>

      {/* Về chúng tôi: tấm nền bo hai góc trên, đè lên đáy banner 40px như trang mẫu */}
      <section className="relative z-10 -mt-10 rounded-t-[40px] bg-card px-4 pb-24 pt-14 shadow-[0_-16px_40px_-24px_rgb(0_0_0/0.35)] sm:px-6 md:pb-[112px] md:pt-[72px] dark:border-t dark:border-primary/25 dark:bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-card))]">
        <div className="mx-auto max-w-[1180px]">
          <h2
            {...reveal(0)}
            className="text-balance text-center font-display text-3xl font-bold tracking-[-0.02em] sm:text-5xl"
          >
            Về Chúng Tôi
          </h2>
          <div className="mt-10 grid gap-x-12 gap-y-6 text-[15px] leading-[1.65] text-muted-foreground md:text-base lg:grid-cols-2">
            <div {...reveal(1)} className="space-y-4">
              <p>
                Thú cưng là một phần quan trọng như một thành viên gia đình của chúng ta. Vì vậy,
                khi thú cưng của chúng ta bị nhiễm bệnh, hiển nhiên chúng ta cũng muốn chúng được
                các chuyên gia tận tuỵ chăm sóc.
              </p>
              <p>
                Chúng tôi thành lập PetCare Clinic để đáp ứng nhu cầu cung cấp các dịch vụ chăm sóc
                sức khỏe và thú y chất lượng cao cho các gia đình nuôi thú cưng tại Hà Nội.
              </p>
            </div>
            <div {...reveal(2)} className="space-y-4">
              <p>
                Khi nói đến sức khỏe của thú cưng, chúng tôi áp dụng các tiêu chuẩn cao nhất mà bạn
                có thể tìm thấy ở các bệnh viện thú y tốt nhất ở Bắc Mỹ, Châu Âu và Úc.
              </p>
              <p>
                Chúng tôi luôn coi trọng việc xây dựng mối quan hệ tin cậy và lâu dài với khách
                hàng. PetCare tin rằng khách hàng sẽ hoàn toàn yên tâm khi giao thú cưng của mình
                cho chúng tôi.
              </p>
            </div>
          </div>

          {/* Cột mốc quan trọng: dòng thời gian ngang trên desktop, màn nhỏ hơn xếp thành lưới */}
          <div className="mt-16 md:mt-20">
            <h3
              {...reveal(0)}
              className="text-balance text-center font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl"
            >
              Cột Mốc Quan Trọng
            </h3>
            <ol className="relative mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-3 hidden h-0.5 rounded-full bg-linear-to-r from-primary/5 via-primary/45 to-primary/5 lg:block"
              />
              {milestones.map((item, index) => (
                <li key={item.year} {...reveal(index + 1)} className="relative">
                  <span className="relative z-10 flex size-6 items-center justify-center rounded-full bg-primary/20 ring-4 ring-card dark:ring-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-card))]">
                    <span className="size-2.5 rounded-full bg-primary" />
                  </span>
                  <p className="mt-4 font-display text-3xl font-extrabold tracking-[-0.02em] text-primary">
                    {item.year}
                  </p>
                  <p className="mt-2 max-w-[32ch] text-[15px] leading-[1.65] text-muted-foreground">
                    {item.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Đội ngũ y khoa: lấy từ GET /doctors */}
      <section className="relative z-20 -mt-10 rounded-t-[40px] bg-surface-2 px-4 pb-14 pt-14 shadow-[0_-16px_40px_-24px_rgb(0_0_0/0.25)] sm:px-6 md:pb-[72px] md:pt-[72px] dark:border-t dark:border-border/60 dark:bg-background">
        <div className="mx-auto max-w-[1180px] text-center">
          <h2
            {...reveal(0)}
            className="text-balance font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl"
          >
            Đội Ngũ Y Khoa
          </h2>
          <p
            {...reveal(1)}
            className="mx-auto mt-4 max-w-[65ch] text-[15px] leading-[1.65] text-muted-foreground md:text-base"
          >
            Đội ngũ của chúng tôi gồm những bác sĩ thú y đa khoa, gắn kết bằng đam mê, nhiệt huyết
            và tình yêu dành cho động vật.
          </p>
          <h3
            {...reveal(0)}
            className="mt-14 text-balance font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl"
          >
            Bác Sĩ Thú Y
          </h3>
          {doctorsLoading ? (
            <p className="mt-6 text-sm text-muted-foreground" role="status">
              Đang tải danh sách bác sĩ…
            </p>
          ) : doctorsError ? (
            <p className="mt-6 text-sm text-muted-foreground" role="alert">
              Chưa tải được danh sách bác sĩ. Bạn tải lại trang nhé.
            </p>
          ) : teamDoctors.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Danh sách bác sĩ đang được cập nhật.
            </p>
          ) : (
            <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-14">
              {teamDoctors.map((doctor, index) => (
                <li
                  key={doctor.id}
                  {...reveal(index % 3)}
                  className="group w-[calc(50%-16px)] md:w-[calc((100%-64px)/3)]"
                >
                  <div className="relative mx-auto size-40 overflow-hidden rounded-full bg-linear-to-b from-primary/10 to-primary/20 ring-4 ring-card sm:size-48 dark:ring-surface-2">
                    {doctor.avatar_url ? (
                      <img
                        src={doctor.avatar_url}
                        alt={`Chân dung ${doctor.full_name}`}
                        width={192}
                        height={192}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 ease-[cubic-bezier(.2,0,.2,1)] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="grid h-full w-full place-items-center font-display text-4xl font-bold text-primary"
                      >
                        {doctor.full_name.trim().split(/\s+/).at(-1)?.charAt(0)}
                      </span>
                    )}
                  </div>
                  <p className="mt-4 font-display text-lg font-bold tracking-[-0.02em] sm:text-xl">
                    {doctor.full_name}
                  </p>
                  {doctor.experience_years ? (
                    <p className="mt-1 text-sm font-semibold text-primary">
                      {doctor.experience_years} năm kinh nghiệm
                    </p>
                  ) : null}
                  {doctor.achievements && (
                    <p className="mx-auto mt-2 max-w-[36ch] text-[15px] leading-[1.65] text-muted-foreground">
                      {doctor.achievements}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Banner khẩu hiệu tràn gần hết chiều ngang, bo đủ 4 góc; ảnh phủ một lớp màu chủ đạo đậm nên chữ trắng luôn rõ ở cả hai chế độ */}
      <section className="relative z-20 bg-surface-2 px-2 pb-14 sm:px-4 md:pb-[72px] dark:bg-background">
        <div
          {...reveal(0)}
          className="relative flex h-[360px] items-center justify-center overflow-hidden rounded-[32px] md:h-[450px]"
        >
          <img
            src={petVet}
            alt="Bác sĩ thú y đeo găng tay kiểm tra miệng cho chú chó Golden Retriever con"
            width={768}
            height={512}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-[50%_40%]"
          />
          <div
            className="absolute inset-0 bg-primary opacity-70 mix-blend-multiply"
            aria-hidden="true"
          />
          <div className="absolute inset-0 bg-black/45" aria-hidden="true" />
          <h2
            {...reveal(3)}
            className="relative px-6 text-center font-display text-3xl font-bold leading-[1.3] tracking-[-0.02em] text-balance text-white sm:text-4xl md:text-5xl"
          >
            Xây dựng một nơi
            <br />
            bé cưng luôn được đặt lên hàng đầu.
          </h2>
        </div>
      </section>

      {/* Chăm sóc sức khỏe toàn diện: tab bên trái, chồng thẻ 3D bên phải (giống trang mẫu) */}
      <section className="relative z-30 -mt-10 rounded-t-[40px] bg-background px-4 pb-24 pt-14 shadow-[0_-16px_40px_-24px_rgb(0_0_0/0.25)] sm:px-6 md:pb-[112px] md:pt-[72px] dark:border-t dark:border-primary/25 dark:bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-card))]">
        <div className="mx-auto max-w-[1180px]">
          <CareTabs title="Chăm sóc sức khỏe toàn diện" />
        </div>
      </section>

      {/* Cơ sở vật chất: lưới bento 4 cảnh minh họa, vệt sáng theo con trỏ khi rê chuột */}
      <section className="relative z-40 -mt-10 rounded-[40px] bg-surface-2 px-4 py-14 shadow-[0_-16px_40px_-24px_rgb(0_0_0/0.3)] sm:px-6 md:py-24 dark:border-t dark:border-border/60 dark:bg-background">
        <div className="mx-auto max-w-[1180px]">
          <FacilityBento />
        </div>
      </section>
    </div>
  );
}
