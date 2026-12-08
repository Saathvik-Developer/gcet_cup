import {existsSync} from 'node:fs';
const required=['DATABASE_URL','DIRECT_URL','SESSION_SECRET','SEED_ADMIN_EMAIL','SEED_ADMIN_PASSWORD','S3_REGION','S3_ENDPOINT','S3_BUCKET','S3_ACCESS_KEY_ID','S3_SECRET_ACCESS_KEY'];
let errors=0;
for(const key of required){const v=process.env[key]||'';const ok=!!v&&!/CHANGE_ME|PROJECT_REF|aws-0-REGION|REPLACE_WITH|^postgresql:\/\/USER/.test(v);if(!ok){console.error(`Missing/unconfigured: ${key}`);errors++;}}
if((process.env.SESSION_SECRET||'').length<32){console.error('SESSION_SECRET must be at least 32 characters');errors++;}
if((process.env.SEED_ADMIN_PASSWORD||'').length<12){console.error('SEED_ADMIN_PASSWORD must be 12+ characters');errors++;}
if(process.env.NODE_ENV==='production'&&process.env.EMAIL_TEST_MODE==='file'){console.error('EMAIL_TEST_MODE=file is forbidden in production');errors++;}
if(!existsSync('fixtures/TEST-PAYMENT-NOT-REAL.png')){console.error('Test fixtures missing');errors++;}
if(errors){console.error(`${errors} issue(s). Update .env before starting.`);process.exit(1)}
console.log('Configuration fields present. Does not verify network connectivity or credentials.');
