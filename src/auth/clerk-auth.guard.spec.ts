import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { ClerkAuthGuard } from './clerk-auth.guard.js';

function makeContext(authorization?: string): ExecutionContext {
  const req: Record<string, any> = {
    header: (name: string) =>
      name.toLowerCase() === 'authorization' ? authorization : undefined,
  };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe('ClerkAuthGuard', () => {
  it('rechaza peticiones sin header Authorization Bearer', async () => {
    const guard = new ClerkAuthGuard({} as any, {} as any);
    await expect(guard.canActivate(makeContext())).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rechaza si el usuario de Clerk no pertenece a la tienda actual', async () => {
    const clerkService = {
      verifyBearerToken: vi.fn().mockResolvedValue({ clerkUserId: 'user_123' }),
    };
    const prisma = {
      tenant: {
        user: { findFirst: vi.fn().mockResolvedValue(null) },
      },
    };
    const guard = new ClerkAuthGuard(clerkService as any, prisma as any);

    await expect(
      guard.canActivate(makeContext('Bearer token-valido')),
    ).rejects.toThrow(ForbiddenException);
  });

  it('autoriza y adjunta req.auth cuando el usuario está activo en la tienda', async () => {
    const fakeUser = {
      id: 'u1',
      storeId: 's1',
      authProviderId: 'user_123',
      email: 'dueno@tienda.com',
      role: 'OWNER',
      active: true,
    };
    const clerkService = {
      verifyBearerToken: vi.fn().mockResolvedValue({ clerkUserId: 'user_123' }),
    };
    const prisma = {
      tenant: {
        user: { findFirst: vi.fn().mockResolvedValue(fakeUser) },
      },
    };
    const guard = new ClerkAuthGuard(clerkService as any, prisma as any);
    const ctx = makeContext('Bearer token-valido');

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    const req = ctx.switchToHttp().getRequest<any>();
    expect(req.auth).toEqual({ clerkUserId: 'user_123', user: fakeUser });
  });
});
