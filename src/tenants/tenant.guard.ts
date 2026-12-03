import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { TenantRequest } from './tenant.types.js';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { tenant } = context.switchToHttp().getRequest<TenantRequest>();

    // Mismo error para "no existe" y "no verificado": no revelamos qué dominios existen.
    if (!tenant || !tenant.domain.verified) {
      throw new NotFoundException('Tienda no encontrada');
    }
    if (tenant.store.status !== 'ACTIVE') {
      throw new ForbiddenException('Tienda suspendida');
    }
    return true;
  }
}