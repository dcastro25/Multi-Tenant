import { z } from 'zod';
import { imageUrlSchema } from '../common/schemas.js';

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Slug inválido (solo minúsculas, números y guiones)')
    .min(2)
    .max(80)
    .optional(),
  active: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  categorySlug: z.string().trim().min(1).optional(),
  search: z.string().trim().max(100).optional(),
  includeInactive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Slug inválido (solo minúsculas, números y guiones)')
    .min(2)
    .max(120)
    .optional(),
  sku: z.string().trim().min(2).max(60),
  description: z.string().trim().max(2000).nullable().optional(),
  // Precios enteros en pesos COP (sin fracciones)
  price: z.number().int().min(0).max(500_000_000),
  stock: z.number().int().min(0).max(1_000_000).default(0),
  categoryId: z.string().uuid().nullable().optional(),
  imageUrl: imageUrlSchema.nullable().optional(),
  active: z.boolean().optional(),
});

export const updateProductSchema = createProductSchema.partial();

export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>;
export type ListProductsQueryDto = z.infer<typeof listProductsQuerySchema>;
export type CreateProductDto = z.infer<typeof createProductSchema>;
export type UpdateProductDto = z.infer<typeof updateProductSchema>;
