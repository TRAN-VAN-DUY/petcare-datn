import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight, Clock3 } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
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
const articles = [
  {
    category: "Phòng bệnh",
    title: "Lịch tiêm phòng đầy đủ cho chó con theo từng tháng tuổi",
    excerpt: "Mũi đầu tiêm lúc 6 tuần, nhưng nhiều người đợi tới 3 tháng. Khoảng trống đó là lúc chó con dễ mắc parvo nhất.",
    readTime: "5 phút đọc",
    author: "BS. Nguyễn Minh Anh",
    image: "/assets/slide-vaccine.jpg",
  },
  {
    category: "Phòng bệnh",
    title: "Mèo trong nhà có cần tiêm dại không",
    excerpt: "Câu trả lời ngắn là có. Mèo không ra ngoài vẫn có thể bị dơi hoặc chuột vào nhà cắn.",
    readTime: "4 phút đọc",
    author: "BS. Vũ Khánh Linh",
    image: "/assets/pet-cat.jpg",
  },
  {
    category: "Dinh dưỡng",
    title: "Bé thừa cân bao nhiêu là đáng lo",
    excerpt: "Sờ được xương sườn mà không phải ấn mạnh là mức ổn. Không sờ thấy nghĩa là bé đã thừa ít nhất 15 phần trăm.",
    readTime: "6 phút đọc",
    author: "BS. Phạm Quốc Bảo",
    image: "/assets/pet-corgi.jpg",
  },
  {
    category: "Dinh dưỡng",
    title: "Mười loại thức ăn người mà chó mèo không được ăn",
    excerpt: "Nho và nho khô gây suy thận cấp ở chó chỉ với một lượng rất nhỏ. Danh sách còn chín thứ nữa có trong bếp nhà bạn.",
    readTime: "7 phút đọc",
    author: "BS. Lê Thuỳ Dương",
    image: "/assets/pet-vet.jpg",
  },
  {
    category: "Hành vi",
    title: "Vì sao mèo giấu bệnh, và những dấu hiệu bạn vẫn nhận ra được",
    excerpt: "Mèo ốm thường không kêu. Thay đổi đầu tiên nằm ở chỗ nó ngủ và cách nó nhảy lên cao.",
    readTime: "5 phút đọc",
    author: "BS. Vũ Khánh Linh",
    image: "/assets/pet-cat.jpg",
  },
  {
    category: "Hành vi",
    title: "Tập cho bé quen với việc đi khám",
    excerpt: "Phần lớn bé sợ phòng khám vì chỉ tới đó khi đau. Vài buổi làm quen không khám sẽ đổi được điều đó.",
    readTime: "4 phút đọc",
    author: "BS. Nguyễn Minh Anh",
    image: "/assets/pet-vet.jpg",
  },
  {
    category: "Chăm sóc tại nhà",
    title: "Cắt móng tại nhà mà không làm bé chảy máu",
    excerpt: "Phần tuỷ bên trong móng là chỗ đau. Với móng trắng bạn nhìn thấy nó, với móng đen thì có một cách khác.",
    readTime: "5 phút đọc",
    author: "BS. Trần Hải Đăng",
    image: "/assets/pet-spa.jpg",
  },
  {
    category: "Chăm sóc tại nhà",
    title: "Chăm bé sau khi triệt sản trong 10 ngày đầu",
    excerpt: "Ba ngày đầu bé sẽ ít ăn và nằm nhiều, đó là bình thường. Những dấu hiệu sau thì không.",
    readTime: "6 phút đọc",
    author: "BS. Trần Hải Đăng",
    image: "/assets/slide-exam.jpg",
  },
];

function CareCornerPage() {
  const [category, setCategory] = useState("Tất cả");
  const filtered = useMemo(
    () => articles.filter((article) => category === "Tất cả" || article.category === category),
    [category],
  );

  return (
    <div className="page-aura mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl animate-rise">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">PetCare / nội dung</p>
        <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Góc chăm sóc</h1>
        <p className="mt-4 text-muted-foreground">
          Bác sĩ của PetCare viết lại những câu được hỏi nhiều nhất trong phòng khám, để bạn đọc trước khi cần tới.
        </p>
      </div>

      <div className="mt-10 flex flex-wrap gap-2" role="tablist" aria-label="Lọc bài viết">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={category === item}
            onClick={() => setCategory(item)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition-colors",
              category === item
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((article, index) => (
          <article
            key={article.title}
            className={cn(
              "group overflow-hidden rounded-2xl glass-card lift-hover shine-hover",
              index === 0 && "md:col-span-2 lg:col-span-2",
            )}
          >
            <img src={article.image} alt="" className="h-52 w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
            <div className="p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{article.category}</p>
              <h2 className="mt-3 text-xl font-semibold">{article.title}</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{article.excerpt}</p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{article.author}</span>
                <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" />{article.readTime}</span>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-8">
        <p className="text-sm text-muted-foreground">Đọc trước để biết cách chăm bé mỗi ngày.</p>
        <Button asChild>
          <Link to="/dat-lich">Đặt lịch khám <ArrowRight className="size-4" /></Link>
        </Button>
      </div>
    </div>
  );
}