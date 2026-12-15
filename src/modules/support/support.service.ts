import { prisma } from '../../lib/prisma';

const STATIC_FAQS = [
  {
    id: 'faq-non-commercial',
    question: 'Apex có bán sản phẩm thủ công không?',
    answer:
      'Không. Apex là thư viện số di sản văn hóa 100% phi thương mại, tôn vinh nghệ nhân với vai trò người nắm giữ và truyền tải di sản.',
  },
  {
    id: 'faq-badge',
    question: 'Làm sao để mở khóa Huy hiệu Di sản?',
    answer:
      'Hoàn thành bài trắc nghiệm (Quiz) tại trang chi tiết từng làng nghề với điểm từ 80% trở lên.',
  },
  {
    id: 'faq-contribute',
    question: 'Tôi có thể đóng góp ảnh/video về làng nghề quê mình không?',
    answer:
      'Có. Bạn gửi tư liệu kèm nguồn ghi công rõ ràng và xác nhận đồng thuận của nghệ nhân (consent_verified) để biên tập viên thẩm định.',
  },
];

export const supportService = {
  getFaqs() {
    return STATIC_FAQS;
  },

  async submitFeedback(
    payload: { message: string; category: string },
    userId?: string
  ) {
    return prisma.supportFeedback.create({
      data: {
        message: payload.message,
        category: payload.category,
        user_id: userId ?? null,
      },
    });
  },

  async listAllFeedbackAdmin() {
    return prisma.supportFeedback.findMany({
      orderBy: { created_at: 'desc' },
    });
  },
};
