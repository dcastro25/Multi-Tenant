import { InternalServerErrorException } from '@nestjs/common';
import { TenantContextService } from './tenant-context.service.js';
import type { Tenant } from './tenant.types.js';

describe('TenantContextService', () => {
  const service = new TenantContextService();

  const fakeTenant = (id: string): Tenant =>
    ({
      store: { id, name: `Store ${id}` },
      domain: { id: `dom-${id}`, storeId: id, host: `${id}.localhost`, verified: true },
    }) as unknown as Tenant;

  it('lanza error si se pide storeId fuera de contexto', () => {
    expect(() => service.getStoreId()).toThrow(InternalServerErrorException);
  });

  it('mantiene aislados dos contextos concurrentes', async () => {
    const [idA, idB] = await Promise.all([
      service.run(fakeTenant('tienda-a'), async () => {
        await new Promise((r) => setTimeout(r, 15));
        return service.getStoreId();
      }),
      service.run(fakeTenant('tienda-b'), async () => {
        await new Promise((r) => setTimeout(r, 5));
        return service.getStoreId();
      }),
    ]);

    expect(idA).toBe('tienda-a');
    expect(idB).toBe('tienda-b');
  });
});
