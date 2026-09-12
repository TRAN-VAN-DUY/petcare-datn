import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

const inputSchema = z.object({
  messages: z.array(messageSchema).min(1).max(20),
});

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) {
      return { reply: "Trợ lý ảo hiện chưa sẵn sàng. Vui lòng thử lại sau." };
    }

    // RAG-lite: nạp dữ liệu dịch vụ + bác sĩ thực tế của hệ thống làm ngữ cảnh.
    const supabase = createClient(
      process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"]!,
      process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const [{ data: services }, { data: doctors }] = await Promise.all([
      supabase.from("services").select("name,category,description,price,duration_minutes"),
      supabase.from("doctors").select("full_name,years_experience,achievements,bio"),
    ]);

    const context = [
      "DANH SÁCH DỊCH VỤ:",
      ...(services ?? []).map(
        (s) =>
          `- ${s.name} (${s.category}) — ${s.price.toLocaleString("vi-VN")}đ, ${s.duration_minutes} phút. ${s.description}`,
      ),
      "",
      "ĐỘI NGŨ BÁC SĨ:",
      ...(doctors ?? []).map(
        (d) => `- ${d.full_name}, ${d.years_experience} năm kinh nghiệm. ${d.achievements}`,
      ),
      "",
      "THÔNG TIN PHÒNG KHÁM: 120 Nguyễn Trãi, Thanh Xuân, Hà Nội. Mở cửa 08:00-20:00 mỗi ngày. Hotline 1900 6868. Thanh toán bằng quét mã QR tại quầy hoặc online.",
    ].join("\n");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3.8-flash",
        messages: [
          {
            role: "system",
            content: `Bạn là trợ lý ảo của PetCare Clinic. Trả lời ngắn gọn, thân thiện, bằng tiếng Việt.
Chỉ dựa vào dữ liệu hệ thống dưới đây khi nói về giá, dịch vụ, bác sĩ hoặc giờ mở cửa. Nếu không có thông tin, hãy nói bạn chưa có dữ liệu và mời khách gọi hotline.
Khi khách muốn đặt lịch, hướng dẫn họ vào trang "Đặt lịch".

${context}`,
          },
          ...data.messages,
        ],
      }),
    });

    if (response.status === 429) {
      return { reply: "Trợ lý đang quá tải, bạn vui lòng thử lại sau ít phút nhé." };
    }
    if (!response.ok) {
      return { reply: "Xin lỗi, trợ lý gặp sự cố. Bạn có thể gọi hotline 1900 6868." };
    }

    const json = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return {
      reply: json.choices?.[0]?.message?.content ?? "Xin lỗi, mình chưa hiểu câu hỏi của bạn.",
    };
  });
