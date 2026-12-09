import type { ChatMessage } from "@/lib/types";

const now = new Date().toISOString();

export const mockMessages: ChatMessage[] = [
  {
    id: "welcome-user",
    role: "user",
    content: "What is Nebras?",
    createdAt: now,
    status: "complete",
  },
  {
    id: "welcome-assistant",
    role: "assistant",
    content:
      "Nebras Company Ltd (شركة نبراس المحدودة) is a Saudi national expertise house based in Riyadh, on King Fahd Road. Its founders have more than 20 years of experience in contracting, operation, maintenance and cleaning in the Saudi market, serving clients in the public and private sectors [1].\n\nIts services include operation and maintenance, cleaning, manpower supply, contracting, smart homes, decor and paints. Ask me anything about Nebras's services — I answer from the knowledge base and cite my sources.",
    createdAt: now,
    status: "complete",
    sources: [
      {
        id: "welcome-source-1",
        title: "Nebras_Master_RAG_Corpus.pdf",
        fileType: "pdf",
        section: "Company identity and overview",
        page: 2,
        snippet:
          "Nebras Limited describes itself as a Saudi national expertise house established to contribute to the Kingdom's urban and civil development, with founders holding more than 20 years of experience in contracting, operations, maintenance and cleaning.",
        updatedAt: now,
      },
    ],
  },
];

export const mockMessagesArabic: ChatMessage[] = [
  {
    id: "welcome-user-ar",
    role: "user",
    content: "ما هي شركة نبراس المحدودة؟",
    createdAt: now,
    status: "complete",
  },
  {
    id: "welcome-assistant-ar",
    role: "assistant",
    content:
      "شركة نبراس المحدودة هي بيت خبرة وطني سعودي مقرها الرياض، طريق الملك فهد. يمتلك المؤسسون خبرة تزيد عن 20 عاماً في المقاولات والتشغيل والصيانة والنظافة في السوق السعودي، ويخدمون عملاء في القطاعين العام والخاص [1].\n\nتشمل خدماتها التشغيل والصيانة، والنظافة، وتأجير العمالة، والمقاولات، والمنازل الذكية، والديكور، والدهانات. اسألني عن خدمات نبراس — أجيب من قاعدة المعرفة مع ذكر المصادر.",
    createdAt: now,
    status: "complete",
    sources: [
      {
        id: "welcome-source-ar-1",
        title: "Nebras_Master_RAG_Corpus.pdf",
        fileType: "pdf",
        section: "Company identity and overview",
        page: 2,
        snippet:
          "Nebras Limited describes itself as a Saudi national expertise house established to contribute to the Kingdom's urban and civil development.",
        updatedAt: now,
      },
    ],
  },
];
