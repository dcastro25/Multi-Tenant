import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { rethrowPrismaError } from '../common/prisma-errors.js';
import { toSlug } from '../common/slugify.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TenantContextService } from '../tenants/tenant-context.service.js';
import type {
  CreateCategoryDto,
  CreateProductDto,
  ListProductsQueryDto,
  UpdateCategoryDto,
  UpdateProductDto,
} from './catalog.schemas.js';

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  async listPublicCategories() {
    return this.prisma.tenant.category.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    });
  }

  async listAdminCategories() {
    return this.prisma.tenant.category.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async createCategory(dto: CreateCategoryDto, actorId: string) {
    const storeId = this.tenantContext.getStoreId();
    const slug = dto.slug ?? toSlug(dto.name);
    if (!slug) {
      throw new BadRequestException('No se pudo generar un slug válido');
    }

    try {
      const created = await this.prisma.tenant.category.create({
        data: {
          storeId,
          name: dto.name,
          slug,
          active: dto.active ?? true,
        },
      });
      await this.recordAudit(actorId, 'CATEGORY_CREATED', 'Category', created.id);
      return created;
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'Ya existe una categoría con ese slug en esta tienda',
      });
    }
  }

  async updateCategory(id: string, dto: UpdateCategoryDto, actorId: string) {
    try {
      const updated = await this.prisma.tenant.category.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
        },
      });
      await this.recordAudit(actorId, 'CATEGORY_UPDATED', 'Category', updated.id);
      return updated;
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'Ya existe una categoría con ese slug en esta tienda',
        notFound: 'Categoría no encontrada en esta tienda',
      });
    }
  }

  async listProducts(query: ListProductsQueryDto, onlyActive: boolean) {
    const { page, limit, categorySlug, search, includeInactive } = query;
    const skip = (page - 1) * limit;

    const where = {
      ...(onlyActive || !includeInactive ? { active: true } : {}),
      ...(categorySlug
        ? { category: { slug: categorySlug, active: true } }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              {
                description: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.tenant.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.tenant.product.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getPublicProductBySlug(slug: string) {
    const product = await this.prisma.tenant.product.findFirst({
      where: { slug, active: true },
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }
    return product;
  }

  async createProduct(dto: CreateProductDto, actorId: string) {
    const storeId = this.tenantContext.getStoreId();
    const slug = dto.slug ?? toSlug(dto.name);
    if (!slug) {
      throw new BadRequestException('No se pudo generar un slug válido');
    }

    if (dto.categoryId) {
      await this.assertCategoryBelongsToStore(dto.categoryId);
    }

    try {
      const created = await this.prisma.tenant.product.create({
        data: {
          storeId,
          categoryId: dto.categoryId ?? null,
          name: dto.name,
          slug,
          sku: dto.sku,
          description: dto.description ?? null,
          price: dto.price,
          stock: dto.stock,
          imageUrl: dto.imageUrl ?? null,
          active: dto.active ?? true,
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      });
      await this.recordAudit(actorId, 'PRODUCT_CREATED', 'Product', created.id);
      return created;
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'Ya existe un producto con ese slug o SKU en esta tienda',
      });
    }
  }

  async updateProduct(id: string, dto: UpdateProductDto, actorId: string) {
    if (dto.categoryId) {
      await this.assertCategoryBelongsToStore(dto.categoryId);
    }

    try {
      const updated = await this.prisma.tenant.product.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.sku !== undefined ? { sku: dto.sku } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description }
            : {}),
          ...(dto.price !== undefined ? { price: dto.price } : {}),
          ...(dto.stock !== undefined ? { stock: dto.stock } : {}),
          ...(dto.categoryId !== undefined
            ? { categoryId: dto.categoryId }
            : {}),
          ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      });
      await this.recordAudit(actorId, 'PRODUCT_UPDATED', 'Product', updated.id);
      return updated;
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'Ya existe un producto con ese slug o SKU en esta tienda',
        notFound: 'Producto no encontrado en esta tienda',
      });
    }
  }

  async deactivateProduct(id: string, actorId: string) {
    try {
      const updated = await this.prisma.tenant.product.update({
        where: { id },
        data: { active: false },
      });
      await this.recordAudit(
        actorId,
        'PRODUCT_DEACTIVATED',
        'Product',
        updated.id,
      );
      return updated;
    } catch (error) {
      rethrowPrismaError(error, {
        notFound: 'Producto no encontrado en esta tienda',
      });
    }
  }

  private async assertCategoryBelongsToStore(categoryId: string) {
    const cat = await this.prisma.tenant.category.findFirst({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!cat) {
      throw new BadRequestException(
        'La categoría seleccionada no existe en esta tienda',
      );
    }
  }

  private async recordAudit(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
  ) {
    const storeId = this.tenantContext.getStoreId();
    await this.prisma.tenant.auditEvent.create({
      data: { storeId, actorId, action, entityType, entityId },
    });
  }
}
