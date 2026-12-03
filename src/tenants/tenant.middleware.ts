import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Response } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import { TenantContextService } from './tenant-context.service.js';
import type { Tenant, TenantRequest } from './tenant.types.js';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
    private readonly config: ConfigService,
  ) {}

  async use(req: TenantRequest, _res: Response, next: NextFunction) {
    try {
      const host = this.resolveHost(req);
      if (!host) {
        next();
        return;
      }

      const found = await this.prisma.storeDomain.findUnique({
        where: { host },
        include: { store: true },
      });

      if (found) {
        const { store, ...domain } = found;
        const tenant: Tenant = { store, domain };
        req.tenant = tenant;
        this.tenantContext.run(tenant, () => next());
        return;
      }

      // Si no existe, no se rechaza aquí: eso lo decide el TenantGuard.
      next();
    } catch (error) {
      next(error);
    }
  }

  private resolveHost(req: TenantRequest): string {
    const proxySecret = this.config.get<string>('INTERNAL_PROXY_SECRET');
    const forwardedHost = req.header('x-forwarded-host');

    if (
      proxySecret &&
      forwardedHost &&
      req.header('x-internal-proxy-secret') === proxySecret
    ) {
      const firstHost = forwardedHost.split(',')[0]?.trim() ?? '';
      return firstHost.replace(/:\d+$/, '').toLowerCase();
    }

    // hostname = Host de la petición sin el puerto (demo1.localhost:3000 -> demo1.localhost)
    return req.hostname.toLowerCase();
  }
}
