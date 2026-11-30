import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { createHash } from 'node:crypto';
import { GameError } from './game-service.mjs';
export const PROJECT_URL = 'https://fnsbgtemfbpdzhikxwed.supabase.co';
export const PUBLISHABLE_KEY = 'sb_publishable_9LemPTBHdI6xD9iVWW6Tog_FvCKgA8n';
export const DEFAULT_PRICE = 'price_1UhIk3D7QKbNO0N5UxbKi8kw';
export const PORTAL_CONFIGURATION = 'bpc_1UhIlfD7QKbNO0N5tivVSXSq';
export const SITE_URL = 'https://lateral-puzzle.vercel.app';
export function publicConfig(env = process.env) {
  return { supabaseUrl: PROJECT_URL, publishableKey: PUBLISHABLE_KEY,
    authEnabled: env.AUTH_ENABLED === 'true',
    checkoutEnabled: env.PAYMENTS_ENABLED === 'true' && Boolean(env.STRIPE_SECRET_KEY && env.SUPABASE_SECRET_KEY),
  };
}
export function bearer(req) {
  const match = /^Bearer ([A-Za-z0-9._-]+)$/.exec(req.headers.authorization || '');
  if (!match || match[1].length > 8000) throw new GameError(401, 'Sign in to your adult account first.');
  return match[1];
}
export async function requireUser(req, authClient) {
  const token = bearer(req);
  const auth = authClient || createClient(PROJECT_URL, PUBLISHABLE_KEY, { auth: { persistSession:false, autoRefreshToken:false } }).auth;
  const { data, error } = await auth.getUser(token);
  if (error || !data?.user?.id || !data.user.email_confirmed_at || data.user.is_anonymous) throw new GameError(401, 'Sign in again with a verified email address.');
  return data.user;
}
export function hasPaidAccess(subscription, priceId, now = Date.now()/1000) {
  return subscription?.status === 'active' && !subscription.pause_collection &&
    subscription.latest_invoice?.status === 'paid' &&
    subscription.items?.data?.some(item => item.price?.id === priceId && item.current_period_end > now) === true;
}
export function clients(env = process.env) {
  if (!env.STRIPE_SECRET_KEY || !env.SUPABASE_SECRET_KEY) throw new GameError(503, 'Membership setup is still in progress. Free samples remain available.');
  return { stripe: new Stripe(env.STRIPE_SECRET_KEY, {maxNetworkRetries:1,timeout:12000}),
    db: createClient(PROJECT_URL, env.SUPABASE_SECRET_KEY, {auth:{persistSession:false,autoRefreshToken:false}}),
    priceId: env.STRIPE_PRICE_ID || DEFAULT_PRICE };
}
export async function customerFor(user, db, stripe, create = false) {
  const {data, error} = await db.from('billing_customers').select('stripe_customer_id').eq('user_id',user.id).maybeSingle();
  if (error) throw new GameError(503,'Could not load your membership. Please try again.');
  if (data) {
    const customer = await stripe.customers.retrieve(data.stripe_customer_id);
    if (customer.deleted || customer.metadata?.user_id !== user.id) throw new GameError(403,'Membership record needs support. Please contact us.');
    return customer.id;
  }
  if (!create) return null;
  const idempotencyKey = createHash('sha256').update('lateral-customer:'+user.id).digest('hex');
  const customer = await stripe.customers.create({metadata:{user_id:user.id}}, {idempotencyKey});
  const {error:saveError} = await db.from('billing_customers').upsert({user_id:user.id,stripe_customer_id:customer.id},{onConflict:'user_id',ignoreDuplicates:true});
  if (saveError) throw new GameError(503,'Could not save your membership. Please try again.');
  return customerFor(user,db,stripe,false);
}
export async function membershipFor(customer, stripe, priceId) {
  if (!customer) return {active:false,subscription:null,billingState:'free',purchaseBlocked:false};
  const list = await stripe.subscriptions.list({customer,status:'all',limit:100,expand:['data.latest_invoice']});
  if (list.has_more) throw new GameError(503,'Please contact support to review your membership.');
  const subscription = list.data.find(s=>hasPaidAccess(s,priceId));
  const ongoing=list.data.find(s=>['active','trialing','past_due','unpaid','paused','incomplete'].includes(s.status));
  return {active:Boolean(subscription),subscription:subscription || null,
    billingState:subscription?'active':ongoing?(ongoing.status==='active'?'payment_pending':ongoing.status):list.data.length?'ended':'free',
    purchaseBlocked:Boolean(ongoing)};
}
export async function checkoutFor(user, customer, stripe, priceId, returnUrl = SITE_URL) {
  const state = await membershipFor(customer,stripe,priceId);
  if(state.active) throw new GameError(409,'You already have an active membership. Manage it from your account.');
  const subscriptions = await stripe.subscriptions.list({customer,status:'all',limit:100});
  if(subscriptions.has_more || subscriptions.data.some(s=>['active','trialing','past_due','unpaid','paused','incomplete'].includes(s.status))) throw new GameError(409,'A subscription already exists. Use Manage billing to update it instead of purchasing again.');
  const open = await stripe.checkout.sessions.list({customer,status:'open',limit:100});
  if(open.has_more) throw new GameError(429,'Too many checkout attempts. Please contact support.');
  const existing=open.data.find(s=>s.mode==='subscription' && s.metadata?.price_id===priceId && s.client_reference_id===user.id);
  if(existing) return {url:existing.url};
  // An expired checkout must not trap a customer in the same hourly idempotency key.
  const expired=await stripe.checkout.sessions.list({customer,status:'expired',limit:1});
  const idempotencyKey=createHash('sha256').update(`lateral-checkout:${customer}:${priceId}:${Math.floor(Date.now()/3600000)}:${expired.data[0]?.id || 'first'}`).digest('hex');
  const session=await stripe.checkout.sessions.create(checkoutParameters(user,customer,priceId,returnUrl),{idempotencyKey});
  return {url:session.url};
}

export function checkoutParameters(user,customer,priceId,returnUrl=SITE_URL){
 return {mode:'subscription',customer,client_reference_id:user.id,
  metadata:{price_id:priceId,offer_version:'2026-11-29'},subscription_data:{metadata:{user_id:user.id}},
  line_items:[{price:priceId,quantity:1}],allowed_payment_method_types:['card'],
  success_url:returnUrl+'/account?checkout=complete',cancel_url:returnUrl+'/account?checkout=cancelled'};
}
