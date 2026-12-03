import { ForbiddenException } from '@nestjs/common';
import { createTenantPrismaClient } from './tenant-prisma.js';

describe('createTenantPrismaClient', () => {
  it('inyecta storeId en findMany y create de modelos multi-tenant', async () => {
    const queryCalls: Array<{ operation: string; args: unknown }> = [];

    const mockBase = {
      $extends: (ext: any) => {
        const handler = ext.query.$allModels.$allOperations;
        return {
          storeSettings: {
            findMany: (args: any) =>
              handler({
                model: 'StoreSettings',
                operation: 'findMany',
                args,
                query: async (nextArgs: unknown) => {
                  queryCalls.push({ operation: 'findMany', args: nextArgs });
                  return [];
                },
              }),
            create: (args: any) =>
              handler({
                model: 'StoreSettings',
                operation: 'create',
                args,
                query: async (nextArgs: unknown) => {
                  queryCalls.push({ operation: 'create', args: nextArgs });
                  return nextArgs;
                },
              }),
          },
        };
      },
    } as any;

    const scoped = createTenantPrismaClient(mockBase, 'store-real') as any;

    await scoped.storeSettings.findMany({ where: { theme: 'minimal' } });
    await scoped.storeSettings.create({ data: { theme: 'minimal' } });

    expect(queryCalls[0].args).toEqual({
      where: { AND: [{ theme: 'minimal' }, { storeId: 'store-real' }] },
    });
    expect(queryCalls[1].args).toEqual({
      data: { theme: 'minimal', storeId: 'store-real' },
    });
  });

  it('rechaza con ForbiddenException si se intenta consultar o crear con otro storeId', async () => {
    const mockBase = {
      $extends: (ext: any) => {
        const handler = ext.query.$allModels.$allOperations;
        return {
          product: {
            findMany: (args: any) =>
              handler({
                model: 'Product',
                operation: 'findMany',
                args,
                query: async (nextArgs: unknown) => nextArgs,
              }),
            create: (args: any) =>
              handler({
                model: 'Product',
                operation: 'create',
                args,
                query: async (nextArgs: unknown) => nextArgs,
              }),
          },
        };
      },
    } as any;

    const scoped = createTenantPrismaClient(mockBase, 'store-a') as any;

    await expect(
      scoped.product.findMany({ where: { storeId: 'store-b' } }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      scoped.product.create({ data: { name: 'Hack', storeId: 'store-b' } }),
    ).rejects.toThrow(ForbiddenException);
  });
});
