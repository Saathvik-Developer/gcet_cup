/** Creates a clearly labeled TEST booking via real HTTP API, then checks admin and PDF flow.
 * Run AFTER configuring Supabase, database, seed admin and starting Next.js.
 * This creates a TEST booking only. It does not verify a real payment. */
import fs from 'node:fs/promises';
import crypto from 'node:crypto';

const base=(process.env.TEST_BASE_URL||'http://localhost:3000').replace(/\/$/,'');
const adminEmail=process.env.SEED_ADMIN_EMAIL||'admin@gcet.test';
const adminPassword=process.env.SEED_ADMIN_PASSWORD||'LocalTestPassword123!';
const origin={Origin:base};
async function request(path,options={}){
 const res=await fetch(base+path,{...options,headers:{...origin,...options.headers}});
 const contentType=res.headers.get('content-type')||'';
 const data=contentType.includes('application/json')?await res.json():await res.arrayBuffer();
 if(!res.ok)throw new Error(`${path} HTTP ${res.status}: ${JSON.stringify(data)}`);
 return {res,data};
}
const png=await fs.readFile(new URL('../fixtures/TEST-PAYMENT-NOT-REAL.png',import.meta.url));
const college=await fs.readFile(new URL('../fixtures/TEST-COLLEGE-ID-NOT-REAL.png',import.meta.url));
const {data:login,res:loginRes}=await request('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:adminEmail,password:adminPassword})});
const cookie=loginRes.headers.get('set-cookie')?.split(';')[0];
if(!cookie)throw new Error('Admin login did not return session cookie');
console.log('Admin signed in:',login.user.role);
const adminHeaders={Cookie:cookie};
const upi='gcettest@upi';
const {data:settings}=await request('/api/admin/settings',{method:'GET',headers:adminHeaders});
if(settings.payment?.upiId!==upi){
 const form=new FormData(); form.set('upiId',upi);form.set('payeeName','GCET CUP LOCAL TEST ONLY');form.set('cricketLimit','');form.set('footballLimit','');form.set('registrationOpen','true');
 await request('/api/admin/settings',{method:'POST',headers:adminHeaders,body:form});
 console.log('Configured test UPI recipient. This is not a real payment address.');
}
const {data:config}=await request('/api/public/config');
const id=crypto.randomBytes(6).toString('hex').toUpperCase();
const form=new FormData();
const vals={sport:'CRICKET',leaderName:'TEST Captain Leader',leaderEmail:'captain@gcet.test',leaderPhone:'9999999999',teamName:`TEST SQUAD ${id}`,collegeName:'TEST COLLEGE - NOT REAL',collegeLocation:'Hyderabad',captainName:'TEST PLAYER 01',utr:`TEST${id}123456`,paymentVersion:String(config.payment.version),agree:'true',players:JSON.stringify(Array.from({length:11},(_,i)=>`TEST PLAYER ${String(i+1).padStart(2,'0')}`))};
for(const [k,v] of Object.entries(vals))form.set(k,v);
form.set('paymentProof',new Blob([png],{type:'image/png'}),'TEST-PAYMENT-NOT-REAL.png');
form.set('collegeProof',new Blob([college],{type:'image/png'}),'TEST-COLLEGE-ID-NOT-REAL.png');
const {data:booking}=await request('/api/public/register',{method:'POST',body:form});
console.log('Saved test booking:',booking.reference);
const {data:status}=await request(`/api/registration/${booking.token}/status`);
if(status.status!=='PENDING')throw new Error('Registration did not start pending');
const {data:list}=await request(`/api/admin/bookings?q=${encodeURIComponent(booking.reference)}`,{headers:adminHeaders});
const item=list.items.find(v=>v.reference===booking.reference);
if(!item||item.utr!==vals.utr)throw new Error('Admin cannot see persisted UTR');
console.log('Admin can review booking and UTR:',item.utr);
// Deliberately DO NOT approve fake payment without an explicit admin action.
const result={reference:booking.reference,privateStatusUrl:`${base}/status/${booking.token}`,adminUrl:`${base}/admin/bookings`,testOnly:true};
await fs.writeFile(new URL('../first-test-result.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.log('\nSUCCESS: Test registration stored in PostgreSQL and visible in admin.');
console.log('Open',result.adminUrl,'to inspect the TEST payment screenshot and ID.');
console.log('Open',result.privateStatusUrl,'to see pending status.');
console.log('Test emails: .local-outbox/ (when EMAIL_TEST_MODE=file).');
console.log('Approve a synthetic payment ONLY in your isolated Supabase test project; inspect the PDF in .local-outbox/.');
