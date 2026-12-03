import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { TenantContextService } from '../tenants/tenant-context.service.js';
import {
  createTenantPrismaClient,
  type TenantPrismaClient,
} from './tenant-prisma.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(
    config: ConfigService,
    private readonly tenantContext: TenantContextService,
  ) {
    super({
      adapter: new PrismaPg({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
      }),
    });
  }

  /**
   * Cliente Prisma aislado automáticamente al storeId de la petición actual.
   * Falla cerrado si se intenta usar fuera de un contexto de tienda resuelto.
   */
  get tenant(): TenantPrismaClient {
    const storeId = this.tenantContext.getStoreId();
    return this.forStore(storeId);
  }

  /**
   * Cliente Prisma aislado a una tienda explícita (útil para webhooks, jobs y tests).
   */
  forStore(storeId: string): TenantPrismaClient {
    return createTenantPrismaClient(this, storeId);
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
