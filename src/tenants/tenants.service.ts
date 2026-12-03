import { Injectable } from '@nestjs/common';
import type { Prisma, Store, StoreSettings } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateStoreSettingsDto } from './tenants.schemas.js';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  private formatSettings(settings: StoreSettings | null) {
    if (!settings) return null;
    return {
      logoUrl: settings.logoUrl,
      colorPrimario: settings.primaryColor,
      colorAcento: settings.accentColor,
      tema: settings.theme,
      correoContacto: settings.contactEmail,
      telefonoContacto: settings.contactPhone,
      whatsapp: settings.whatsappNumber,
      reglasEnvio: settings.shippingRules,
      funcionesActivas: settings.enabledFeatures,
    };
  }

  async getCurrentStoreProfile(store: Store) {
    // No pasamos storeId manual: prisma.tenant lo inyecta automáticamente desde AsyncLocalStorage.
    const settings = await this.prisma.tenant.storeSettings.findFirst();

    return {
      id: store.id,
      nombre: store.name,
      tipo: store.type,
      plan: store.plan,
      configuracion: this.formatSettings(settings),
    };
  }

  async updateCurrentStoreSettings(
    store: Store,
    dto: UpdateStoreSettingsDto,
    actorId: string,
  ) {
    const existing = await this.prisma.tenant.storeSettings.findFirst();

    const data = {
      ...(dto.logoUrl !== undefined ? { logoUrl: dto.logoUrl } : {}),
      ...(dto.primaryColor !== undefined
        ? { primaryColor: dto.primaryColor }
        : {}),
      ...(dto.accentColor !== undefined
        ? { accentColor: dto.accentColor }
        : {}),
      ...(dto.theme !== undefined ? { theme: dto.theme } : {}),
      ...(dto.contactEmail !== undefined
        ? { contactEmail: dto.contactEmail }
        : {}),
      ...(dto.contactPhone !== undefined
        ? { contactPhone: dto.contactPhone }
        : {}),
      ...(dto.whatsappNumber !== undefined
        ? { whatsappNumber: dto.whatsappNumber }
        : {}),
      ...(dto.shippingRules !== undefined
        ? { shippingRules: dto.shippingRules as Prisma.InputJsonValue }
        : {}),
      ...(dto.enabledFeatures !== undefined
        ? { enabledFeatures: dto.enabledFeatures as Prisma.InputJsonValue }
        : {}),
    };

    const updated = existing
      ? await this.prisma.tenant.storeSettings.update({
          where: { id: existing.id },
          data,
        })
      : await this.prisma.tenant.storeSettings.create({
          data: {
            ...data,
            store: { connect: { id: store.id } },
          },
        });

    await this.prisma.tenant.auditEvent.create({
      data: {
        actorId,
        action: 'STORE_SETTINGS_UPDATED',
        entityType: 'StoreSettings',
        entityId: updated.id,
        store: { connect: { id: store.id } },
      },
    });

    return this.formatSettings(updated);
  }
}
