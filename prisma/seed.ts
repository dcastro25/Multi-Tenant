import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const adapter = new PrismaPg({
  connectionString: process.env.DIRECT_URL as string,
});
const prisma = new PrismaClient({ adapter });

const demos = [
  {
    name: "Tienda Demo Uno",
    host: "demo1.localhost",
    settings: {
      primaryColor: "#111827",
      accentColor: "#2563EB",
      theme: "minimal",
      contactEmail: "hola@demo1.localhost",
      whatsappNumber: "573001112233",
      shippingRules: { tarifaBaseCop: 12000, envioGratisDesdeCop: 150000 },
      enabledFeatures: { whatsappCheckout: true, onlinePayments: true },
    },
    categories: [
      { name: "Escritorio", slug: "escritorio" },
      { name: "Iluminación", slug: "iluminacion" },
    ],
    products: [
      {
        categorySlug: "escritorio",
        name: "Organizador Modular de Madera",
        slug: "organizador-modular-madera",
        sku: "ORG-001",
        description:
          "Organizador minimalista en madera de roble para mantener cables, libreta y lapiceros en orden.",
        price: 89000,
        stock: 14,
      },
      {
        categorySlug: "escritorio",
        name: "Base Elevadora para Portátil",
        slug: "base-elevadora-portatil",
        sku: "BAS-002",
        description:
          "Soporte ergonómico de aluminio anodizado compatible con portátiles de 13 a 17 pulgadas.",
        price: 125000,
        stock: 9,
      },
      {
        categorySlug: "iluminacion",
        name: "Lámpara de Mesa Minimal",
        slug: "lampara-mesa-minimal",
        sku: "LAM-003",
        description:
          "Luz cálida regulable en tres intensidades con recarga USB-C y acabado mate.",
        price: 148000,
        stock: 7,
      },
    ],
  },
  {
    name: "Tienda Demo Dos",
    host: "demo2.localhost",
    settings: {
      primaryColor: "#1F2937",
      accentColor: "#059669",
      theme: "minimal",
      contactEmail: "contacto@demo2.localhost",
      whatsappNumber: "573004445566",
      shippingRules: { tarifaBaseCop: 10000, envioGratisDesdeCop: 120000 },
      enabledFeatures: { whatsappCheckout: true, onlinePayments: false },
    },
    categories: [
      { name: "Cafetería en Casa", slug: "cafeteria-en-casa" },
      { name: "Cerámica", slug: "ceramica" },
    ],
    products: [
      {
        categorySlug: "cafeteria-en-casa",
        name: "Prensa Francesa 600 ml",
        slug: "prensa-francesa-600ml",
        sku: "CAF-101",
        description:
          "Jarra de vidrio borosilicato resistente al calor con filtro doble en acero inoxidable.",
        price: 76000,
        stock: 18,
      },
      {
        categorySlug: "ceramica",
        name: "Mug Artesanal Verde Salvia",
        slug: "mug-artesanal-salvia",
        sku: "CER-102",
        description:
          "Taza de cerámica esmaltada a mano de 320 ml, apta para microondas y lavavajillas.",
        price: 42000,
        stock: 25,
      },
    ],
  },
];

async function main() {
  for (const demo of demos) {
    let storeDomain = await prisma.storeDomain.findUnique({
      where: { host: demo.host },
      include: { store: { include: { settings: true } } },
    });

    if (!storeDomain) {
      const created = await prisma.store.create({
        data: {
          name: demo.name,
          type: "OBJETOS",
          plan: "DEMO",
          domains: {
            create: { host: demo.host, verified: true, isPrimary: true },
          },
          settings: {
            create: demo.settings,
          },
        },
        include: { domains: true, settings: true },
      });
      storeDomain = {
        ...created.domains[0],
        store: created,
      };
      console.log(`Creada tienda: ${demo.name} (${demo.host})`);
    } else if (!storeDomain.store.settings) {
      await prisma.storeSettings.create({
        data: { storeId: storeDomain.storeId, ...demo.settings },
      });
    }

    const storeId = storeDomain.storeId;
    const categoryIdBySlug = new Map<string, string>();

    for (const cat of demo.categories) {
      const upserted = await prisma.category.upsert({
        where: { storeId_slug: { storeId, slug: cat.slug } },
        update: { name: cat.name, active: true },
        create: { storeId, name: cat.name, slug: cat.slug, active: true },
      });
      categoryIdBySlug.set(cat.slug, upserted.id);
    }

    for (const prod of demo.products) {
      const categoryId = categoryIdBySlug.get(prod.categorySlug) ?? null;
      await prisma.product.upsert({
        where: { storeId_slug: { storeId, slug: prod.slug } },
        update: {
          name: prod.name,
          description: prod.description,
          price: prod.price,
          stock: prod.stock,
          categoryId,
          active: true,
        },
        create: {
          storeId,
          categoryId,
          name: prod.name,
          slug: prod.slug,
          sku: prod.sku,
          description: prod.description,
          price: prod.price,
          stock: prod.stock,
          active: true,
        },
      });
    }
    console.log(`Catálogo sincronizado para: ${demo.host}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
