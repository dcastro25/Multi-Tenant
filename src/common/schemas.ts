import { z } from 'zod';

export const imageUrlSchema = z
  .string()
  .min(1)
  .max(500)
  .refine(
    (value) =>
      value.startsWith('/uploads/') ||
      value.startsWith('https://') ||
      value.startsWith('http://'),
    'Debe ser una URL http(s) válida o una ruta /uploads/...',
  );
