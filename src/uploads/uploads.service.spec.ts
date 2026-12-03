import { BadRequestException } from '@nestjs/common';
import { detectImageMagicBytes, UploadsService } from './uploads.service.js';

describe('UploadsService & magic bytes', () => {
  it('detecta PNG, JPEG y WebP por magic bytes y rechaza archivos falsos', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const webp = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'latin1');
    const html = Buffer.from('<script>alert(1)</script>');

    expect(detectImageMagicBytes(png)?.ext).toBe('png');
    expect(detectImageMagicBytes(jpg)?.ext).toBe('jpg');
    expect(detectImageMagicBytes(webp)?.ext).toBe('webp');
    expect(detectImageMagicBytes(html)).toBeNull();
  });

  it('rechaza archivos con extensión o mimetype falso', async () => {
    const service = new UploadsService();
    await expect(
      service.saveImage('11111111-1111-1111-1111-111111111111', {
        originalname: 'evil.png',
        mimetype: 'image/png',
        size: 24,
        buffer: Buffer.from('<html>not a png</html>'),
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
