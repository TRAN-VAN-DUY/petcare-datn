import { createFileRoute, Link } from "@tanstack/react-router";
import { Phone, MessageCircle } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/FE/components/ui/accordion";

export const Route = createFileRoute("/hoi-dap")({
  head: () => ({
    meta: [
      { title: "Hỏi đáp — PetCare Clinic" },
      { name: "description", content: "Giải đáp câu hỏi về đặt lịch, giá, thanh toán và chăm sóc thú cưng." },
    ],
  }),
  component: FaqPage,
});

const groups = [
  {
    title: "Đặt lịch và hủy lịch",
    questions: [
      ["Đặt lịch mất bao lâu?", "Khoảng một phút nếu bé đã có hồ sơ. Lần đầu bạn cần thêm hai phút để thêm thông tin bé."],
      ["Đặt cho hai bé cùng lúc được không?", "Mỗi lịch hẹn dành cho một bé. Bạn đặt xong bé thứ nhất rồi quay lại đặt tiếp, hai lịch có thể cùng ngày cùng giờ nếu còn bác sĩ trống."],
      ["Đổi giờ hẹn thế nào?", "Hủy lịch cũ trong mục Lịch hẹn của tôi rồi đặt lịch mới. Hiện tại PetCare chưa hỗ trợ đổi giờ trực tiếp."],
      ["Đến muộn thì sao?", "Muộn dưới 15 phút chúng tôi vẫn nhận. Muộn hơn, bạn có thể phải chờ vì bác sĩ đã vào ca tiếp theo."],
    ],
  },
  {
    title: "Giá và thanh toán",
    questions: [
      ["Giá trên web có phải giá cuối không?", "Là giá công khám và dịch vụ. Thuốc và vật tư tính riêng theo thực tế, chúng tôi báo trước khi dùng."],
      ["Trả tiền bằng cách nào?", "Quét mã QR khi đặt lịch, hoặc trả tại quầy sau khi làm xong dịch vụ."],
      ["Có xuất hóa đơn không?", "Có. Báo với y tá khi thanh toán."],
    ],
  },
  {
    title: "Khám và điều trị",
    questions: [
      ["Cần mang gì khi đi khám?", "Sổ tiêm nếu có, và dây dắt hoặc lồng. Mèo bắt buộc để trong lồng."],
      ["Bé có phải nhịn ăn không?", "Nhịn 8 tiếng nếu làm xét nghiệm máu, siêu âm ổ bụng hoặc gây mê. Khám thường thì không cần."],
      ["Bao lâu có kết quả xét nghiệm?", "Xét nghiệm máu khoảng 45 phút, siêu âm và X-quang được đọc ngay tại chỗ."],
      ["Tôi vào phòng khám cùng bé được không?", "Được với khám thường. Phòng mổ và phòng X-quang thì không, vì lý do an toàn."],
    ],
  },
  {
    title: "Tài khoản và hồ sơ",
    questions: [
      ["Tôi có phải đăng nhập mới xem được giá không?", "Không. Bảng giá, chi tiết dịch vụ và thông tin bác sĩ mở cho tất cả. Chỉ lưu yêu thích và đặt lịch mới cần đăng nhập."],
      ["Đăng nhập Google có dùng được không?", "Có. Bạn có thể tiếp tục với Google hoặc dùng email và mật khẩu."],
      ["Ai xem được hồ sơ của bé?", "Hồ sơ chỉ gắn với tài khoản của bạn và được dùng bởi đội ngũ PetCare khi chăm sóc bé."],
      ["Tôi quên mật khẩu thì sao?", "Dùng đăng nhập Google hoặc liên hệ PetCare để được hỗ trợ khôi phục tài khoản."],
    ],
  },
];

function FaqPage() {
  return (
    <div className="page-aura mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl animate-rise">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">PetCare / giải đáp</p>
        <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Hỏi đáp</h1>
        <p className="mt-4 text-muted-foreground">Gom những câu hỏi thường gặp theo đúng việc bạn đang cần làm.</p>
      </div>

      <div className="mt-12 space-y-8">
        {groups.map((group) => (
          <section key={group.title} className="rounded-2xl p-6 glass-card">
            <h2 className="text-xl font-semibold">{group.title}</h2>
            <Accordion type="multiple" className="mt-3">
              {group.questions.map(([question, answer], index) => (
                <AccordionItem key={question} value={`${group.title}-${index}`}>
                  <AccordionTrigger>{question}</AccordionTrigger>
                  <AccordionContent>{answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        ))}
      </div>

      <section className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-8">
        <div>
          <h2 className="text-xl font-semibold">Không tìm thấy câu trả lời?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Chúng tôi sẵn sàng tư vấn cho bé cưng của bạn.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => window.dispatchEvent(new CustomEvent("petcare:open-chat"))}>
            <MessageCircle className="size-4" /> Hỏi trợ lý ảo
          </Button>
          <Button asChild>
            <a href="tel:19006868"><Phone className="size-4" /> Gọi 1900 6868</a>
          </Button>
        </div>
      </section>
    </div>
  );
}