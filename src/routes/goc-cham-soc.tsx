import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type CSSProperties, type PointerEvent } from "react";
import { BookOpen, Clock3, Newspaper, PawPrint, Stethoscope } from "lucide-react";
import { cn } from "@/FE/lib/utils";

export const Route = createFileRoute("/goc-cham-soc")({
  head: () => ({
    meta: [
      { title: "Góc chăm sóc — PetCare Clinic" },
      {
        name: "description",
        content: "Những điều nên biết trước khi bé cưng cần tới phòng khám.",
      },
    ],
  }),
  component: CareCornerPage,
});

const categories = ["Tất cả", "Dinh dưỡng", "Phòng bệnh", "Hành vi", "Chăm sóc tại nhà"];
// Ảnh bài viết: ảnh chụp thật từ Pexels (nguồn ở public/petcare-images/webp/NGUON-ANH.txt)
const articles = [
  {
    category: "Phòng bệnh",
    title: "Lịch tiêm phòng đầy đủ cho chó con theo từng tháng tuổi",
    excerpt: "Mũi đầu tiêm lúc 6 tuần, nhưng nhiều người đợi tới 3 tháng. Khoảng trống đó là lúc chó con dễ mắc parvo nhất.",
    readTime: "5 phút đọc",
    author: "BS. Nguyễn Minh Anh",
    image: "/petcare-images/webp/blog-05-lich-tiem-cho-con.webp",
    alt: "Bác sĩ thú y khám cho chú chó Phốc sóc trên bàn khám",
  },
  {
    category: "Phòng bệnh",
    title: "Mèo trong nhà có cần tiêm dại không",
    excerpt: "Câu trả lời ngắn là có. Mèo không ra ngoài vẫn có thể bị dơi hoặc chuột vào nhà cắn.",
    readTime: "4 phút đọc",
    author: "BS. Vũ Khánh Linh",
    image: "/petcare-images/webp/blog-06-meo-tiem-dai.webp",
    alt: "Mèo mướp nhìn nghiêng, cận cảnh khuôn mặt",
  },
  {
    category: "Dinh dưỡng",
    title: "Bé thừa cân bao nhiêu là đáng lo",
    excerpt: "Sờ được xương sườn mà không phải ấn mạnh là mức ổn. Không sờ thấy nghĩa là bé đã thừa ít nhất 15 phần trăm.",
    readTime: "6 phút đọc",
    author: "BS. Phạm Quốc Bảo",
    image: "/petcare-images/webp/blog-07-thua-can.webp",
    alt: "Bát hạt thức ăn cho chó đặt trên sàn gỗ, cạnh hai bàn chân của bé",
  },
  {
    category: "Dinh dưỡng",
    title: "Mười loại thức ăn người mà chó mèo không được ăn",
    excerpt: "Nho và nho khô gây suy thận cấp ở chó chỉ với một lượng rất nhỏ. Danh sách còn chín thứ nữa có trong bếp nhà bạn.",
    readTime: "7 phút đọc",
    author: "BS. Lê Thuỳ Dương",
    image: "/petcare-images/webp/blog-08-thuc-an-cam.webp",
    alt: "Chùm nho và quả táo, ảnh đen trắng",
  },
  {
    category: "Hành vi",
    title: "Vì sao mèo giấu bệnh, và những dấu hiệu bạn vẫn nhận ra được",
    excerpt: "Mèo ốm thường không kêu. Thay đổi đầu tiên nằm ở chỗ nó ngủ và cách nó nhảy lên cao.",
    readTime: "5 phút đọc",
    author: "BS. Vũ Khánh Linh",
    image: "/petcare-images/webp/blog-09-meo-giau-benh.webp",
    alt: "Mèo mướp lông dài nằm nép dưới gầm giường nhìn ra",
  },
  {
    category: "Hành vi",
    title: "Tập cho bé quen với việc đi khám",
    excerpt: "Phần lớn bé sợ phòng khám vì chỉ tới đó khi đau. Vài buổi làm quen không khám sẽ đổi được điều đó.",
    readTime: "4 phút đọc",
    author: "BS. Nguyễn Minh Anh",
    image: "/petcare-images/webp/blog-10-tap-di-kham.webp",
    alt: "Bác sĩ thú y bế chú chó Phốc sóc đang vui vẻ",
  },
  {
    category: "Chăm sóc tại nhà",
    title: "Cắt móng tại nhà mà không làm bé chảy máu",
    excerpt: "Phần tuỷ bên trong móng là chỗ đau. Với móng trắng bạn nhìn thấy nó, với móng đen thì có một cách khác.",
    readTime: "5 phút đọc",
    author: "BS. Trần Hải Đăng",
    image: "/petcare-images/webp/blog-11-cat-mong.webp",
    alt: "Cắt móng cho thú cưng bằng kìm cắt móng chuyên dụng",
  },
  {
    category: "Chăm sóc tại nhà",
    title: "Chăm bé sau khi triệt sản trong 10 ngày đầu",
    excerpt: "Ba ngày đầu bé sẽ ít ăn và nằm nhiều, đó là bình thường. Những dấu hiệu sau thì không.",
    readTime: "6 phút đọc",
    author: "BS. Trần Hải Đăng",
    image: "/petcare-images/webp/blog-12-sau-triet-san.webp",
    alt: "Chú chó đeo vòng chống liếm sau phẫu thuật, ngồi trong nhà",
  },
];

type Article = (typeof articles)[number];

// Token "quick" 200ms và "base" 300ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Số bác sĩ viết bài và khoảng thời gian đọc tính thẳng từ danh sách bài, không đặt số liệu riêng
const authorCount = new Set(articles.map((article) => article.author)).size;
const readMinutes = articles.map((article) => Number.parseInt(article.readTime, 10)).filter(Number.isFinite);

// Chữ cái đầu của tên bác sĩ làm ảnh đại diện: "BS. Nguyễn Minh Anh" -> "A"
const initial = (author: string) => author.split(" ").at(-1)?.[0] ?? "B";

// Vệt sáng theo con trỏ trên thẻ: ghi vị trí chuột vào biến CSS, không render lại
const trackPointer = (event: PointerEvent<HTMLElement>) => {
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
  card.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
};

function CareCornerPage() {
  const [category, setCategory] = useState("Tất cả");
  const filtered = useMemo(
    () => articles.filter((article) => category === "Tất cả" || article.category === category),
    [category],
  );
  const counts = useMemo(() => {
    const map = new Map<string, number>([["Tất cả", articles.length]]);
    for (const article of articles) map.set(article.category, (map.get(article.category) ?? 0) + 1);
    return map;
  }, []);
  const [featured, ...rest] = filtered;

  const stats = [
    { icon: Newspaper, value: String(articles.length), label: "bài viết" },
    { icon: Stethoscope, value: String(authorCount), label: "bác sĩ viết bài" },
    {
      icon: Clock3,
      value: readMinutes.length ? `${Math.min(...readMinutes)}–${Math.max(...readMinutes)}` : "–",
      label: "phút mỗi bài",
    },
  ];

  return (
    <div>
      {/* Băng đầu trang: nền xanh nhạt riêng, hoạ tiết vòng tròn và dấu chân mờ */}
      <section className="relative overflow-hidden border-b border-primary/15 bg-[color-mix(in_oklab,var(--color-primary)_13%,var(--color-background))] dark:bg-[color-mix(in_oklab,var(--color-primary)_8%,var(--color-background))]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 size-[420px] rounded-full border-[56px] border-primary/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-1/3 size-80 rounded-full bg-primary/15 blur-3xl" />
        <PawPrint aria-hidden="true" className="pointer-events-none absolute bottom-12 right-[10%] size-20 -rotate-12 text-primary/15" />
        <PawPrint aria-hidden="true" className="pointer-events-none absolute right-[34%] top-12 hidden size-10 rotate-12 text-primary/15 md:block" />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-14 sm:px-6 md:pt-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:pb-24">
          <div>
            <p
              data-reveal
              className="inline-flex items-center gap-2 rounded-full bg-card/70 px-3 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary ring-1 ring-primary/20 backdrop-blur"
            >
              <BookOpen className="size-3.5" aria-hidden="true" />
              Bài viết từ bác sĩ PetCare
            </p>
            <h1
              data-reveal
              style={{ "--reveal-delay": "80ms" } as CSSProperties}
              className="mt-5 text-balance font-display text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl lg:text-6xl"
            >
              Góc{" "}
              <span className="relative inline-block">
                <span className="text-gradient">chăm sóc</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-primary"
                >
                  <path className="draw-line" d="M2 8 Q 60 2 110 6 T 198 4" pathLength={1} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p
              data-reveal
              style={{ "--reveal-delay": "160ms" } as CSSProperties}
              className="mt-6 max-w-[58ch] text-[15px] leading-[1.65] text-muted-foreground md:text-base"
            >
              Bác sĩ của PetCare viết lại những câu được hỏi nhiều nhất trong phòng khám, để bạn đọc trước khi cần tới.
            </p>
          </div>

          {/* Ba con số tóm tắt, đều tính từ danh sách bài viết */}
          <dl className="grid grid-cols-3 gap-3">
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                data-reveal
                style={{ "--reveal-delay": `${200 + index * 80}ms` } as CSSProperties}
                className="flex flex-col rounded-2xl bg-card/80 p-4 shadow-[0_16px_32px_-28px_rgb(0_0_0/0.5)] ring-1 ring-border backdrop-blur sm:p-5"
              >
                <stat.icon className="size-5 text-primary" aria-hidden="true" />
                {/* dt đứng trước dd cho đúng ngữ nghĩa, đảo thứ tự hiển thị bằng order */}
                <dt className="order-3 mt-0.5 text-xs text-muted-foreground sm:text-sm">{stat.label}</dt>
                <dd className="order-2 mt-3 font-display text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        {/* Thanh lọc nổi lên mép dưới băng đầu trang, dính dưới header khi cuộn */}
        <div data-reveal className="sticky top-20 z-30 -mt-8">
          <div
            className="flex gap-2 overflow-x-auto rounded-2xl bg-card/95 p-2 shadow-[0_20px_40px_-28px_rgb(0_0_0/0.45)] ring-1 ring-border backdrop-blur-xl [scrollbar-width:none]"
            role="tablist"
            aria-label="Lọc bài viết theo chủ đề"
          >
            {categories.map((item) => {
              const active = category === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(item)}
                  className={cn(
                    `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-[background-color,color,box-shadow] ${quick} ${focusRing}`,
                    active
                      ? "bg-primary text-primary-foreground shadow-[0_10px_24px_-14px_var(--color-primary)]"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {item}
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs tabular-nums",
                      active ? "bg-primary-foreground/20" : "bg-secondary text-foreground/70",
                    )}
                  >
                    {counts.get(item) ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Đổi chủ đề thì danh sách dựng lại (key) để các thẻ trồi lên lần lượt */}
        <div key={category} role="tabpanel" aria-label={`Bài viết: ${category}`} className="mt-10">
          {featured ? (
            <>
              <FeaturedCard article={featured} />
              {rest.length > 0 && (
                <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((article, index) => (
                    <li key={article.title} className="care-card-in" style={{ animationDelay: `${(index + 1) * 70}ms` }}>
                      <ArticleCard article={article} />
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card p-10 text-center">
              <Newspaper className="size-8 text-primary" aria-hidden="true" />
              <p className="mt-3 font-semibold">Chưa có bài viết trong mục này</p>
              <p className="mt-1 text-sm text-muted-foreground">Bạn xem các chủ đề khác nhé.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AuthorLine({ article, light = false }: { article: Article; light?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
      <span className="inline-flex items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 items-center justify-center rounded-full font-display text-sm font-bold",
            light ? "bg-white/20 text-white ring-1 ring-white/30" : "bg-primary/12 text-primary",
          )}
        >
          {initial(article.author)}
        </span>
        <span className={cn("font-medium", light ? "text-white" : "text-foreground")}>{article.author}</span>
      </span>
      <span className={cn("inline-flex items-center gap-1", light ? "text-white/80" : "text-muted-foreground")}>
        <Clock3 className="size-3.5" aria-hidden="true" />
        {article.readTime}
      </span>
    </div>
  );
}

// Bài nổi bật: ảnh lớn, chữ trắng nằm trên lớp phủ tối phía dưới ảnh
function FeaturedCard({ article }: { article: Article }) {
  return (
    <article
      onPointerMove={trackPointer}
      className="care-card-in group relative isolate flex min-h-[400px] flex-col justify-end overflow-hidden rounded-[32px] shadow-[0_32px_64px_-40px_rgb(0_0_0/0.6)] ring-1 ring-border md:min-h-[460px]"
    >
      <img
        src={article.image}
        alt={article.alt}
        width={1200}
        height={800}
        loading="lazy"
        className={`absolute inset-0 -z-10 size-full object-cover transition-transform group-hover:scale-[1.03] motion-reduce:group-hover:scale-100 ${base}`}
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/40 via-45% to-transparent" />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 ${base} bg-[radial-gradient(420px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgb(255_255_255/0.14),transparent_60%)]`}
      />

      <div className="max-w-3xl p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">Bài nổi bật</span>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur">
            {article.category}
          </span>
        </div>
        <h2 className="mt-4 text-balance font-display text-2xl font-extrabold tracking-[-0.02em] text-white sm:text-4xl">
          {article.title}
        </h2>
        <p className="mt-3 max-w-[60ch] text-[15px] leading-[1.65] text-white/85 md:text-base">{article.excerpt}</p>
        <div className="mt-6 max-w-md">
          <AuthorLine article={article} light />
        </div>
      </div>
    </article>
  );
}

function ArticleCard({ article }: { article: Article }) {
  return (
    <article
      onPointerMove={trackPointer}
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl bg-card shadow-[0_16px_40px_-32px_rgb(0_0_0/0.5)] ring-1 ring-border transition-[transform,box-shadow] hover:-translate-y-1.5 hover:shadow-[0_28px_56px_-32px_rgb(0_0_0/0.55)] hover:ring-primary/40 motion-reduce:hover:translate-y-0 ${base}`}
    >
      <div className="relative overflow-hidden">
        <img
          src={article.image}
          alt={article.alt}
          width={1200}
          height={800}
          loading="lazy"
          className={`aspect-[3/2] w-full object-cover transition-transform group-hover:scale-[1.06] motion-reduce:group-hover:scale-100 ${base}`}
        />
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-primary shadow-sm backdrop-blur">
          {article.category}
        </span>
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 ${base} bg-[radial-gradient(320px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),color-mix(in_oklab,var(--color-primary)_10%,transparent),transparent_65%)]`}
      />
      <div className="relative flex flex-1 flex-col p-6">
        <h3 className={`text-balance font-display text-lg font-bold tracking-[-0.01em] transition-colors group-hover:text-primary ${quick}`}>
          {article.title}
        </h3>
        <p className="mb-5 mt-2 line-clamp-3 text-sm leading-[1.65] text-muted-foreground">{article.excerpt}</p>
        <div className="mt-auto border-t border-border pt-4">
          <AuthorLine article={article} />
        </div>
      </div>
    </article>
  );
}
