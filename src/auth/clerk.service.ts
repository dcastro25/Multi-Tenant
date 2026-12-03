import { verifyToken } from '@clerk/backend';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface VerifiedClerkSession {
  clerkUserId: string;
}

@Injectable()
export class ClerkService {
  constructor(private readonly config: ConfigService) {}

  async verifyBearerToken(token: string): Promise<VerifiedClerkSession> {
    const secretKey = this.config.get<string>('CLERK_SECRET_KEY');
    const jwtKey = this.config.get<string>('CLERK_JWT_KEY');

    if (!secretKey && !jwtKey) {
      throw new UnauthorizedException(
        'Autenticación Clerk no configurada en el servidor',
      );
    }

    const authorizedPartiesRaw = this.config.get<string>(
      'CLERK_AUTHORIZED_PARTIES',
    );
    const authorizedParties = authorizedPartiesRaw
      ? authorizedPartiesRaw
          .split(',')
          .map((party) => party.trim())
          .filter(Boolean)
      : undefined;

    try {
      const payload = await verifyToken(token, {
        ...(secretKey ? { secretKey } : {}),
        ...(jwtKey ? { jwtKey } : {}),
        ...(authorizedParties?.length ? { authorizedParties } : {}),
      });

      if (!payload.sub) {
        throw new UnauthorizedException('Token de sesión inválido');
      }

      return { clerkUserId: payload.sub };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Sesión inválida o expirada');
    }
  }
}
