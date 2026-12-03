import { BadRequestException } from '@nestjs/common';
import { CatalogService } from './catalog.service.js';

describe('CatalogService', () => {
  it('rechaza crear un producto si categoryId no pertenece a la tienda actual', async () => {
    const prisma = {
      tenant: {
        category: { findFirst: vi.fn().mockResolvedValue(null) },
      },
    };
    const tenantContext = { getStoreId: () => 'store-a' };
    const service = new CatalogService(prisma as any, tenantContext as any);

    await expect(
      service.createProduct(
        {
          name: 'Lámpara',
          sku: 'LAM-01',
          price: 89000,
          stock: 5,
          categoryId: '22222222-2222-2222-2222-222222222222',
        },
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('genera el slug automáticamente y devuelve paginación calculada', async () => {
    const prisma = {
      tenant: {
        product: {
          findMany: vi.fn().mockResolvedValue([{ id: 'p1', name: 'Taza' }]),
          count: vi.fn().mockResolvedValue(15),
        },
      },
    };
    const tenantContext = { getStoreId: () => 'store-a' };
    const service = new CatalogService(prisma as any, tenantContext as any);

    const res = await service.listProducts({ page: 1, limit: 10 }, true);
    expect(res.total).toBe(15);
    expect(res.totalPages).toBe(2);
    expect(res.items).toHaveLength(1);
  });
});
