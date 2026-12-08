import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

try {
  await db.$queryRaw`SELECT 1`;
  console.log('Database connection verified.');
} catch {
  console.error('Database connection failed. Replace DATABASE_URL and DIRECT_URL with current credentials from the Supabase Connect panel.');
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
