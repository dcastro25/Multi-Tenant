import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController & Tenants (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/tienda resuelve la tienda y su configuración según el Host', async () => {
    const res1 = await request(app.getHttpServer())
      .get('/tienda')
      .set('Host', 'demo1.localhost')
      .expect(200);

    expect(res1.body.nombre).toBe('Tienda Demo Uno');
    expect(res1.body.configuracion.colorAcento).toBe('#2563EB');

    const res2 = await request(app.getHttpServer())
      .get('/tienda')
      .set('Host', 'demo2.localhost')
      .expect(200);

    expect(res2.body.nombre).toBe('Tienda Demo Dos');
    expect(res2.body.configuracion.colorAcento).toBe('#059669');
  });

  it('/tienda rechaza un dominio desconocido y no confía en x-forwarded-host sin secreto', async () => {
    await request(app.getHttpServer())
      .get('/tienda')
      .set('Host', 'no-existe.localhost')
      .set('x-forwarded-host', 'demo1.localhost')
      .expect(404);
  });

  afterEach(async () => {
    await app.close();
  });
});
