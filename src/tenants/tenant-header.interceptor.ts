import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { Observable } from 'rxjs';
import { TenantContextService } from './tenant-context.service.js';

@Injectable()
export class TenantHeaderInterceptor implements NestInterceptor {
  constructor(private readonly tenantContext: TenantContextService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const tenant = this.tenantContext.getTenant();
    if (tenant) {
      const res = context.switchToHttp().getResponse<Response>();
      res.setHeader('X-Store-Host', tenant.domain.host);
      res.setHeader('X-Store-Type', tenant.store.type);
    }
    return next.handle();
  }
}
