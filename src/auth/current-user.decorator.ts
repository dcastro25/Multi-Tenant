import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import type { PlatformAdmin, User } from '../generated/prisma/client.js';
import type { AuthenticatedRequest } from './auth.types.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): User => {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.auth?.user) {
      throw new InternalServerErrorException(
        '@CurrentUser() usado en una ruta sin ClerkAuthGuard',
      );
    }
    return req.auth.user;
  },
);

export const CurrentPlatformAdmin = createParamDecorator(
  (_data: unknown, context: ExecutionContext): PlatformAdmin => {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.auth?.platformAdmin) {
      throw new InternalServerErrorException(
        '@CurrentPlatformAdmin() usado en una ruta sin PlatformAdminGuard',
      );
    }
    return req.auth.platformAdmin;
  },
);
