import { Global, Module } from '@nestjs/common';
import { TenantContextService } from '../tenants/tenant-context.service.js';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [TenantContextService, PrismaService],
  exports: [TenantContextService, PrismaService],
})
export class PrismaModule {}
