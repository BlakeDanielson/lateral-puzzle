# Launch integration status — November 29, 2026

## Stripe
- Dedicated live account: acct_1UhIbqD7QKbNO0N5 (Lateral Puzzle).
- Latest account-status dashboard check on November 29: no active tasks; Payments and Payouts Active. Cartes Bancaires and Scalapay remain Paused. Live checkout itself is still disabled and untested.
- Product: prod_VikELOYNwFsGq3. Price: price_1UhIk3D7QKbNO0N5UxbKi8kw ($9 USD monthly).
- Portal configuration: bpc_1UhIlfD7QKbNO0N5tivVSXSq.
- Portal login: https://billing.stripe.com/p/login/28EcN4dQIdavgzm78U8IU00
- Cancellation enabled at period end; survey disabled. No retention offer. Portal return is /for-facilitators.
- Tax calculation remains off by explicit owner choice. Radar Lite included. Climate off.
- Restricted production key configured. Selected Customers, Checkout Sessions, Customer Portal write; Subscriptions and Invoices read. No payouts/refunds. Key created by owner and confirmed saved as Sensitive Production STRIPE_SECRET_KEY in Vercel. User explicitly authorized direct transfer to Vercel Production STRIPE_SECRET_KEY Sensitive.
- Payment Link editor open but no link created. Prefer authenticated server-created Checkout session for mapping subscriptions to accounts.

## Supabase
- Owner selected organization “vercel projects”. Dedicated project fnsbgtemfbpdzhikxwed, us-east-1, ACTIVE_HEALTHY.
- public.puzzle_progress: user_id UUID references auth.users ON DELETE CASCADE, puzzle_id text <=100, state JSON object <=32000 bytes, updated_at timestamp, composite primary key. RLS owner-only select/insert/update/delete; UPDATE has USING and WITH CHECK. Authenticated grants only, no anonymous access.
- public.billing_customers: user_id UUID primary key references auth.users ON DELETE CASCADE, unique stripe_customer_id text, created_at timestamp. RLS enabled; no client grants or policies, service_role only. Advisor INFO about no policy is intentional default deny for this server-only table.
- SQL verified anonymous billing SELECT and authenticated billing INSERT are false.
- Owner test account invited through Supabase on November 29. No real billing records inserted. Paid enrollment remains disabled pending billing tests and activation.
- SDKs pinned: supabase-js 2.119.2, stripe 23.2.0, esbuild 0.28.2.
- Production email sign-in requires custom SMTP; Supabase default email service only sends to project team addresses. Do not disable email verification to work around this. Need sending domain/provider setup before public signup.

## Email setup
- Resend domain send.blakemakesthings.com verified. Owner approved a dedicated sending-only key limited to that domain, stored in Supabase SMTP; no credential in this repository.
- Sender: Lateral Puzzle <puzzles@send.blakemakesthings.com>. SMTP smtp.resend.com:465, username resend. Supabase showed Successfully updated settings and stored password hidden.
- Site URL and exact redirect allowlist: https://lateral-puzzle.vercel.app/account.
- Owner approved transfer of the project's existing server secret to Vercel Production only. SUPABASE_SECRET_KEY saved as Sensitive; UI confirmed success. New deployment required.
- SMTP test: Supabase sent owner invitation to blakejdanielson@gmail.com; Resend marked delivered (email ID 01a22a0f-8cba-7c3e-b864-a9dac4297c62). Completed browser sign-in verified: production /account displayed the owner email and “You have a free account.” Refresh membership also succeeded.
- AUTH_ENABLED=true configured for Production after successful delivery check; account page remains unlisted/noindex. PAYMENTS_ENABLED remains absent/false.

## Remaining
1. Production deployment 593329c is READY, AUTH_ENABLED=true and checkoutEnabled=false verified. Owner email-link sign-in and authenticated membership status succeeded. Keep PAYMENTS_ENABLED off until billing checks pass.
2. Test owner-only progress access. Sandbox checkout, guide access, duplicate protection, portal cancellation, simulated expiry and failed initial payment passed. Live restricted-key read checks passed; live write operations and production customer mapping still need verification before paid enrollment. Stripe reports Payments and Payouts Active.
3. Publish accurate privacy/terms before public paid enrollment; confirm support and data deletion workflow.
4. Confirm approved public mailing address for business outreach. No messages sent, no customers or revenue claimed.

## Stripe sandbox verification — November 29, 2026 (America/Phoenix)
- Isolated account acct_1UhH8XDrM2tCG6RD. Existing test key used only in loopback runner memory with explicit owner approval; no key committed or transferred to production.
- Real hosted Checkout completed with Stripe test card; $9 simulated monthly subscription. Actual account handler recognized payment, served a member guide, rejected free access and blocked duplicate purchase.
- Customer portal cancelled the test subscription at period end. Access remained available and cancellation status now reflects Stripe's cancel_at timestamp.
- Separate test clock advanced past a cancelled subscription's billing period: status canceled, access denied. Failed initial-payment fixture was incomplete and did not grant access; fixture then cancelled.
- Fixed checkout create parameter removed by current Stripe API: payment_method_types -> allowed_payment_method_types. Added cancellation timestamp response and UI display.
- Sandbox default portal had a cancellation survey enabled; live configuration previously has it disabled. Testing did not alter the live portal.
- Test account mappings and identity are isolated in-memory fixtures. This verifies Stripe behavior through app handlers, not production Supabase mapping writes or production restricted-key permissions. Live payments remain disabled.
- Raw results preserve the earlier cancellation-status failure followed by its successful retest. See stripe-sandbox-results.json; latest result per named check is authoritative.

## Launch readiness follow-up
- Transactional RLS test passed using two temporary auth users: owner update allowed; cross-user read/update/delete/insert/ownership-transfer denied; browser billing SELECT denied. Entire transaction rolled back, leaving no QA records.
- Stripe production key scope visually verified unchanged: Customers/Checkout Sessions/Customer Portal Write; Subscriptions/Invoices Read; remaining scopes None. This is scope inspection, not a live API invocation test.
- Added privacy notice, early-pilot terms, support/account-deletion instructions, and cloud-progress JSON download. Paid terms/refund policy must be finalized before opening paid enrollment.

## Production billing read verification — November 29, 2026
- Production deployment c712ccb is READY at https://lateral-puzzle.vercel.app (Vercel build approximately 11 seconds).
- Signed-in owner ran the deployed Check billing connection tool: Customers, Subscriptions (expanded latest invoice), Invoices, Checkout Sessions and live portal configuration all PASS.
- Portal check confirms live mode, active configuration and cancellation at period end.
- Diagnostic access is restricted server-side to the configured owner user ID. Results contain pass/fail labels only, not customer records or credentials. All 22 local tests passed before deployment, including unauthorized-access denial and sanitized output.
- No live checkout, customer, charge or subscription was created. Write permissions and production customer mapping are not validated by these read checks. Paid enrollment remains disabled.
- Next launch work: verify live customer/checkout/portal creation without a payment, finalize paid offer/refund terms, then complete the paid-enrollment release checklist.

## Production write verification and paid release — November 29, 2026
- Deployment 5a80b92 READY. Owner-only live probe passed customer mapping, checkout creation, $9 USD live price, checkout expiration, portal creation and absence of subscriptions.
- Browser opened the actual live billing portal and returned to the account. No payment method, invoice history or subscription was present. No payment submitted; the live owner billing mapping now exists intentionally.
- Portal sessions now specify the verified configuration instead of relying on Stripe defaults.
- Paid release includes clear $9 monthly renewal, cancellation online, seven-day refund requests for any charge, and four guides on each calendar month's first day. December's four guides are authored and scheduled for December 1 at midnight Phoenix.
- Next content obligation: prepare January 1, 2027's four-guide release. Blake owns fulfillment and support between agent sessions. No scheduled agent task was created or assumed.
- Local validation includes release-boundary tests and terms acknowledgement before billing writes. Payment completion itself remains sandbox-tested only; live testing did not move money.
