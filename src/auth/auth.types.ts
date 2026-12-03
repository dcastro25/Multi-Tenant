import type { Request } from 'express';
import type {
  PlatformAdmin,
  User,
  UserRole,
} from '../generated/prisma/client.js';

export interface AuthContext {
  clerkUserId: string;
  user?: User;
  platformAdmin?: PlatformAdmin;
}

export type AuthenticatedRequest = Request & { auth?: AuthContext };
export type { UserRole };
