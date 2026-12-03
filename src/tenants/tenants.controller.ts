import { Controller, Get, UseGuards } from '@nestjs/common';
import type { Store } from '../generated/prisma/client.js';
import { CurrentStore } from './current-store.decorator.js';
import { TenantGuard } from './tenant.guard.js';

@Controller('tienda')
@UseGuards(TenantGuard)
export class TenantsController {
  @Get()
  getCurrentStore(@CurrentStore() store: Store) {
    return { nombre: store.name };
  }
}