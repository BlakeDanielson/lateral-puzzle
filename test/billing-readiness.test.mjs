import test from 'node:test';
import assert from 'node:assert/strict';
import {isBillingAdmin,billingReadiness,billingWriteReadiness} from '../lib/billing-readiness.mjs';
test('admin access defaults denied and requires exact configured user id',()=>{
 assert.equal(isBillingAdmin({id:'u'},{}),false);assert.equal(isBillingAdmin({id:'u'},{BILLING_ADMIN_USER_ID:'v'}),false);assert.equal(isBillingAdmin({id:'u'},{BILLING_ADMIN_USER_ID:'u'}),true);
});
test('read diagnostics discard records and redact upstream errors',async()=>{
 const stripe={customers:{list:async()=>({data:[{email:'private@example.com'}]})},subscriptions:{list:async()=>{throw {type:'StripePermissionError',message:'secret detail'}}},invoices:{list:async()=>({})},checkout:{sessions:{list:async()=>({})}},billingPortal:{configurations:{retrieve:async()=>({livemode:true,active:true,features:{subscription_cancel:{enabled:true,mode:'at_period_end'}}})}}};
 const result=await billingReadiness(stripe);assert.equal(result.ok,false);assert.equal(result.checks.find(c=>c.name==='subscriptions').error,'Permission denied');assert.equal(JSON.stringify(result).includes('private@example.com'),false);assert.equal(JSON.stringify(result).includes('secret detail'),false);
});

function writeFixture({badPrice=false,expireFails=false}={}){
 const calls=[];const session={id:'cs_fixture',url:'https://checkout.stripe.com/private',status:'open',livemode:true,mode:'subscription',amount_total:badPrice?100:900,currency:'usd'};
 const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{stripe_customer_id:'cus_fixture'}})})})})};
 const stripe={customers:{retrieve:async()=>({id:'cus_fixture',metadata:{user_id:'owner'}})},checkout:{sessions:{create:async(p)=>{calls.push('create');assert.equal(p.client_reference_id,'owner');return session;},retrieve:async()=>session,expire:async()=>{calls.push('expire');if(expireFails)throw Error('private failure');return {...session,status:'expired'};}}},billingPortal:{sessions:{create:async(p)=>{calls.push('portal');return {livemode:true,configuration:p.configuration,url:'https://billing.stripe.com/private'};}}},subscriptions:{list:async()=>({data:[]})}};
 return {db,stripe,calls};
}
test('write probe expires checkout and returns no payable URLs',async()=>{
 const f=writeFixture();const r=await billingWriteReadiness({id:'owner'},f.db,f.stripe,'price');
 assert.equal(r.ok,true);assert.deepEqual(f.calls,['create','expire','portal']);assert.equal(JSON.stringify(r).includes('/private'),false);
});
test('write probe still expires checkout when price validation fails',async()=>{
 const f=writeFixture({badPrice:true});const r=await billingWriteReadiness({id:'owner'},f.db,f.stripe,'price');
 assert.equal(r.ok,false);assert.deepEqual(f.calls,['create','expire']);assert.equal(r.checks.find(c=>c.name==='checkout_expired').ok,true);
});
test('failed expiration is surfaced and prevents further writes',async()=>{
 const f=writeFixture({expireFails:true});const r=await billingWriteReadiness({id:'owner'},f.db,f.stripe,'price');
 assert.equal(r.ok,false);assert.equal(r.checks.find(c=>c.name==='checkout_expired').ok,false);assert.equal(f.calls.includes('portal'),false);assert.equal(JSON.stringify(r).includes('private failure'),false);
});
