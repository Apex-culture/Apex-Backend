import { PostStatus, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { isActive: true, deletedAt: null },
    select: { id: true, fullName: true },
    take: 6,
  });
  if (users.length === 0) {
    console.log('No active users found.');
    return;
  }

  const posts = await prisma.post.findMany({
    where: { status: PostStatus.PUBLISHED, deletedAt: null },
    select: { id: true, title: true },
  });

  const sampleComments = [
    'Trải nghiệm rất chân thực! Mình cũng từng ghé làng nghề này vào dịp cuối tuần, không gian rất bình yên.',
    'Cảm ơn bạn đã chia sẻ thông tin hữu ích. Cho mình hỏi đường vào xưởng có dễ đi xe máy không ạ?',
    'Sản phẩm thủ công ở đây làm tỉ mỉ thật sự, rất đáng để bảo tồn và giới thiệu cho bạn bè.',
    'Mình vừa thêm địa điểm này vào lịch trình AI sắp tới, háo hức được tự tay trải nghiệm cùng nghệ nhân!',
  ];
  const sampleReplies = [
    'Đường rất dễ đi bạn nhé, gửi xe ngay đầu ngõ rồi đi bộ vào tham quan thoải mái luôn.',
    'Đúng rồi ạ, cô chú nghệ nhân ở đây hiền lắm, còn hướng dẫn tận tình từng công đoạn nữa!',
  ];

  let added = 0;
  for (let pIdx = 0; pIdx < posts.length; pIdx++) {
    const post = posts[pIdx];
    const existingCount = await prisma.comment.count({
      where: { postId: post.id, deletedAt: null },
    });
    if (existingCount >= 2) continue;

    const u1 = users[pIdx % users.length];
    const u2 = users[(pIdx + 1) % users.length];
    const u3 = users[(pIdx + 2) % users.length];

    const c1 = await prisma.comment.create({
      data: {
        postId: post.id,
        authorId: u1.id,
        content: sampleComments[pIdx % sampleComments.length],
        likesCount: 2,
      },
    });
    await prisma.commentLike.createMany({
      data: [
        { commentId: c1.id, userId: u2.id },
        { commentId: c1.id, userId: u3.id },
      ],
      skipDuplicates: true,
    });

    await prisma.comment.create({
      data: {
        postId: post.id,
        authorId: u2.id,
        parentId: c1.id,
        content: sampleReplies[pIdx % sampleReplies.length],
        likesCount: 1,
      },
    });

    await prisma.comment.create({
      data: {
        postId: post.id,
        authorId: u3.id,
        content: sampleComments[(pIdx + 1) % sampleComments.length],
        likesCount: 1,
      },
    });

    const totalComments = await prisma.comment.count({
      where: { postId: post.id, deletedAt: null },
    });
    await prisma.post.update({
      where: { id: post.id },
      data: { commentsCount: totalComments },
    });
    added += 3;
  }

  console.log(`Seeded ${added} comments/replies across ${posts.length} published posts.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
