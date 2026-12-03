import { ConflictException, NotFoundException } from '@nestjs/common';

/**
 * Traduce códigos de error conocidos de Prisma a excepciones HTTP claras.
 */
export function rethrowPrismaError(
  error: unknown,
  messages: { conflict?: string; notFound?: string } = {},
): never {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: string }).code;
    if (code === 'P2002') {
      throw new ConflictException(
        messages.conflict ?? 'Ya existe un registro con esos datos en esta tienda',
      );
    }
    if (code === 'P2025') {
      throw new NotFoundException(
        messages.notFound ?? 'Recurso no encontrado en esta tienda',
      );
    }
  }
  throw error;
}
