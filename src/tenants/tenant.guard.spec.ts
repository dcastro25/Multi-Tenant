import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { TenantGuard } from './tenant.guard.js';

function contextWith(tenant: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ tenant }) }),
  } as unknown as ExecutionContext;
}

describe('TenantGuard', () => {
  const guard = new TenantGuard();
  const store = (status: string) => ({ name: 'Demo', status });

  it('deja pasar una tienda activa con dominio verificado', () => {
    const ctx = contextWith({ store: store('ACTIVE'), domain: { verified: true } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('rechaza un dominio que no existe', () => {
    expect(() => guard.canActivate(contextWith(undefined))).toThrow(NotFoundException);
  });

  it('rechaza un dominio no verificado', () => {
    const ctx = contextWith({ store: store('ACTIVE'), domain: { verified: false } });
    expect(() => guard.canActivate(ctx)).toThrow(NotFoundException);
  });

  it('rechaza una tienda suspendida', () => {
    const ctx = contextWith({ store: store('SUSPENDED'), domain: { verified: true } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});