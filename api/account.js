import {send,bodyOf,checkRequest,failure,limitAi} from '../lib/http.mjs';
import {GameError} from '../lib/game-service.mjs';
import {isBillingAdmin,billingReadiness,billingWriteReadiness} from '../lib/billing-readiness.mjs';
import * as membership from '../lib/membership.mjs';
import {availableGuides} from '../data/session-guides.mjs';
export function createAccountHandler(overrides={}) {
 const {publicConfig,requireUser,clients,customerFor,membershipFor,checkoutFor,SITE_URL,PORTAL_CONFIGURATION}={...membership,...overrides};
 return async function handler(req,res){
 try{
  if(req.method==='GET')return send(res,200,publicConfig());
  checkRequest(req); limitAi(req);
  const input=await bodyOf(req);
  if(!['status','checkout','portal','guide','billing-check','billing-write-check'].includes(input?.action))throw new GameError(400,'Unknown account action.');
  const user=await requireUser(req);
  if(['billing-check','billing-write-check'].includes(input.action)){
   if(!isBillingAdmin(user))throw new GameError(403,'This check is available only to the account owner.');
   const {stripe,db,priceId}=clients();return send(res,200,input.action==='billing-check'?await billingReadiness(stripe):await billingWriteReadiness(user,db,stripe,priceId));
  }
  if(input.action==='checkout' && !publicConfig().checkoutEnabled)throw new GameError(503,'Paid enrollment is not open yet. Your account and free samples remain available.');
  if(input.action==='checkout' && input.termsAccepted!==true)throw new GameError(400,'Please confirm the monthly price, cancellation and refund terms.');
  const {db,stripe,priceId}=clients();
  const customer=await customerFor(user,db,stripe,input.action==='checkout');
  if(input.action==='checkout')return send(res,200,await checkoutFor(user,customer,stripe,priceId));
  if(input.action==='portal'){
   if(!customer)throw new GameError(404,'There is no billing account to manage yet.');
   const portal=await stripe.billingPortal.sessions.create({customer,configuration:PORTAL_CONFIGURATION,return_url:SITE_URL+'/account'});
   return send(res,200,{url:portal.url});
  }
  const membership=await membershipFor(customer,stripe,priceId);
  if(input.action==='guide'){
   if(!membership.active)throw new GameError(403,'An active paid membership is required for this guide.');
   const guide=availableGuides().find(g=>g.id===input.id);
   if(!guide)throw new GameError(404,'Guide not found.');
   return send(res,200,{guide});
  }
  return send(res,200,{email:user.email,canCheckBilling:isBillingAdmin(user),active:membership.active,billingState:membership.billingState || (membership.active?'active':'free'),purchaseBlocked:membership.purchaseBlocked===true,periodEnd:membership.subscription?.items.data.find(item=>item.price.id===priceId)?.current_period_end || null,hasBillingAccount:Boolean(customer),
   cancelsAtPeriodEnd:membership.subscription?.cancel_at_period_end===true || (Number.isFinite(membership.subscription?.cancel_at) && membership.subscription.items.data.some(item=>item.price.id===priceId && item.current_period_end===membership.subscription.cancel_at)),
   cancellationAt:membership.subscription?.cancel_at || null,
   guides:membership.active?availableGuides().map(({id,title,focus})=>({id,title,focus})):[]});
 }catch(error){overrides.onError?.(error);if(error instanceof GameError)failure(res,error);else send(res,503,{error:'Membership is temporarily unavailable. Please try again shortly.'});}
}

}
export default createAccountHandler();
