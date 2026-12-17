import crypto from 'node:crypto';
import { env } from '../../config/env';
import {
  ALLOWED_IMAGE_FORMATS,
  ALLOWED_VIDEO_FORMATS,
  type UploadSignatureInput,
} from './upload.schema';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export const uploadService = {
  createSignedUploadParams(input: UploadSignatureInput) {
    const timestamp = Math.floor(Date.now() / 1000);
    const allowedFormats =
      input.resource_type === 'image' ? [...ALLOWED_IMAGE_FORMATS] : [...ALLOWED_VIDEO_FORMATS];
    const targetFolder = `apex-heritage/${input.folder}`;

    const paramsToSign: Record<string, string | number> = {
      allowed_formats: allowedFormats.join(','),
      folder: targetFolder,
      timestamp,
    };

    const serializedParams = Object.keys(paramsToSign)
      .sort()
      .map((key) => `${key}=${paramsToSign[key]}`)
      .join('&');

    const signature = crypto
      .createHash('sha1')
      .update(`${serializedParams}${env.CLOUDINARY_API_SECRET}`)
      .digest('hex');

    return {
      signature,
      timestamp,
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      folder: targetFolder,
      resource_type: input.resource_type,
      allowed_formats: allowedFormats,
      max_file_size_bytes:
        input.resource_type === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES,
      upload_url: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${input.resource_type}/upload`,
    };
  },
};
