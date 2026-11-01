import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import slideExam from "@/FE/assets/slide-exam.jpg";
import slideVaccine from "@/FE/assets/slide-vaccine.jpg";
import slideDental from "@/FE/assets/slide-dental.jpg";
import heroPets from "@/FE/assets/hero-pets.jpg";
import petVet from "@/FE/assets/pet-vet.jpg";
import petCorgi from "@/FE/assets/pet-corgi.jpg";
import slideGroom from "@/FE/assets/slide-groom.jpg";

// Nội dung lấy từ trang mẫu người dùng gửi, đổi tên thương hiệu thành PetCare.
const careItems = [
  {
    title: "Đồng hành cùng bạn",
    body: [
      "Thú cưng của bạn không thể cho chúng ta biết bất cứ điều gì về cuộc sống hoặc các triệu chứng của các bé. Đó là lý do tại sao dịch vụ chăm sóc thú cưng của PetCare bắt đầu bằng việc xây dựng mối quan hệ chặt chẽ giữa bác sĩ thú y và những người chủ. Chúng tôi tin rằng việc thấu hiểu giữa bác sĩ thú y và chủ là điều cần thiết để phát triển một kế hoạch điều trị thích hợp. Các bác sĩ thú y của chúng tôi là những chuyên gia về sức khỏe động vật, nhưng bạn mới là người hiểu các bé nhất.",
      "Vì vậy, ưu tiên hàng đầu của chúng tôi là lắng nghe những người chủ vật nuôi và hợp tác chặt chẽ để cùng nhau mang đến cho những người bạn đồng hành thân yêu của mình một cuộc sống hạnh phúc và khỏe mạnh hơn.",
    ],
  },
  {
    title: "Trung thực và minh bạch",
    body: [
      "Là cha mẹ của các bé, bạn hoàn toàn có quyền minh bạch về mọi thứ liên quan đến chăm sóc y tế cho thú cưng của bạn. Đó là lý do tại sao PetCare muốn bạn tham gia vào mọi quyết định liên quan đến việc điều trị cho thú cưng của bạn.",
    ],
  },
  {
    title: "Nguyên tắc tảng băng trôi",
    body: [
      "Phần lớn những gì đặc trưng cho các tiêu chuẩn chăm sóc cao của chúng tôi diễn ra ở hậu trường và do đó khách hàng của chúng tôi không nhìn thấy được. Nhưng chính sự đầu tư vốn hậu trường và sự chú ý đến từng chi tiết đã cho phép chúng tôi đạt được thành tích cao nhất trong ngành thú y.",
      "Mọi thứ chúng tôi đề xuất cho thú cưng của bạn là kết quả của quá trình nghiên cứu, cống hiến và chuyên môn tuyệt vời để đảm bảo rằng mọi phương pháp điều trị đều mang lại lợi ích tốt nhất cho thú cưng của bạn.",
    ],
  },
  {
    title: "Mục Tiêu",
    body: [
      "Thú y không chỉ là công việc kinh doanh của chúng tôi. Sức khỏe và phúc lợi động vật là sứ mệnh và niềm đam mê của PetCare. Thú cưng của bạn là ưu tiên hàng đầu của chúng tôi tại đây. Chúng tôi cam kết với đội ngũ bác sĩ thú y có trình độ chuyên môn cao, đội ngũ nhân viên hỗ trợ chuyên nghiệp sẽ giúp cho thú cưng của bạn có được một sức khoẻ tốt nhất.",
    ],
  },
  {
    title: "Kỹ thuật xuất sắc",
    body: [
      "Chúng tôi đầu tư vào việc liên tục đào tạo cho các bác sĩ thú y của mình để giúp họ theo kịp những phát triển mới nhất trong ngành thú y.",
      "Việc cập nhật liên tục giữ cho kiến thức và kỹ năng của bác sĩ thú y của chúng tôi ở đẳng cấp thế giới. Bằng cách này, bạn có thể đảm bảo rằng những ý tưởng, kỹ thuật và phương pháp điều trị mới nhất luôn được sử dụng khi chăm sóc thú cưng của bạn.",
    ],
  },
  {
    title: "Cách tiếp cận phù hợp",
    body: [
      "Tại PetCare, chúng tôi nhận ra rằng mỗi thú cưng đều có nhu cầu, thói quen và lối sống riêng. Vì vậy, mọi thứ chúng tôi làm cho thú cưng của bạn đều phù hợp với nhu cầu cá nhân của chúng.",
    ],
  },
  {
    title: "Công tác đào tạo",
    body: [
      "Một phòng khám thú y tốt không chỉ riêng bác sĩ thú y giỏi mà còn nhờ có một đội ngũ xuất sắc phía sau. Nhân viên hỗ trợ của chúng tôi được đào tạo chuyên sâu để liên tục duy trì mức độ xuất sắc.",
      "Chúng tôi tổ chức các buổi hội thảo đào tạo và kết hợp một cách chặt chẽ các quy trình và hệ thống để đảm bảo bạn và thú cưng của bạn nhận được dịch vụ tốt nhất.",
    ],
  },
];

// Ảnh minh họa cho từng mục, lấy từ ảnh có sẵn của dự án (cùng thứ tự với careItems).
const careImages = [
  {
    src: slideExam,
    width: 768,
    height: 960,
    alt: "Bác sĩ thú y dùng ống nghe khám cho chú chó Golden Retriever",
  },
  {
    src: slideVaccine,
    width: 768,
    height: 960,
    alt: "Bác sĩ thú y tiêm phòng cho chú chó trong phòng khám",
  },
  {
    src: slideDental,
    width: 768,
    height: 960,
    alt: "Bác sĩ thú y kiểm tra cho chú chó dưới đèn phòng thủ thuật",
  },
  {
    src: heroPets,
    width: 1600,
    height: 1104,
    alt: "Chú chó Golden Retriever và chú mèo mướp ngồi cạnh nhau",
  },
  {
    src: petVet,
    width: 768,
    height: 512,
    alt: "Bác sĩ thú y đeo găng tay kiểm tra miệng cho chú chó Golden Retriever con",
  },
  { src: petCorgi, width: 768, height: 512, alt: "Chú chó Corgi đang cười" },
  {
    src: slideGroom,
    width: 768,
    height: 960,
    alt: "Nhân viên chải lông cho chú mèo lông dài trong bồn tắm",
  },
];

// Token "base": 300ms cubic-bezier(.3,0,.1,1) — dùng cho đổi bước
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Vị trí từng thẻ (kiểu coverflow của trang mẫu): thẻ đã qua trượt ra trái và mờ đi,
// thẻ đang chọn ở trước, thẻ kế tiếp thu nhỏ và ló ra bên phải, các thẻ sau ẩn.
function cardStyle(offset: number): CSSProperties {
  if (offset < 0) {
    return { transform: "translateX(-14%) scale(0.94)", opacity: 0, zIndex: 0 };
  }
  const depth = Math.min(offset, 2);
  return {
    transform: `translateX(${depth * 40}px) scale(${1 - depth * 0.08})`,
    opacity: offset > 1 ? 0 : 1,
    zIndex: 10 - offset,
  };
}

export function CareTabs({ title }: { title: string }) {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dragStart = useRef<number | null>(null);
  const id = useId();
  const count = careItems.length;
  const stackRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  // Lăn chuột trên chồng thẻ để đổi ảnh: lăn xuống sang thẻ sau, lăn lên về thẻ trước.
  // Đang ở thẻ đầu/cuối thì để trang cuộn bình thường, không giữ chuột lại.
  // Gắn bằng addEventListener vì onWheel của React là passive, không chặn được cuộn trang.
  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    let accumulated = 0;
    let lockedUntil = 0;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      const step = event.deltaY > 0 ? 1 : -1;
      const next = activeRef.current + step;
      if (next < 0 || next >= count) return;
      event.preventDefault();
      const now = performance.now();
      if (now < lockedUntil) return;
      // Cộng dồn để bàn di chuột (delta nhỏ, liên tục) không nhảy nhiều thẻ một lúc
      accumulated += event.deltaY;
      if (Math.abs(accumulated) < 40) return;
      accumulated = 0;
      lockedUntil = now + 450;
      setActive(next);
    };
    stack.addEventListener("wheel", onWheel, { passive: false });
    return () => stack.removeEventListener("wheel", onWheel);
  }, [count]);

  const go = (index: number, focusTab = false) => {
    const next = (index + count) % count;
    setActive(next);
    if (focusTab) tabRefs.current[next]?.focus();
  };

  // Điều hướng bàn phím trong danh sách tab
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowRight: active + 1,
      ArrowUp: active - 1,
      ArrowLeft: active - 1,
      Home: 0,
      End: count - 1,
    };
    const target = keys[event.key];
    if (target === undefined) return;
    event.preventDefault();
    go(target, true);
  };

  // Vuốt trái/phải trên chồng thẻ để đổi mục
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragStart.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return;
    const dx = event.clientX - dragStart.current;
    dragStart.current = null;
    if (Math.abs(dx) > 48) go(active + (dx < 0 ? 1 : -1));
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-12">
      <div>
        <h2
          data-reveal
          className="text-balance font-display text-3xl font-bold tracking-[-0.02em] sm:text-5xl"
        >
          {title}
        </h2>
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label={title}
          data-reveal
          style={{ "--reveal-delay": "80ms" } as CSSProperties}
          className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:items-start lg:gap-1 lg:overflow-visible lg:px-0 lg:pb-0"
        >
          {careItems.map((item, index) => {
            const selected = index === active;
            return (
              <button
                key={item.title}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${index}`}
                aria-selected={selected}
                aria-controls={`${id}-panel-${index}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => go(index)}
                onKeyDown={onTabKey}
                className={`relative flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-left transition-[color,background-color,font-size] lg:rounded-none lg:py-2.5 lg:pl-5 ${base} ${focusRing} ${
                  selected
                    ? "bg-primary/12 text-[15px] font-bold text-primary lg:bg-transparent lg:font-display lg:text-[28px] lg:leading-tight lg:tracking-[-0.02em]"
                    : "text-[15px] text-foreground/80 hover:text-foreground lg:text-lg"
                }`}
              >
                {/* Vạch đánh dấu mục đang chọn */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-2 left-0 hidden w-1 rounded-full bg-primary transition-transform lg:block ${base} ${selected ? "scale-y-100" : "scale-y-0"}`}
                />
                {item.title}
              </button>
            );
          })}
        </div>
      </div>

      <div data-reveal style={{ "--reveal-delay": "160ms" } as CSSProperties}>
        {/* Chồng thẻ ảnh: mọi thẻ cùng nằm trong một ô lưới; chừa lề phải cho thẻ kế tiếp ló ra */}
        <div
          ref={stackRef}
          className="grid touch-pan-y select-none pr-10"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (dragStart.current = null)}
        >
          {careItems.map((item, index) => {
            const offset = index - active;
            const image = careImages[index]!;
            return (
              <article
                key={item.title}
                role="tabpanel"
                id={`${id}-panel-${index}`}
                aria-labelledby={`${id}-tab-${index}`}
                aria-hidden={offset !== 0}
                inert={offset !== 0}
                style={cardStyle(offset)}
                className={`relative col-start-1 row-start-1 flex min-h-[460px] origin-right flex-col justify-end overflow-hidden rounded-[28px] bg-surface-2 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.45)] transition-[transform,opacity] sm:min-h-[520px] ${base}`}
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  loading="lazy"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover brightness-[1.35] saturate-[1.1]"
                />
                {/* Ảnh gốc tông tối nên tăng sáng; lớp tối chỉ đậm ở đáy để chữ trắng vẫn đọc rõ */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent"
                />
                <div className="relative p-6 [text-shadow:0_1px_10px_rgb(0_0_0/0.65)] sm:p-10">
                  <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
                    {item.title}
                  </h3>
                  <div className="mt-3 max-w-[60ch] space-y-3 text-[15px] leading-[1.65] text-white/90">
                    {item.body.map((paragraph) => (
                      <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Chấm phân trang; vùng bấm 44px dù chấm nhỏ */}
        <div className="mt-4 flex justify-center pr-10">
          {careItems.map((item, index) => (
            <button
              key={item.title}
              type="button"
              aria-label={`Xem mục ${item.title}`}
              aria-current={index === active}
              onClick={() => go(index)}
              className={`group flex size-11 items-center justify-center rounded-full ${focusRing}`}
            >
              <span
                className={`block h-2 rounded-full transition-[width,background-color] ${base} ${
                  index === active
                    ? "w-6 bg-primary"
                    : "w-2 bg-foreground/25 group-hover:bg-foreground/45"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
