const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: 'עליות', type: 'INCOME_ONLY' },
  { name: 'משברך', type: 'INCOME_ONLY' },
  { name: 'נדבן קפה', type: 'BOTH' },
  { name: 'ערשטע באטע', type: 'BOTH' },
  { name: 'צווייטע באטע', type: 'BOTH' },
  { name: 'קידוש', type: 'BOTH' },
  { name: 'ועד', type: 'EXPENSE_ONLY' },
];

async function main() {
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
  }
  console.log('Seeded default categories.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
