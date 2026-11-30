import test from 'node:test';
import assert from 'node:assert/strict';
import {hasPaidAccess,requireUser,publicConfig,customerFor,checkoutFor} from '../lib/membership.mjs';
import handler, {createAccountHandler} from '../api/account.js';
const valid={status:'active',latest_invoice:{status:'paid'},items:{data:[{price:{id:'price_expected'},current_period_end:2000}]}};
test('membership requires active, paid, unexpired matching price',()=>{
 assert.equal(hasPaidAccess(valid,'price_expected',1000),true);
 for(const status of ['past_due','unpaid','incomplete','canceled','paused','trialing']) assert.equal(hasPaidAccess({...valid,status},'price_expected',1000),false);
 assert.equal(hasPaidAccess({...valid,pause_collection:{behavior:'void'}},'price_expected',1000),false);
 assert.equal(hasPaidAccess({...valid,latest_invoice:{status:'open'}},'price_expected',1000),false);
 assert.equal(hasPaidAccess(valid,'price_other',1000),false);
 assert.equal(hasPaidAccess(valid,'price_expected',2001),false);
 assert.equal(hasPaidAccess({...valid,cancel_at_period_end:true},'price_expected',1000),true);
});
test('server verifies token remotely and rejects anonymous or unverified users',async()=>{
 const req={headers:{authorization:'Bearer fake.token'}};
 let received;const auth={getUser:async(token)=>{received=token;return {data:{user:{id:'u1',email_confirmed_at:'today'}}}}};
 assert.equal((await requireUser(req,auth)).id,'u1');assert.equal(received,'fake.token');
 for(const user of [{id:'u1'},{id:'u1',email_confirmed_at:'today',is_anonymous:true}]) await assert.rejects(requireUser(req,{getUser:async()=>({data:{user}})}),/verified/);
 await assert.rejects(requireUser({headers:{}},auth),/Sign in/);
 await assert.rejects(requireUser(req,{getUser:async()=>({error:{message:'bad'}})}),/verified/);
});
test('public config never contains private keys and enrollment defaults closed',()=>{
 const c=publicConfig({STRIPE_SECRET_KEY:'secret-one',SUPABASE_SECRET_KEY:'secret-two'});
 assert.equal(c.checkoutEnabled,false);assert.equal(c.authEnabled,false);
 assert.equal(JSON.stringify(c).includes('secret-one'),false);assert.equal(JSON.stringify(c).includes('secret-two'),false);
 assert.equal(publicConfig({PAYMENTS_ENABLED:'true'}).checkoutEnabled,false);
});
test('customer binding cannot be used for another user',async()=>{
 const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{stripe_customer_id:'cus_other'}})})})})};
 await assert.rejects(customerFor({id:'u1'},db,{customers:{retrieve:async()=>({id:'cus_other',metadata:{user_id:'u2'}})}}),/support/);
});
test('checkout reuses an open session for the verified user',async()=>{
 const stripe={subscriptions:{list:async()=>({data:[],has_more:false})},checkout:{sessions:{list:async()=>({data:[{mode:'subscription',metadata:{price_id:'p'},client_reference_id:'u1',url:'https://checkout.stripe.com/existing'}]}),create:()=>{throw Error('must not create')}}}};
 assert.deepEqual(await checkoutFor({id:'u1'},'cus1',stripe,'p'),{url:'https://checkout.stripe.com/existing'});
});
test('delinquent subscriptions cannot create a second subscription',async()=>{
 const stripe={subscriptions:{list:async()=>({data:[{status:'past_due'}]})}};
 await assert.rejects(checkoutFor({id:'u1'},'cus1',stripe,'p'),/already exists/);
});
test('checkout uses only server-provided user customer price and fixed return URL',async()=>{
 let payload,options;const stripe={subscriptions:{list:async()=>({data:[]})},checkout:{sessions:{list:async()=>({data:[]}),create:async(p,o)=>{payload=p;options=o;return {url:'https://checkout.stripe.com/new'}}}}};
 await checkoutFor({id:'u1'},'cus1',stripe,'p');
 assert.deepEqual(payload.allowed_payment_method_types,['card']);assert.equal('payment_method_types' in payload,false);
 assert.equal(payload.customer,'cus1');assert.equal(payload.client_reference_id,'u1');assert.equal(payload.line_items[0].price,'p');
 assert.equal(payload.success_url,'https://lateral-puzzle.vercel.app/account?checkout=complete');assert.equal(options.idempotencyKey.length,64);
});
test('private guide endpoint rejects unauthenticated requests before returning content',async()=>{
 const req={method:'POST',headers:{host:'example.com',origin:'https://example.com'},body:{action:'guide',id:'wet-street'}};
 const res={setHeader(){},end(body){this.body=JSON.parse(body)}};
 await handler(req,res);assert.equal(res.statusCode,401);assert.equal(res.body.guide,undefined);
});

test('portal cancellation timestamp is reported even when legacy period-end flag is false',async()=>{
 const sub={cancel_at_period_end:false,cancel_at:2000,items:{data:[{price:{id:'p'},current_period_end:2000}]}};
 const h=createAccountHandler({requireUser:async()=>({id:'u',email:'qa@example.com'}),clients:()=>({db:{},stripe:{},priceId:'p'}),customerFor:async()=> 'cus',membershipFor:async()=>({active:true,subscription:sub})});
 const req={method:'POST',headers:{host:'example.com',origin:'https://example.com'},body:{action:'status'},socket:{remoteAddress:'portal-regression'}};
 const res={setHeader(){},end(body){this.body=JSON.parse(body)}};await h(req,res);
 assert.equal(res.statusCode,200);assert.equal(res.body.cancelsAtPeriodEnd,true);assert.equal(res.body.cancellationAt,2000);
});

test('billing diagnostics deny ordinary users before reading Stripe',async()=>{
 let reads=0;const h=createAccountHandler({requireUser:async()=>({id:'ordinary'}),clients:()=>{reads++;throw Error('must not read')}});
 const req={method:'POST',headers:{host:'example.com',origin:'https://example.com'},body:{action:'billing-write-check'},socket:{remoteAddress:'billing-denial'}};
 const res={setHeader(){},end(body){this.body=JSON.parse(body)}};await h(req,res);
 assert.equal(res.statusCode,403);assert.equal(reads,0);
});

test('checkout requires terms confirmation before creating a billing record',async()=>{
 let calls=0;const h=createAccountHandler({requireUser:async()=>({id:'ordinary'}),publicConfig:()=>({checkoutEnabled:true}),clients:()=>{calls++;throw Error('must not create')}});
 const req={method:'POST',headers:{host:'example.com',origin:'https://example.com'},body:{action:'checkout'},socket:{remoteAddress:'terms-denial'}};
 const res={setHeader(){},end(body){this.body=JSON.parse(body)}};await h(req,res);
 assert.equal(res.statusCode,400);assert.equal(calls,0);
});

test('failed and pending subscriptions remain visible and block a new purchase',async()=>{
 const {membershipFor}=await import('../lib/membership.mjs');
 for(const status of ['past_due','unpaid','incomplete','paused','trialing','active']){
  const state=await membershipFor('cus',{subscriptions:{list:async()=>({data:[{status,latest_invoice:{status:'open'}}]})}},'p');
  assert.equal(state.active,false);assert.equal(state.purchaseBlocked,true);assert.equal(state.billingState,status==='active'?'payment_pending':status);
 }
 const ended=await membershipFor('cus',{subscriptions:{list:async()=>({data:[{status:'canceled'}]})}},'p');
 assert.equal(ended.billingState,'ended');assert.equal(ended.purchaseBlocked,false);
});
test('expired checkout creates a different retry key within the same hour',async()=>{
 let expiredId='cs_expired_one';const keys=[];
 const stripe={subscriptions:{list:async()=>({data:[]})},checkout:{sessions:{list:async({status})=>({data:status==='expired'?[{id:expiredId}]:[]}),create:async(p,o)=>{keys.push(o.idempotencyKey);return {url:'https://checkout.stripe.com/new'};}}}};
 await checkoutFor({id:'u'},'cus',stripe,'p');expiredId='cs_expired_two';await checkoutFor({id:'u'},'cus',stripe,'p');assert.notEqual(keys[0],keys[1]);
});
