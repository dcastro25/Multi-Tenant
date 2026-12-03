import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { ClerkAuthGuard } from './clerk-auth.guard.js';
import { ClerkService } from './clerk.service.js';
import { PlatformAdminGuard } from './platform-admin.guard.js';
import { RolesGuard } from './roles.guard.js';

@Global()
@Module({
  controllers: [AuthController],
  providers: [ClerkService, ClerkAuthGuard, RolesGuard, PlatformAdminGuard],
  exports: [ClerkService, ClerkAuthGuard, RolesGuard, PlatformAdminGuard],
})
export class AuthModule {}
