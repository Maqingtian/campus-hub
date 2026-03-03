import { PrismaClient } from "@prisma/client";
import { defaultMapCategories } from "../src/constants/map-categories";
import { defaultPartnerTypes } from "../src/constants/partner-types";

const prisma = new PrismaClient();

async function main() {
  for (const item of defaultPartnerTypes) {
    await prisma.partnerType.upsert({
      where: { code: item.code },
      update: { name: item.name, isActive: true, sortOrder: item.sortOrder },
      create: { code: item.code, name: item.name, isActive: true, sortOrder: item.sortOrder },
    });
  }

  for (const item of defaultMapCategories) {
    await prisma.mapCategory.upsert({
      where: { code: item.code },
      update: { name: item.name, isActive: true, sortOrder: item.sortOrder },
      create: { code: item.code, name: item.name, isActive: true, sortOrder: item.sortOrder },
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
