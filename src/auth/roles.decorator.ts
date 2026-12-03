import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../generated/prisma/client.js';

export const ROLES_KEY = 'roles';

/**
 * Define qué roles dentro de la tienda pueden acceder a un controlador o ruta.
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
