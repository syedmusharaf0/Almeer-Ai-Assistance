import type { ChatMessage } from "@/lib/types";

const now = new Date().toISOString();

export const mockMessages: ChatMessage[] = [
  {
    id: "welcome-user",
    role: "user",
    content: "What is Almeer Saudi?",
    createdAt: now,
    status: "complete",
  },
  {
    id: "welcome-assistant",
    role: "assistant",
    content:
      "AlMeer Saudi Technical Services Co. is a Saudi-registered member of the AlMeer Group, based in Al-Khobar and operating across the Kingdom [1]. It delivers engineering, procurement, construction, turnkey project, maintenance and specialized technical services to Oil & Gas, refinery, petrochemical, power, water, energy and other process industries [1].\n\nAsk me anything about Almeer's services, industries or projects — I answer only from the knowledge base and cite my sources.",
    createdAt: now,
    status: "complete",
    sources: [
      {
        id: "welcome-source-1",
        title: "AlMeer_Saudi_RAG_Knowledge_Base.pdf",
        fileType: "pdf",
        section: "Company identity and overview",
        page: 2,
        snippet:
          "AlMeer Saudi Technical Services Co. describes itself as a Saudi-registered company and a member/subsidiary of the AlMeer Group… based in Al-Khobar, Saudi Arabia, operating across the Kingdom.",
        updatedAt: now,
      },
    ],
  },
];

export const mockMessagesArabic: ChatMessage[] = [
  {
    id: "welcome-user-ar",
    role: "user",
    content: "ما هي المير السعودية؟",
    createdAt: now,
    status: "complete",
  },
  {
    id: "welcome-assistant-ar",
    role: "assistant",
    content:
      "المير السعودية للخدمات التقنية هي شركة مسجلة في السعودية وعضو في مجموعة المير، مقرها الخبر وتعمل في جميع أنحاء المملكة [1]. تقدم خدمات الهندسة والمشتريات والإنشاءات والمشاريع الجاهزة والصيانة والخدمات التقنية المتخصصة لقطاعات النفط والغاز والمصافي والبتروكيماويات والطاقة والمياه وغيرها من الصناعات [1].\n\nاسألني عن خدمات المير أو قطاعاتها أو مشاريعها — أجيب فقط من قاعدة المعرفة مع ذكر المصادر.",
    createdAt: now,
    status: "complete",
    sources: [
      {
        id: "welcome-source-ar-1",
        title: "AlMeer_Saudi_RAG_Knowledge_Base.pdf",
        fileType: "pdf",
        section: "Company identity and overview",
        page: 2,
        snippet:
          "AlMeer Saudi Technical Services Co. describes itself as a Saudi-registered company and a member/subsidiary of the AlMeer Group… based in Al-Khobar, Saudi Arabia.",
        updatedAt: now,
      },
    ],
  },
];
