import { z } from 'zod';
import { imageUrlSchema } from '../common/schemas.js';

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Debe ser un color hexadecimal (#RRGGBB)');

export const updateStoreSettingsSchema = z.object({
  logoUrl: imageUrlSchema.nullable().optional(),
  primaryColor: hexColor.optional(),
  accentColor: hexColor.optional(),
  theme: z.enum(['minimal']).optional(),
  contactEmail: z.string().email().nullable().optional(),
  contactPhone: z.string().min(7).max(20).nullable().optional(),
  whatsappNumber: z
    .string()
    .regex(/^\d{10,15}$/, 'Número de WhatsApp en formato internacional sin +')
    .nullable()
    .optional(),
  shippingRules: z
    .object({
      tarifaBaseCop: z.number().int().min(0),
      envioGratisDesdeCop: z.number().int().min(0).optional(),
    })
    .optional(),
  enabledFeatures: z
    .object({
      whatsappCheckout: z.boolean().optional(),
      onlinePayments: z.boolean().optional(),
    })
    .optional(),
});

export type UpdateStoreSettingsDto = z.infer<typeof updateStoreSettingsSchema>;
