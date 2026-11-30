# Platform sales-readiness review

Reviewed November 29, 2026 (America/Phoenix). Audience: independent enrichment tutors and small-group club leaders; adult-operated pilot.

## Verdict

The product has a working small-pilot sales path, not a fully operated or validated education business. This review found and fixed missing discovery pages, navigation gaps, unclear billing states and checkout recovery. Keep acquisition personal and limited while validating repeat use, fulfillment and support. Do not describe the product as school-certified, clinically validated, fully accessibility-compliant or proven to improve learning.

## Customer page inventory

| Customer need | Route | Review result |
| --- | --- | --- |
| Understand the offer and try a session | /for-facilitators | Existing; clear audience and free samples. Added visible pricing and account navigation. |
| Compare free vs paid | /pricing | Added. $9 USD monthly, exact inclusions, recurring billing, delivery, cancellation, refund summary and buying FAQs. |
| Learn how to lead a session | /how-it-works | Added. Private preparation, shared-screen play, hints, reflection and first-session links. |
| Know who operates the product | /about | Added. Blake Danielson, honest pilot scope and direct contact; no invented testimonials or results. |
| Try the core product | / | Existing 50-puzzle game and both themes. Added account, pricing, help and policy links; removed design-study promotion. |
| See the actual guide format | /session-empty-parcel, /session-airlock, /session-safe-crash | Existing full free guides; standardized navigation and metadata. |
| Sign in and access purchases | /account | Existing verified-email auth. Added purchase context, member onboarding and checkout return instructions. |
| Manage billing and cancel | /account → Stripe portal | Existing server-authenticated portal; live no-charge creation/opening verified in prior launch work. Pinned portal configuration. |
| Understand failures or pending payment | /account | Fixed. Pending, incomplete, overdue, unpaid, paused and ended subscriptions no longer masquerade as a free account. Ongoing subscriptions suppress duplicate-purchase prompts. |
| Use purchased guides | /account | Added explicit matching-puzzle link (separate tab), print/save-as-PDF control, spoiler reminder and keyboard focus on opened guide. |
| Find human help | /support | Existing email support, sign-in help, refund, progress and account-deletion instructions. Reachable from all principal pages. |
| Read privacy practices | /privacy | Existing accurate provider/data summary. Now reachable from the game, including mobile. |
| Read delivery, cancellation and refunds | /terms | Existing $9 recurring offer, delivery dates, cancellation and seven-day refund window. Clear links before purchase. |
| Recover from a bad link | 404.html | Added branded recovery page and local-server 404 handling; deployed Vercel fallback verified with HTTP 404. |

A standalone FAQ, refunds page and contact page are not necessary duplicates: buying FAQs live on pricing, refunds in terms/support, and direct email contact in every customer footer.

## Important fixes

1. The game's footer previously advertised design studies instead of support and policies. Its mobile CSS hid every footer link. Replaced the destination set and corrected mobile visibility.
2. Pricing and account access were buried low in the facilitator page. Added consistent primary navigation, a dedicated comparison page and a hero pricing link.
3. A failed or pending subscription was reported as a free account even while the server blocked another checkout. Added distinct server billing states, recovery copy and purchase blocking in the UI.
4. Checkout return parameters had no meaningful follow-up. Added explicit confirmed/pending/cancelled messages. Only server-verified active paid access can show payment confirmation; query parameters alone never unlock content.
5. An expired Checkout session could be returned by the hourly idempotency key. The latest expired-session identity now participates in the key, allowing a new attempt while retaining concurrent-request deduplication.
6. Member guides lacked direct play/print actions and a clear first-use path. Added them without showing paid content to free users.
7. Added titles/descriptions/canonical and social text metadata on customer pages, a favicon, sitemap and robots file. Account and obsolete design routes are not search landing pages. These files are discovery hints, not access controls.
8. Added skip links, visible keyboard focus, wrapping navigation, reduced-motion rules and narrower-screen typography. Customer-page text contrast measured at 5.97:1 or greater for sampled normal text pairs.

## Verification and limits

- 31 automated tests passed, covering subscription eligibility, duplicate prevention, customer binding, unauthorized guide/diagnostic access, release timing, purchase consent, failed billing presentation and checkout retry behavior.
- Local and production crawls: 12 customer pages, 22 internal resources each, no broken internal destinations or anchors; one h1/title per page; recovery route returns HTTP 404.
- Browser review: desktop pricing layout; mobile pricing at 390 px; account and game at 320 px without horizontal overflow. Inspected actual page screenshots and DOM. Game help modal closes with Escape and returns focus to its trigger.
- Core body/notice/button text contrast samples: 10.92:1, 5.97:1, 11.83:1 and 9.35:1. This is a focused accessibility review, not full WCAG certification or a screen-reader test.
- Prior launch evidence: sandbox payment/guide access/duplicate prevention/cancellation/expiry/failed initial payment passed. Live customer mapping, $9 checkout creation, expiration and portal creation/opening passed without a real payment.
- This review does not claim a live paid purchase, bank payout or refund was executed. Do not create a real charge just to make a test checklist look complete.
- No new sign-in email was sent during this review. Earlier production sign-in was verified; live authenticated account state was verified again after deployment.

## Remaining work, ordered by impact

| Priority | Gap | Required next action |
| --- | --- | --- |
| High: ongoing service | January and subsequent monthly guide obligations are not authored automatically. December's four-guide release is ready and date-gated. | Blake owns fulfillment between agent sessions. Prepare and review each new pack before its promised monthly date; maintain a release calendar. |
| High: operations | Refunds and account deletion are manual; refunding alone does not cancel a subscription or revoke access. | Follow the support runbook: verify owner, cancel renewal/access appropriately, issue refund, verify both outcomes. Test this operational procedure in sandbox before scaling. |
| High: measurement | No real facilitator trials, testimonials, repeat-use evidence or sales conversion data. | Observe 3–5 sessions, record adult feedback and second-session use, then invite a small paid cohort. Do not invent social proof. |
| Medium: billing reliability | Membership access checks Stripe on demand. No webhook-driven local entitlement mirror, refund/dispute automation or lifecycle email integration. | Add verified, idempotent webhook processing and monitoring when scaling. Current access fails closed during provider errors; support remains important. |
| Medium: trust | Vercel subdomain, Gmail support, no dedicated product domain; working name may overlap another game. | Decide brand/domain before buying ads. Use the domain for public identity and support after verification. |
| Medium: outreach | No confirmed public postal business address or second support contact method. | Obtain a business-safe address before outbound commercial email; do not infer or publish a home address. Consider another support channel as demand grows. |
| Medium: operating controls | Best-effort in-memory API throttling, no durable per-account AI budget, no alerting/conversion dashboard. | Add durable cost/abuse limits and basic operational monitoring before broad traffic. Do not advertise unlimited AI. |
| Medium: merchant settings | Receipt-email settings, statement descriptor and payout settlement have not been reverified in this review. Tax setup remains off by owner choice. | Review merchant settings and appropriate tax/business obligations before expanding jurisdictions; not certified by this audit. |
| Low: polish | Social previews have text metadata but no dedicated share image. No full browser/device/screen-reader matrix. | Add branded share artwork and broaden accessibility/device testing after first-user feedback. |

## Reference checks

Reviewed against Stripe's [website checklist](https://docs.stripe.com/get-started/checklist/website) for understandable product descriptions, currency, contact, fulfillment and privacy information. This is a product/engineering review, not a legal opinion or a claim that every card-network requirement is satisfied.

Stripe documents [Checkout expiration](https://docs.stripe.com/api/checkout/sessions/expire) and explicit [portal configuration selection](https://docs.stripe.com/api/customer_portal/sessions/create); the implementation uses these to avoid leaving test checkouts payable and to preserve verified cancellation settings.

## Production verification

- Application commit cf15302 deployed READY to the production alias; build took approximately 11.5 seconds.
- Public account configuration confirms authEnabled=true and checkoutEnabled=true.
- Unauthenticated guide, billing-check and billing-write-check requests each return 401.
- Browser verified live pricing, authenticated free-account state and narrow-screen purchase disclosures. Visiting the checkout-complete return URL without a paid subscription correctly says access is not confirmed; it does not unlock guides.
- Live AI smoke check on empty-parcel: “Did she order the padded box itself?” returned Yes. One question was saved in the owner's browser puzzle progress; no payment was created.
- Mobile game footer links are visible after the CSS correction; the how-it-works skip link moves focus to main content. No horizontal overflow found in the tested 320/390 px layouts.
- New paid guide controls were reviewed in code; they were not exercised under a live paid account, and print-to-PDF output was not independently inspected in this review.
