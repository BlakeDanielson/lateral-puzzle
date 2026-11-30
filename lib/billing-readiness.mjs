import {customerFor,checkoutParameters,PORTAL_CONFIGURATION,SITE_URL} from './membership.mjs';
import {createHash} from 'node:crypto';
// Owner-only, read-only production diagnostics. Never returns Stripe records or secrets.
export function isBillingAdmin(user,env=process.env){
 return Boolean(env.BILLING_ADMIN_USER_ID && user?.id===env.BILLING_ADMIN_USER_ID);
}
export async function billingReadiness(stripe){
 const probes=[
  ['customers',()=>stripe.customers.list({limit:1})],
  ['subscriptions',()=>stripe.subscriptions.list({limit:1,status:'all',expand:['data.latest_invoice']})],
  ['invoices',()=>stripe.invoices.list({limit:1})],
  ['checkout_sessions',()=>stripe.checkout.sessions.list({limit:1})],
  ['live_portal_configuration',async()=>{const c=await stripe.billingPortal.configurations.retrieve(PORTAL_CONFIGURATION);if(c.livemode!==true || !c.active || !c.features?.subscription_cancel?.enabled || c.features.subscription_cancel.mode!=='at_period_end')throw Error('Portal configuration mismatch');}],
 ];
 const checks=await Promise.all(probes.map(async([name,read])=>{try{await read();return {name,ok:true};}catch(e){return {name,ok:false,error:e.type==='StripePermissionError'?'Permission denied':e.type==='StripeAuthenticationError'?'Invalid credential':'Read check failed'};}}));
 return {checkedAt:new Date().toISOString(),ok:checks.every(c=>c.ok),checks,scope:'Read-only checks. No checkout, charge or subscription was created. Write permissions are not tested.'};
}

// Owner-only controlled write probe: never returns a payable URL or submits payment.
export async function billingWriteReadiness(user,db,stripe,priceId){
 const checks=[];let session;
 const check=async(name,fn)=>{try{const value=await fn();checks.push({name,ok:true});return value;}catch(e){checks.push({name,ok:false,error:e.type==='StripePermissionError'?'Permission denied':'Write check failed'});throw e;}};
 try{
  const customer=await check('customer_mapping',()=>customerFor(user,db,stripe,true));
  const params=checkoutParameters(user,customer,priceId);
  params.metadata.launch_check='true';
  // One probe per hour; fixed expiration within the bucket keeps retries idempotent.
  const bucket=Math.floor(Date.now()/3600000);
  params.expires_at=(bucket+1)*3600+1800;
  session=await check('checkout_create',()=>stripe.checkout.sessions.create(params,{idempotencyKey:createHash('sha256').update(`lateral-write-check:${user.id}:${bucket}`).digest('hex')}));
  await check('live_checkout_price',async()=>{if(!session.livemode || session.mode!=='subscription' || session.amount_total!==900 || session.currency!=='usd')throw Error('Unexpected checkout');});
 }catch{}finally{
  if(session?.id)await check('checkout_expired',async()=>{
   const current=await stripe.checkout.sessions.retrieve(session.id);
   const ended=current.status==='open'?await stripe.checkout.sessions.expire(session.id):current;
   if(ended.status!=='expired' || ended.subscription || ended.payment_intent)throw Error('Checkout not safely expired');
  }).catch(()=>{});
 }
 if(checks.every(c=>c.ok)){
  try{
   const customer=await customerFor(user,db,stripe,false);
   await check('portal_create',async()=>{const p=await stripe.billingPortal.sessions.create({customer,configuration:PORTAL_CONFIGURATION,return_url:SITE_URL+'/account'});if(!p.livemode || p.configuration!==PORTAL_CONFIGURATION)throw Error('Unexpected portal');});
   await check('no_subscription_created',async()=>{const subs=await stripe.subscriptions.list({customer,status:'all',limit:1});if(subs.data.length)throw Error('Subscription exists');});
  }catch{}
 }
 return {checkedAt:new Date().toISOString(),ok:checks.every(c=>c.ok),checks,scope:'Creates an owner billing record, expires a checkout and checks portal creation. No payment is submitted. If checkout_expired fails, review Stripe before continuing.'};
}
