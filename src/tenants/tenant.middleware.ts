import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Response } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import type { TenantRequest } from './tenant.types.js';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(private readonly prisma: PrismaService) {}

  async use(req: TenantRequest, _res: Response, next: NextFunction) {
    try {
      // hostname = Host de la petición sin el puerto (demo1.localhost:3000 -> demo1.localhost)
      const host = req.hostname.toLowerCase();

      const found = await this.prisma.storeDomain.findUnique({
        where: { host },
        include: { store: true },
      });

      if (found) {
        const { store, ...domain } = found;
        req.tenant = { store, domain };
      }
      // Si no existe, no se rechaza aquí: eso lo decide el TenantGuard.
      next();
    } catch (error) {
      next(error);
    }
  }
}