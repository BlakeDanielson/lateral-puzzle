# Launch integration status — November 29, 2026

## Stripe
- Dedicated live account: acct_1UhIbqD7QKbNO0N5 (Lateral Puzzle).
- Activation submitted by owner. Cards pending Stripe review; dashboard estimates 2–3 days. Do not call live checkout tested or ready.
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
- SMTP test: Supabase sent owner invitation to blakejdanielson@gmail.com; Resend marked delivered (email ID 01a22a0f-8cba-7c3e-b864-a9dac4297c62). Completed browser sign-in still needs verification.
- AUTH_ENABLED=true configured for Production after successful delivery check; account page remains unlisted/noindex. PAYMENTS_ENABLED remains absent/false.

## Remaining
1. Account implementation deployed from a73d957. Verify next deployment picks up AUTH_ENABLED and complete browser sign-in test. Keep PAYMENTS_ENABLED off until billing checks pass.
2. Test email sign-in and owner-only progress access. Validate subscription creation/cancellation and access with sandbox credentials; Stripe review must clear before live paid enrollment.
3. Publish accurate privacy/terms before public paid enrollment; confirm support and data deletion workflow.
4. Confirm approved public mailing address for business outreach. No messages sent, no customers or revenue claimed.
