import type { Request } from 'express';
import type { Store, StoreDomain } from '../generated/prisma/client.js';

/** Lo que el middleware guarda en la petición cuando encuentra el dominio. */
export interface Tenant {
  store: Store;
  domain: StoreDomain;
}

export type TenantRequest = Request & { tenant?: Tenant };