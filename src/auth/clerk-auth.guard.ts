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
export class ClerkAuthGuard implements CanActivate {
  constructor(
    private readonly clerkService: ClerkService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(req);
    const { clerkUserId } = await this.clerkService.verifyBearerToken(token);

    // prisma.tenant filtra automáticamente por la tienda actual.
    // Un usuario de la tienda A jamás podrá autenticarse en la tienda B.
    const user = await this.prisma.tenant.user.findFirst({
      where: { authProviderId: clerkUserId, active: true },
    });

    if (!user) {
      throw new ForbiddenException('No tienes acceso a esta tienda');
    }

    req.auth = { clerkUserId, user };
    return true;
  }
}
