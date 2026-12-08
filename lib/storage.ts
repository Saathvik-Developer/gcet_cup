import { S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
const client=new S3Client({region:process.env.S3_REGION||'ap-south-1',...(process.env.S3_ENDPOINT?{endpoint:process.env.S3_ENDPOINT,forcePathStyle:true}:{}),...(process.env.S3_ACCESS_KEY_ID?{credentials:{accessKeyId:process.env.S3_ACCESS_KEY_ID,secretAccessKey:process.env.S3_SECRET_ACCESS_KEY||''}}:{})});
const bucket=()=>{if(!process.env.S3_BUCKET)throw new Error('S3_BUCKET not configured');return process.env.S3_BUCKET;};
function matches(bytes:Buffer,type:string){
 if(type==='image/png')return bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
 if(type==='image/jpeg')return bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
 if(type==='image/webp')return bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(type==='application/pdf')return bytes.toString('ascii',0,5)==='%PDF-';
 return false;
}
export async function upload(file:File,kind:'payment'|'college'|'qr'){
 const allowed=kind==='college'?['image/png','image/jpeg','application/pdf']:['image/png','image/jpeg','image/webp'];
 const max=kind==='college'?12*1024*1024:6*1024*1024;
 if(!allowed.includes(file.type)||file.size>max||file.size<100)throw new Error(`Invalid ${kind} file (size/type)`);
 const bytes=Buffer.from(await file.arrayBuffer());
 if(!matches(bytes,file.type))throw new Error('File signature does not match the declared type');
 const ext:Record<string,string>={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','application/pdf':'pdf'};
 const key=`${kind}/${randomUUID()}.${ext[file.type]}`;
 await client.send(new PutObjectCommand({Bucket:bucket(),Key:key,Body:bytes,ContentType:file.type,...(process.env.S3_ENDPOINT?{}:{ServerSideEncryption:'AES256' as const})}));
 return key;
}
export async function getObject(key:string){
 const result=await client.send(new GetObjectCommand({Bucket:bucket(),Key:key}));
 const bytes=Buffer.from(await result.Body!.transformToByteArray());
 return {bytes,contentType:result.ContentType||'application/octet-stream'};
}
export async function deleteObject(key:string){
 if(!key)return;
 await client.send(new DeleteObjectCommand({Bucket:bucket(),Key:key}));
}
