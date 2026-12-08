import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { db } from './db';
import type { AdminRole, Sport } from '@prisma/client';
const cookieName='gcet_admin_session';
function secret(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw new Error('SESSION_SECRET must be 32+ chars');return new TextEncoder().encode(s);}
export async function signSession(user:{id:string;role:AdminRole}){
  return new SignJWT({role:user.role}).setProtectedHeader({alg:'HS256'}).setSubject(user.id).setIssuedAt().setExpirationTime('8h').sign(secret());
}
export async function setSession(user:{id:string;role:AdminRole}){
  (await cookies()).set(cookieName,await signSession(user),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:8*60*60});
}
export async function clearSession(){(await cookies()).delete(cookieName);}
export async function currentAdmin(){
  const jwt=(await cookies()).get(cookieName)?.value;
  if(!jwt)return null;
  try{const {payload}=await jwtVerify(jwt,secret());const user=await db.adminUser.findUnique({where:{id:payload.sub}});return user?.active ? user : null;}catch{return null;}
}
export async function requireAdmin(roles?:AdminRole[],sport?:Sport){
  const user=await currentAdmin();
  if(!user|| (roles&&!roles.includes(user.role)) || (sport&&user.sport&&user.sport!==sport))return null;
  return user;
}
export const bookingFilter=(u:{sport:Sport|null;role:AdminRole})=>u.role==='COORDINATOR'&&u.sport?{sport:u.sport}:{};
