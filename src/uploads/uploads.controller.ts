import {
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import type { Store } from '../generated/prisma/client.js';
import { CurrentStore } from '../tenants/current-store.decorator.js';
import { TenantGuard } from '../tenants/tenant.guard.js';
import { type UploadedImageInput, UploadsService } from './uploads.service.js';

@Controller()
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('admin/uploads/imagen')
  @UseGuards(TenantGuard, ClerkAuthGuard, RolesGuard)
  @Roles('OWNER', 'STAFF')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  uploadImage(
    @CurrentStore() store: Store,
    @UploadedFile() file?: UploadedImageInput,
  ) {
    return this.uploadsService.saveImage(store.id, file);
  }

  @Get('uploads/:storeId/:filename')
  async getImage(
    @Param('storeId') storeId: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const { data, contentType } = await this.uploadsService.readImage(
      storeId,
      filename,
    );
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(data);
  }
}
