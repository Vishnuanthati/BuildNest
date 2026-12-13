import {it,expect} from 'vitest';
import {createClient} from '@supabase/supabase-js';
const enabled=process.env.RUN_LIVE_SECURITY_TESTS==='1';
it.skipIf(!enabled)('live RLS: pending, cross-property, sharing, storage and immediate revocation',async()=>{
 const url=process.env.SUPABASE_TEST_URL!,anon=process.env.SUPABASE_TEST_ANON_KEY!,secret=process.env.SUPABASE_TEST_SERVICE_ROLE_KEY!;
 if(!url||!anon||!secret)throw Error('Disposable Supabase test credentials required');
 const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}}),ids:string[]=[],properties:string[]=[],paths:string[]=[];
 const password=`Test!${crypto.randomUUID()}7`;
 async function account(label:string){const email=`buildscope-${label}-${crypto.randomUUID()}@example.test`;const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true});if(error)throw error;ids.push(data.user.id);const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});const login=await client.auth.signInWithPassword({email,password});if(login.error)throw login.error;return {id:data.user.id,client}}
 try{
  const buyer=await account('buyer'),seller=await account('seller'),pending=await account('pending');
  for(let i=0;i<2;i++){const {data,error}=await admin.from('properties').insert({name:`Security fixture ${i}`,district:'Rangareddy',locality:'Fictional test',kind:'plot',publication:'published',price:1,area:2000,sample:true}).select('id').single();if(error)throw error;properties.push(data.id)}
  const [p1,p2]=properties;const assigned=await admin.from('assignments').insert({property_id:p1,seller_id:seller.id});if(assigned.error)throw assigned.error;
  const attempt=await pending.client.from('properties').update({publication:'published'}).eq('id',p1).select('id');expect(attempt.data??[]).toHaveLength(0);
  const cross=await seller.client.from('properties').update({status:'Sold'}).eq('id',p2).select('id');expect(cross.data??[]).toHaveLength(0);
  const own=await seller.client.from('properties').update({status:'Reserved'}).eq('id',p1).select('id');expect(own.error).toBeNull();expect(own.data).toHaveLength(1);
  await seller.client.from('properties').update({status:'Available'}).eq('id',p1);
  const app=await pending.client.from('seller_applications').insert({applicant_id:pending.id,property_id:p1,property_description:'Pending test application'}).select('id').single();expect(app.error).toBeNull();
  const escalation=await pending.client.from('seller_applications').update({status:'approved'}).eq('id',app.data!.id).select('id');expect(escalation.data??[]).toHaveLength(0);
  const privateProject=await buyer.client.from('projects').insert({name:'Private concept',site:{sample:true},design:{name:'Secret concept'},result:{},rule_version:'fixture'}).select('id').single();expect(privateProject.error).toBeNull();
  expect((await seller.client.from('projects').select('id').eq('id',privateProject.data!.id)).data).toEqual([]);
  const visit=await buyer.client.from('visits').insert({property_id:p1,requested_date:'2099-01-01',shared_concept:{name:'Explicit shared snapshot'}}).select('id').single();expect(visit.error).toBeNull();
  const allowed=await seller.client.from('visits').select('*').eq('id',visit.data!.id).single();expect(allowed.error).toBeNull();expect(allowed.data.shared_concept.name).toBe('Explicit shared snapshot');
  const respond=await seller.client.from('visits').update({status:'confirmed',seller_reply:'Confirmed'}).eq('id',visit.data!.id).select('id');expect(respond.data).toHaveLength(1);
  const path=`${buyer.id}/surveys/security-test.pdf`;paths.push(path);expect((await buyer.client.storage.from('private-documents').upload(path,new Blob(['%PDF-1.4\nfixture'],{type:'application/pdf'}))).error).toBeNull();
  expect((await seller.client.storage.from('private-documents').download(path)).error).not.toBeNull();
  const revoked=await admin.from('assignments').update({active:false}).eq('property_id',p1).eq('seller_id',seller.id);expect(revoked.error).toBeNull();
  // Reuse the same logged-in client: no refresh or sign-out between revoke and query.
  expect((await seller.client.from('visits').select('id').eq('id',visit.data!.id)).data).toEqual([]);
  const after=await seller.client.from('properties').update({status:'Sold'}).eq('id',p1).select('id');expect(after.data??[]).toHaveLength(0);
 }finally{
  if(paths.length)await admin.storage.from('private-documents').remove(paths);
  for(const table of ['visits','enquiries','reports','favorites','assignments'])if(properties.length)await admin.from(table).delete().in('property_id',properties);
  if(ids.length){await admin.from('projects').delete().in('owner_id',ids);await admin.from('seller_applications').delete().in('applicant_id',ids)}
  if(properties.length)await admin.from('properties').delete().in('id',properties);
  for(const id of ids)await admin.auth.admin.deleteUser(id);
 }
},120000);
