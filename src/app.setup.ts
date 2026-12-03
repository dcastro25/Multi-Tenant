import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

export function configureApp(app: INestApplication): INestApplication {
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableCors({
    origin: true,
    credentials: true,
  });
  return app;
}
