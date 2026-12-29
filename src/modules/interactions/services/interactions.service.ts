import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SHARE_CAPTION_MAX_LENGTH } from '../dto/share-post.dto';
import { BookmarkTargetType } from '../dto/toggle-bookmark.dto';
import { InteractionsRepository } from '../repositories/interactions.repository';

@Injectable()
export class InteractionsService {
  constructor(
    private readonly interactionsRepository: InteractionsRepository,
  ) {}

  getUserSavedVillages(userId: string) {
    return this.interactionsRepository.getUserSavedVillages(userId);
  }

  async togglePostLike(userId: string, postId: string) {
    const result = await this.interactionsRepository.togglePostLike(
      userId,
      postId,
    );
    if (!result) {
      throw new NotFoundException('Bài viết không còn khả dụng.');
    }
    return {
      post_id: result.postId,
      is_liked: result.isLiked,
      likes_count: result.likesCount,
    };
  }

  async toggleBookmark(
    userId: string,
    targetType: BookmarkTargetType,
    targetId: string,
  ) {
    const result = await this.interactionsRepository.toggleBookmark(
      userId,
      targetType,
      targetId,
    );
    if (result === null) {
      throw new NotFoundException('Nội dung không còn khả dụng để lưu.');
    }
    return {
      target_type: targetType,
      target_id: targetId,
      is_bookmarked: result,
    };
  }

  getBookmarks(
    userId: string,
    type: BookmarkTargetType | undefined,
    page: number,
    limit: number,
  ) {
    return this.interactionsRepository.getBookmarks(userId, type, page, limit);
  }

  async toggleSavedVillage(userId: string, villageId: string) {
    const result = await this.interactionsRepository.toggleSavedVillage(
      userId,
      villageId,
    );

    if (!result) {
      throw new NotFoundException('Không tìm thấy làng nghề');
    }

    return result;
  }

  async sharePostToProfile(
    userId: string,
    postId: string,
    rawCaption?: string,
  ) {
    const caption = rawCaption?.trim() || null;
    if (caption && caption.length > SHARE_CAPTION_MAX_LENGTH) {
      throw new BadRequestException(
        `Lời chia sẻ tối đa ${SHARE_CAPTION_MAX_LENGTH} ký tự.`,
      );
    }

    const result = await this.interactionsRepository.sharePostToProfile(
      userId,
      postId,
      caption,
    );
    if (!result) {
      throw new NotFoundException('Bài viết không còn khả dụng để chia sẻ.');
    }

    return {
      share: result.share,
      post_id: result.postId,
      shares_count: result.sharesCount,
      sharesCount: result.sharesCount,
    };
  }

  async deletePostShare(userId: string, shareId: string) {
    const result = await this.interactionsRepository.deletePostShare(
      userId,
      shareId,
    );
    if (!result) {
      throw new NotFoundException('Không tìm thấy bài chia sẻ của bạn.');
    }

    return {
      deletedShareId: result.deletedShareId,
      post_id: result.postId,
      shares_count: result.sharesCount,
      sharesCount: result.sharesCount,
    };
  }
}
