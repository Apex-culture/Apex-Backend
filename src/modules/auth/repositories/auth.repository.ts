import { Injectable } from '@nestjs/common';
import { ArtisanProfile, Prisma, RefreshToken, User } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

export type UserWithArtisanProfile = User & {
  artisanProfile?: ArtisanProfile | null;
};

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findUserByEmail(email: string): Promise<UserWithArtisanProfile | null> {
    return this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: { artisanProfile: true },
    });
  }

  findUserById(id: string): Promise<UserWithArtisanProfile | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: { artisanProfile: true },
    });
  }

  createUser(data: Prisma.UserCreateInput): Promise<UserWithArtisanProfile> {
    return this.prisma.user.create({
      data,
      include: { artisanProfile: true },
    });
  }

  async findVillageByIdOrSlug(
    id?: string,
    slug?: string,
  ): Promise<{ id: string; craftTypeId: string } | null> {
    if (id) {
      return this.prisma.craftVillage.findFirst({
        where: { id, deletedAt: null },
        select: { id: true, craftTypeId: true },
      });
    }
    if (slug) {
      return this.prisma.craftVillage.findFirst({
        where: { slug, deletedAt: null },
        select: { id: true, craftTypeId: true },
      });
    }
    return null;
  }

  createRefreshToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<RefreshToken> {
    return this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  }

  findRefreshTokenByHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
  }

  revokeRefreshToken(id: string): Promise<RefreshToken> {
    return this.prisma.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  revokeAllUserRefreshTokens(userId: string): Promise<Prisma.BatchPayload> {
    return this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
