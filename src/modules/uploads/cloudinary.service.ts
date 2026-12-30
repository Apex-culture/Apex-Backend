import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { unlinkSync } from 'fs';

export type UploadFolder =
  | 'posts'
  | 'avatars'
  | 'artisan-proofs'
  | 'villages'
  | 'general';

export interface StoredMediaResult {
  url: string;
  relativeUrl: string;
  publicId: string | null;
  provider: 'cloudinary' | 'local';
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  mimeType: string;
  size: number;
  originalName?: string;
}

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private readonly baseFolder: string;
  private readonly configured: boolean;

  constructor(private readonly configService: ConfigService) {
    const cloudName =
      this.configService.get<string>('cloudinary.cloudName') ?? '';
    const apiKey = this.configService.get<string>('cloudinary.apiKey') ?? '';
    const apiSecret =
      this.configService.get<string>('cloudinary.apiSecret') ?? '';
    this.baseFolder =
      this.configService.get<string>('cloudinary.folder') ?? 'apex-culture';

    this.configured = Boolean(cloudName && apiKey && apiSecret);

    if (this.configured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      this.logger.log(
        `Cloudinary enabled (cloud_name=${cloudName}, folder=${this.baseFolder})`,
      );
    } else {
      this.logger.warn(
        'Cloudinary credentials not configured; falling back to local ./uploads storage.',
      );
    }
  }

  isConfigured(): boolean {
    return this.configured;
  }

  private safeUnlink(filePath?: string) {
    if (!filePath) return;
    try {
      unlinkSync(filePath);
    } catch {
      // Ignore cleanup errors if temp file was already removed.
    }
  }

  async uploadFile(input: {
    filePath: string;
    filename: string;
    mimeType: string;
    size: number;
    originalName?: string;
    baseUrl: string;
    folder?: UploadFolder;
    mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  }): Promise<StoredMediaResult> {
    if (!this.configured) {
      const relativeUrl = `/uploads/${input.filename}`;
      return {
        url: `${input.baseUrl}${relativeUrl}`,
        relativeUrl,
        publicId: null,
        provider: 'local',
        mediaType: input.mediaType,
        mimeType: input.mimeType,
        size: input.size,
        originalName: input.originalName,
      };
    }

    const targetFolder = `${this.baseFolder}/${input.folder ?? 'general'}`;
    const resourceType =
      input.mediaType === 'VIDEO'
        ? 'video'
        : input.mediaType === 'DOCUMENT'
          ? 'raw'
          : 'image';

    try {
      const result: UploadApiResponse = await cloudinary.uploader.upload(
        input.filePath,
        {
          folder: targetFolder,
          resource_type: resourceType,
          use_filename: false,
          unique_filename: true,
        },
      );

      this.safeUnlink(input.filePath);

      return {
        url: result.secure_url,
        relativeUrl: result.secure_url,
        publicId: result.public_id,
        provider: 'cloudinary',
        mediaType: input.mediaType,
        mimeType: input.mimeType,
        size: result.bytes ?? input.size,
        originalName: input.originalName,
      };
    } catch (error) {
      this.safeUnlink(input.filePath);
      throw error;
    }
  }

  async deleteAsset(
    publicId: string,
    resourceType: 'image' | 'video' | 'raw' = 'image',
  ): Promise<void> {
    if (!this.configured || !publicId) return;
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
  }
}
