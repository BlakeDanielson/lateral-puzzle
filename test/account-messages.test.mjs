import test from 'node:test';
import assert from 'node:assert/strict';
import {membershipMessage,checkoutNotice} from '../client/account-messages.mjs';
test('checkout success query never grants or claims unverified paid access',()=>{
 assert.match(checkoutNotice({active:false},'complete'),/not confirmed/);
 assert.match(checkoutNotice({active:true},'complete'),/Payment confirmed/);
 assert.equal(checkoutNotice({active:false},null),'');
});
test('billing problems direct customers to recovery rather than calling them free',()=>{
 for(const billingState of ['past_due','unpaid','incomplete','paused','payment_pending','trialing']){
  const message=membershipMessage({active:false,billingState});assert.doesNotMatch(message,/free account/);assert.match(message,/billing|support/i);
 }
 assert.match(membershipMessage({active:true,cancelsAtPeriodEnd:true,periodEnd:1900000000}),/will not renew/);
});
