import test from 'node:test';
import assert from 'node:assert/strict';
import {isBillingAdmin,billingReadiness} from '../lib/billing-readiness.mjs';
test('admin access defaults denied and requires exact configured user id',()=>{
 assert.equal(isBillingAdmin({id:'u'},{}),false);assert.equal(isBillingAdmin({id:'u'},{BILLING_ADMIN_USER_ID:'v'}),false);assert.equal(isBillingAdmin({id:'u'},{BILLING_ADMIN_USER_ID:'u'}),true);
});
test('read diagnostics discard records and redact upstream errors',async()=>{
 const stripe={customers:{list:async()=>({data:[{email:'private@example.com'}]})},subscriptions:{list:async()=>{throw {type:'StripePermissionError',message:'secret detail'}}},invoices:{list:async()=>({})},checkout:{sessions:{list:async()=>({})}},billingPortal:{configurations:{retrieve:async()=>({livemode:true,active:true,features:{subscription_cancel:{enabled:true,mode:'at_period_end'}}})}}};
 const result=await billingReadiness(stripe);assert.equal(result.ok,false);assert.equal(result.checks.find(c=>c.name==='subscriptions').error,'Permission denied');assert.equal(JSON.stringify(result).includes('private@example.com'),false);assert.equal(JSON.stringify(result).includes('secret detail'),false);
});
