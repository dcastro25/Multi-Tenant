import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { TenantGuard } from './tenant.guard.js';
import { TenantMiddleware } from './tenant.middleware.js';
import { TenantsController } from './tenants.controller.js';

@Module({
  controllers: [TenantsController],
  providers: [TenantGuard],
  exports: [TenantGuard],
})
export class TenantsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // El middleware corre en TODAS las rutas de la app, sin importar el módulo.
    consumer
      .apply(TenantMiddleware)
      .forRoutes({ path: '{*splat}', method: RequestMethod.ALL });
  }
}