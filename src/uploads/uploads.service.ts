import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILENAME_RE = /^[0-9a-f-]+\.(jpg|png|webp)$/;

export interface UploadedImageInput {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

type DetectedImageType = { ext: 'jpg' | 'png' | 'webp'; contentType: string };

export function detectImageMagicBytes(
  buffer: Buffer,
): DetectedImageType | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', contentType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', contentType: 'image/png' };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', contentType: 'image/webp' };
  }

  return null;
}

@Injectable()
export class UploadsService {
  private readonly baseDir = path.resolve(process.cwd(), 'uploads');

  async saveImage(storeId: string, file?: UploadedImageInput) {
    if (!file || !file.buffer) {
      throw new BadRequestException('Debes adjuntar una imagen en el campo file');
    }

    if (file.size > MAX_FILE_SIZE_BYTES || file.buffer.length > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('La imagen no puede superar 2 MB');
    }

    const detected = detectImageMagicBytes(file.buffer);
    if (!detected) {
      throw new BadRequestException(
        'Formato de imagen no válido. Solo se permiten JPG, PNG o WebP',
      );
    }

    const storeDir = path.join(this.baseDir, storeId);
    await mkdir(storeDir, { recursive: true });

    const filename = `${randomUUID()}.${detected.ext}`;
    const targetPath = path.join(storeDir, filename);
    await writeFile(targetPath, file.buffer);

    return {
      url: `/uploads/${storeId}/${filename}`,
      contentType: detected.contentType,
      size: file.buffer.length,
    };
  }

  async readImage(storeId: string, filename: string) {
    if (!UUID_RE.test(storeId) || !FILENAME_RE.test(filename)) {
      throw new NotFoundException('Imagen no encontrada');
    }

    const targetPath = path.join(this.baseDir, storeId, filename);
    try {
      const data = await readFile(targetPath);
      const ext = path.extname(filename).slice(1);
      const contentType =
        ext === 'png'
          ? 'image/png'
          : ext === 'webp'
            ? 'image/webp'
            : 'image/jpeg';
      return { data, contentType };
    } catch {
      throw new NotFoundException('Imagen no encontrada');
    }
  }
}
