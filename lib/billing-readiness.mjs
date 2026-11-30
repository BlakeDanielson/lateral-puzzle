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
  ['live_portal_configuration',async()=>{const c=await stripe.billingPortal.configurations.retrieve('bpc_1UhIlfD7QKbNO0N5tivVSXSq');if(c.livemode!==true || !c.active || !c.features?.subscription_cancel?.enabled || c.features.subscription_cancel.mode!=='at_period_end')throw Error('Portal configuration mismatch');}],
 ];
 const checks=await Promise.all(probes.map(async([name,read])=>{try{await read();return {name,ok:true};}catch(e){return {name,ok:false,error:e.type==='StripePermissionError'?'Permission denied':e.type==='StripeAuthenticationError'?'Invalid credential':'Read check failed'};}}));
 return {checkedAt:new Date().toISOString(),ok:checks.every(c=>c.ok),checks,scope:'Read-only checks. No checkout, charge or subscription was created. Write permissions are not tested.'};
}
