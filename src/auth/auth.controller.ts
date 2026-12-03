import { Controller, Get, UseGuards } from '@nestjs/common';
import type { PlatformAdmin, User } from '../generated/prisma/client.js';
import { TenantGuard } from '../tenants/tenant.guard.js';
import { ClerkAuthGuard } from './clerk-auth.guard.js';
import { CurrentPlatformAdmin, CurrentUser } from './current-user.decorator.js';
import { PlatformAdminGuard } from './platform-admin.guard.js';

@Controller('auth')
export class AuthController {
  @Get('me')
  @UseGuards(TenantGuard, ClerkAuthGuard)
  getMe(@CurrentUser() user: User) {
    return {
      id: user.id,
      storeId: user.storeId,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }

  @Get('platform-me')
  @UseGuards(PlatformAdminGuard)
  getPlatformMe(@CurrentPlatformAdmin() admin: PlatformAdmin) {
    return {
      id: admin.id,
      email: admin.email,
      name: admin.name,
    };
  }
}
