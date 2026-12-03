import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import type { Tenant } from './tenant.types.js';

/**
 * Almacena la tienda resuelta para la petición actual usando AsyncLocalStorage.
 * Permite que servicios singleton accedan al storeId activo sin usar Scope.REQUEST.
 */
@Injectable()
export class TenantContextService {
  private readonly storage = new AsyncLocalStorage<Tenant>();

  run<T>(tenant: Tenant, callback: () => T): T {
    return this.storage.run(tenant, callback);
  }

  getTenant(): Tenant | undefined {
    return this.storage.getStore();
  }

  getStoreId(): string {
    const tenant = this.getTenant();
    if (!tenant) {
      throw new InternalServerErrorException(
        'No hay tienda activa en el contexto de la petición',
      );
    }
    return tenant.store.id;
  }
}
