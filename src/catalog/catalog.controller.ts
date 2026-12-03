import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import type { User } from '../generated/prisma/client.js';
import { TenantGuard } from '../tenants/tenant.guard.js';
import {
  type CreateCategoryDto,
  createCategorySchema,
  type CreateProductDto,
  createProductSchema,
  type ListProductsQueryDto,
  listProductsQuerySchema,
  type UpdateCategoryDto,
  updateCategorySchema,
  type UpdateProductDto,
  updateProductSchema,
} from './catalog.schemas.js';
import { CatalogService } from './catalog.service.js';

@Controller()
@UseGuards(TenantGuard)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // --- Rutas públicas de la tienda ---

  @Get('catalogo/categorias')
  listPublicCategories() {
    return this.catalogService.listPublicCategories();
  }

  @Get('catalogo/productos')
  listPublicProducts(
    @Query({ schema: listProductsQuerySchema }) query: ListProductsQueryDto,
  ) {
    return this.catalogService.listProducts(query, true);
  }

  @Get('catalogo/productos/:slug')
  getPublicProduct(@Param('slug') slug: string) {
    return this.catalogService.getPublicProductBySlug(slug);
  }

  // --- Rutas de administración de la tienda ---

  @Get('admin/catalogo/categorias')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('OWNER', 'STAFF')
  listAdminCategories() {
    return this.catalogService.listAdminCategories();
  }

  @Post('admin/catalogo/categorias')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('OWNER', 'STAFF')
  createCategory(
    @CurrentUser() user: User,
    @Body({ schema: createCategorySchema }) body: CreateCategoryDto,
  ) {
    return this.catalogService.createCategory(body, user.id);
  }

  @Patch('admin/catalogo/categorias/:id')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('OWNER', 'STAFF')
  updateCategory(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body({ schema: updateCategorySchema }) body: UpdateCategoryDto,
  ) {
    return this.catalogService.updateCategory(id, body, user.id);
  }

  @Get('admin/catalogo/productos')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('OWNER', 'STAFF')
  listAdminProducts(
    @Query({ schema: listProductsQuerySchema }) query: ListProductsQueryDto,
  ) {
    return this.catalogService.listProducts(query, false);
  }

  @Post('admin/catalogo/productos')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('OWNER', 'STAFF')
  createProduct(
    @CurrentUser() user: User,
    @Body({ schema: createProductSchema }) body: CreateProductDto,
  ) {
    return this.catalogService.createProduct(body, user.id);
  }

  @Patch('admin/catalogo/productos/:id')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('OWNER', 'STAFF')
  updateProduct(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body({ schema: updateProductSchema }) body: UpdateProductDto,
  ) {
    return this.catalogService.updateProduct(id, body, user.id);
  }

  @Delete('admin/catalogo/productos/:id')
  @UseGuards(ClerkAuthGuard, RolesGuard)
  @Roles('OWNER', 'STAFF')
  deactivateProduct(@Param('id') id: string, @CurrentUser() user: User) {
    return this.catalogService.deactivateProduct(id, user.id);
  }
}
