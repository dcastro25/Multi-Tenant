import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { extractBearerToken } from './bearer-token.js';
import { ClerkService } from './clerk.service.js';

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(
    private readonly clerkService: ClerkService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(req);
    const { clerkUserId } = await this.clerkService.verifyBearerToken(token);

    const admin = await this.prisma.platformAdmin.findUnique({
      where: { authProviderId: clerkUserId },
    });

    if (!admin || !admin.active) {
      throw new ForbiddenException(
        'Acceso restringido al administrador de la plataforma',
      );
    }

    req.auth = { clerkUserId, platformAdmin: admin };
    return true;
  }
}
