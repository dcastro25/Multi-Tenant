import { ForbiddenException } from '@nestjs/common';
import type { PrismaClient } from '../generated/prisma/client.js';

/**
 * Modelos que pertenecen a una tienda y siempre deben filtrarse por `storeId`.
 * Toda nueva tabla de negocio multi-tenant se agrega aquí.
 */
export const TENANT_SCOPED_MODELS = new Set<string>([
  'StoreDomain',
  'StoreSettings',
  'User',
  'Category',
  'Product',
  'ProductVariant',
  'Customer',
  'Order',
  'OrderItem',
  'Payment',
  'PaymentCredential',
  'AuditEvent',
]);

function toModelDelegateKey(model: string): string {
  return model.charAt(0).toLowerCase() + model.slice(1);
}

function assertNoMismatchedStoreId(
  record: Record<string, unknown> | undefined,
  storeId: string,
): void {
  if (
    record &&
    typeof record.storeId === 'string' &&
    record.storeId !== storeId
  ) {
    throw new ForbiddenException(
      'Operación fuera del alcance de la tienda actual',
    );
  }
}

function scopeWhere(where: unknown, storeId: string): Record<string, unknown> {
  if (!where || typeof where !== 'object') {
    return { storeId };
  }
  const whereRecord = where as Record<string, unknown>;
  assertNoMismatchedStoreId(whereRecord, storeId);
  if (Object.keys(whereRecord).length === 0) {
    return { storeId };
  }
  return { AND: [whereRecord, { storeId }] };
}

function scopeCreateData(
  data: Record<string, unknown>,
  storeId: string,
): Record<string, unknown> {
  assertNoMismatchedStoreId(data, storeId);
  const copy = { ...data, storeId };
  if ('store' in copy) {
    delete copy.store;
  }
  return copy;
}

export function createTenantPrismaClient(
  baseClient: PrismaClient,
  storeId: string,
) {
  return baseClient.$extends({
    name: `tenant-scope:${storeId}`,
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const runQuery = query as (nextArgs: unknown) => Promise<unknown>;

          if (!TENANT_SCOPED_MODELS.has(model)) {
            return runQuery(args);
          }

          const typedArgs = (args ?? {}) as Record<string, any>;
          const delegateKey = toModelDelegateKey(model);
          const delegate = (baseClient as unknown as Record<string, any>)[
            delegateKey
          ];

          switch (operation) {
            case 'findMany':
            case 'findFirst':
            case 'findFirstOrThrow':
            case 'count':
            case 'aggregate':
            case 'groupBy': {
              typedArgs.where = scopeWhere(typedArgs.where, storeId);
              return runQuery(typedArgs);
            }

            case 'findUnique': {
              const whereObj = typedArgs.where as
                | Record<string, unknown>
                | undefined;
              assertNoMismatchedStoreId(whereObj, storeId);
              return delegate.findFirst({
                ...typedArgs,
                where: scopeWhere(whereObj, storeId),
              });
            }

            case 'findUniqueOrThrow': {
              const whereObj = typedArgs.where as
                | Record<string, unknown>
                | undefined;
              assertNoMismatchedStoreId(whereObj, storeId);
              return delegate.findFirstOrThrow({
                ...typedArgs,
                where: scopeWhere(whereObj, storeId),
              });
            }

            case 'create': {
              typedArgs.data = scopeCreateData(
                (typedArgs.data ?? {}) as Record<string, unknown>,
                storeId,
              );
              return runQuery(typedArgs);
            }

            case 'createMany':
            case 'createManyAndReturn': {
              if (Array.isArray(typedArgs.data)) {
                typedArgs.data = typedArgs.data.map(
                  (row: Record<string, unknown>) =>
                    scopeCreateData(row, storeId),
                );
              } else if (typedArgs.data && typeof typedArgs.data === 'object') {
                typedArgs.data = scopeCreateData(
                  typedArgs.data as Record<string, unknown>,
                  storeId,
                );
              }
              return runQuery(typedArgs);
            }

            case 'updateMany':
            case 'updateManyAndReturn':
            case 'deleteMany': {
              typedArgs.where = scopeWhere(typedArgs.where, storeId);
              if (
                operation !== 'deleteMany' &&
                typedArgs.data &&
                typeof typedArgs.data === 'object'
              ) {
                assertNoMismatchedStoreId(
                  typedArgs.data as Record<string, unknown>,
                  storeId,
                );
              }
              return runQuery(typedArgs);
            }

            case 'update':
            case 'delete': {
              const whereObj = (typedArgs.where ?? {}) as Record<
                string,
                unknown
              >;
              assertNoMismatchedStoreId(whereObj, storeId);
              if (
                operation === 'update' &&
                typedArgs.data &&
                typeof typedArgs.data === 'object'
              ) {
                assertNoMismatchedStoreId(
                  typedArgs.data as Record<string, unknown>,
                  storeId,
                );
              }
              // Aseguramos pertenencia a la tienda antes de mutar
              await delegate.findFirstOrThrow({
                where: scopeWhere(whereObj, storeId),
                select: { id: true },
              });
              typedArgs.where = { ...whereObj, storeId };
              return runQuery(typedArgs);
            }

            case 'upsert': {
              const whereObj = (typedArgs.where ?? {}) as Record<
                string,
                unknown
              >;
              assertNoMismatchedStoreId(whereObj, storeId);
              typedArgs.where = { ...whereObj, storeId };
              typedArgs.create = scopeCreateData(
                (typedArgs.create ?? {}) as Record<string, unknown>,
                storeId,
              );
              if (typedArgs.update && typeof typedArgs.update === 'object') {
                assertNoMismatchedStoreId(
                  typedArgs.update as Record<string, unknown>,
                  storeId,
                );
              }
              return runQuery(typedArgs);
            }

            default:
              return runQuery(args);
          }
        },
      },
    },
  });
}

export type TenantPrismaClient = ReturnType<typeof createTenantPrismaClient>;
