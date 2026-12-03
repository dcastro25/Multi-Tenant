import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const adapter = new PrismaPg({
  connectionString: process.env.DIRECT_URL as string,
});
const prisma = new PrismaClient({ adapter });

const demos = [
  { name: "Tienda Demo Uno", host: "demo1.localhost" },
  { name: "Tienda Demo Dos", host: "demo2.localhost" },
];

async function main() {
  for (const demo of demos) {
    const existing = await prisma.storeDomain.findUnique({
      where: { host: demo.host },
    });
    if (existing) {
      console.log(`Ya existe: ${demo.host}`);
      continue;
    }
    await prisma.store.create({
      data: {
        name: demo.name,
        type: "OBJETOS",
        plan: "DEMO",
        domains: {
          create: { host: demo.host, verified: true, isPrimary: true },
        },
      },
    });
    console.log(`Creada: ${demo.name} (${demo.host})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());