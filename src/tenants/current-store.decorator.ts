import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import type { Store } from '../generated/prisma/client.js';
import type { TenantRequest } from './tenant.types.js';

export const CurrentStore = createParamDecorator(
  (_data: unknown, context: ExecutionContext): Store => {
    const { tenant } = context.switchToHttp().getRequest<TenantRequest>();
    // Si llegamos aquí sin tienda, falta el TenantGuard en la ruta: fallar cerrado.
    if (!tenant) {
      throw new InternalServerErrorException(
        '@CurrentStore() usado en una ruta sin TenantGuard',
      );
    }
    return tenant.store;
  },
);