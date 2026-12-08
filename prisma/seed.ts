import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';
const db = new PrismaClient();
async function main() {
  const email=process.env.SEED_ADMIN_EMAIL?.toLowerCase().trim();
  const password=process.env.SEED_ADMIN_PASSWORD;
  if(!email || !password || password.length<12 || password.startsWith('REPLACE')) throw new Error('Set SEED_ADMIN_EMAIL and a unique SEED_ADMIN_PASSWORD (12+ characters)');
  await db.adminUser.upsert({where:{email},update:{},create:{email,name:'GCET Super Admin',passwordHash:await hash(password,12),role:'SUPER_ADMIN'}});
  await db.paymentSettings.upsert({where:{id:'current'},update:{},create:{id:'current'}});
  await db.eventSettings.upsert({where:{id:'current'},update:{},create:{id:'current'}});
  console.log('Initial admin + settings ready. Change the admin password and protect seed credentials.');
}
main().finally(()=>db.$disconnect());
