import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';

export function extractBearerToken(req: Request): string {
  const authHeader = req.header('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedException('Falta el token de autenticación');
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new UnauthorizedException('Token de autenticación vacío');
  }
  return token;
}
