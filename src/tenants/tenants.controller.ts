import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import type { Store, User } from '../generated/prisma/client.js';
import { CurrentStore } from './current-store.decorator.js';
import { TenantGuard } from './tenant.guard.js';
import {
  type UpdateStoreSettingsDto,
  updateStoreSettingsSchema,
} from './tenants.schemas.js';
import { TenantsService } from './tenants.service.js';

@Controller('tienda')
@UseGuards(TenantGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get()
  getCurrentStore(@CurrentStore() store: Store) {
    return this.tenantsService.getCurrentStoreProfile(store);
  }

  @Patch('configuracion')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('OWNER')
  updateSettings(
    @CurrentStore() store: Store,
    @CurrentUser() user: User,
    @Body({ schema: updateStoreSettingsSchema }) body: UpdateStoreSettingsDto,
  ) {
    return this.tenantsService.updateCurrentStoreSettings(store, body, user.id);
  }
}
