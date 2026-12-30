import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryService } from './cloudinary.service';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload: jest.fn(),
      destroy: jest.fn(),
    },
  },
}));

describe('CloudinaryService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('falls back to local /uploads URL when Cloudinary keys are missing', async () => {
    const configService = {
      get: jest.fn(() => ''),
    } as unknown as ConfigService;

    const service = new CloudinaryService(configService);
    expect(service.isConfigured()).toBe(false);

    const result = await service.uploadFile({
      filePath: 'C:/tmp/fake.jpg',
      filename: 'abc-123.jpg',
      mimeType: 'image/jpeg',
      size: 2048,
      baseUrl: 'http://localhost:4000',
      folder: 'artisan-proofs',
      mediaType: 'IMAGE',
    });

    expect(result).toEqual({
      url: 'http://localhost:4000/uploads/abc-123.jpg',
      relativeUrl: '/uploads/abc-123.jpg',
      publicId: null,
      provider: 'local',
      mediaType: 'IMAGE',
      mimeType: 'image/jpeg',
      size: 2048,
      originalName: undefined,
    });
    expect(cloudinary.uploader.upload).not.toHaveBeenCalled();
  });

  it('uploads to Cloudinary and returns secure_url when credentials are configured', async () => {
    const values: Record<string, string> = {
      'cloudinary.cloudName': 'demo-cloud',
      'cloudinary.apiKey': '123456',
      'cloudinary.apiSecret': 'secret-xyz',
      'cloudinary.folder': 'apex-culture',
    };
    const configService = {
      get: jest.fn((key: string) => values[key] ?? ''),
    } as unknown as ConfigService;

    (cloudinary.uploader.upload as jest.Mock).mockResolvedValue({
      secure_url:
        'https://res.cloudinary.com/demo-cloud/image/upload/v1/apex-culture/artisan-proofs/proof.jpg',
      public_id: 'apex-culture/artisan-proofs/proof',
      bytes: 4096,
    });

    const service = new CloudinaryService(configService);
    expect(service.isConfigured()).toBe(true);

    const result = await service.uploadFile({
      filePath: 'C:/tmp/nonexistent-proof.jpg',
      filename: 'proof.jpg',
      mimeType: 'image/jpeg',
      size: 4000,
      originalName: 'xuong-gom.jpg',
      baseUrl: 'http://localhost:4000',
      folder: 'artisan-proofs',
      mediaType: 'IMAGE',
    });

    expect(cloudinary.uploader.upload).toHaveBeenCalledWith(
      'C:/tmp/nonexistent-proof.jpg',
      {
        folder: 'apex-culture/artisan-proofs',
        resource_type: 'image',
        use_filename: false,
        unique_filename: true,
      },
    );
    expect(result.provider).toBe('cloudinary');
    expect(result.publicId).toBe('apex-culture/artisan-proofs/proof');
    expect(result.url).toContain('https://res.cloudinary.com/demo-cloud/');
    expect(result.size).toBe(4096);
  });
});
