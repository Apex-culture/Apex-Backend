import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class CommentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByPostId(postId: string) {
    return this.prisma.comment.findMany({
      where: { postId, deletedAt: null, isHidden: false },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });
  }
}
