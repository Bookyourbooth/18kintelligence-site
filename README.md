# 18K Intelligence website

Personal brand site: free 30-minute calls booked through Cal.com, the free Starter Kit and weekly email, digital
products sold through Stripe, and the 18K Club (`/club`). Next.js 16 (App Router) · React 19 · TypeScript. Node 22 (`.nvmrc`).

## What it does

- **Email signups** (`POST /api/subscribe`): the Starter Kit forms in Learn, the story and the footer (`source` kit),
  and the "On the way" list (`source` early).
  Each sends its own email through Resend and saves the contact to the "18K Intelligence list" segment with a `source`.
  Resend is shared with bybhub and 4angles, and one unsubscribe covers all three, so a contact who's already there
  joins the list but keeps their unsubscribe and their first `source` (`upsertContact` in `src/lib/server.ts`).
- **The packs section** (`#learn`, `src/components/skill-list.tsx`): four headings that open like dropdowns, Build with AI,
  Marketing, Content and Sales. A link to a pack (`#content-os`) opens its heading and goes to it.
  Every free pack, drop and product in `src/content.ts` names its heading (`skill`).
- **Products** (`src/content.ts`): name, copy, price and a `live` switch. A product only sells when `live: true`
  and its `ACCESS_URL_<SLUG>` is set; until then the card says "Coming soon" and points to the list.
- **Checkout** (`POST /api/checkout`): Stripe Checkout with the price taken from `content.ts` on the server.
- **Delivery** (`POST /api/stripe/webhook`): on payment, emails the buyer their access link, saves them as a
  customer and emails you a sale notification. The signature check uses `STRIPE_WEBHOOK_SECRET`.
- **Free calls**: the booking card opens the free 30-minute Cal.com event (`site.call.url` in `content.ts`) in a sheet
  on the page, with the chosen answer as notes. Without script it opens Cal.com in a new tab.
- **Proof sections**: stats, videos and testimonials stay hidden until you add real ones to `content.ts`.
- **Instagram DM pages** (`/growth`, `/system`, `/edit`, `/prompt`, `/learn`, `/win`, `/shotlist`, `/roadmap`, `/content`, `/setup`, `/app`, `/launch`, plus `/win/rules`): see below.

## Instagram DM pages

The auto-reply app (`Bookyourbooth/ig-autoreply`) DMs these exact addresses, so the slugs never change. Each page is
one form (`POST /api/funnel`): the pack shows on the page and goes by email, then one next step. /win is a
competition application with its rules at /win/rules.

- **Content** lives in `src/funnels.ts`. Anything not supplied yet is a dashed "TO ADD" box on the page, and
  `gaps(slug)` lists what a page still needs. Switch a keyword on only when its page has none left.
- **Who joins what**: learners (system, edit, prompt, learn, shotlist, roadmap, content, setup, app, launch) join the "18K Intelligence list". Business owners
  (growth) don't; you get an email with their details instead. /win applicants are only saved in Resend if they tick
  the box for emails; every application is emailed to you. `source` is the page they first came from.
- **`OWNER_EMAIL`** must be set: growth leads, applications and "send this by hand" notes go there. If it's missing
  or that email fails, the sign-up is written to the server log so it isn't lost.
- **UTM tags** in the DM link are read when the form is sent and go in your email. To keep them (and business name,
  Instagram and website) on the contact, add those fields in Resend and list them in `CONTACT_FIELDS`.
- **Segments** per page and audience are ready in `SEGMENTS`, empty until they exist in Resend (the current plan
  allows 3 and all 3 are used).
- The current Resend plan sends 100 emails a day and 3,000 a month across bybhub, 4angles and 18K. A sign-up uses one or two.

## Run locally

```bash
nvm use
npm install
cp .env.example .env.local   # fill in the values
npm run dev
```

## Deploy on Hostinger

1. hPanel → Websites → Add website → Node.js app → import from GitHub, and pick `Bookyourbooth/18kintelligence-site` (branch `main`).
2. Node version: **22**. Build command: `npm run build`. Start command: `npm start`.
3. Add every variable from `.env.example` in the app's environment settings, then deploy.
   Every push to `main` redeploys.
4. Connect `18kintelligence.com`. Keep DNS at GoDaddy and add the A/CNAME records Hostinger shows.
   Don't switch the domain's nameservers to Hostinger without first copying the four Resend
   records (`resend._domainkey`, `send` MX and TXT, `rsend`) across, or email stops sending.

`next.config.ts` runs Turbopack's plugin work on threads, because Hostinger's build host kills the
child processes it would otherwise spawn. Don't remove it.

## Stripe

1. Start in test mode: `STRIPE_SECRET_KEY=sk_test_…`.
2. Developers → Webhooks → Add endpoint: `https://<your-domain>/api/stripe/webhook`,
   events `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
3. Set a product's final price and `live: true` in `src/content.ts`, set its `ACCESS_URL_…`, push.
4. Buy it with card `4242 4242 4242 4242` and check the access email arrives. Then repeat steps 1–2 with live keys.


## The 18K Club

`/club` is where people join the monthly membership. Prices, places and session dates are in `src/club.ts`; payments and
emails are in `src/lib/club.ts`; the terms are `/club/terms`.

While people can join (`clubOpen()`), the home page leads with it: a row above the booking card, its own section with the
next dates, and the first link in the menu. All three send people to `/club`.

- **Joining is by request for now** (`payments: false` in `src/club.ts`). The form asks for an email, a Telegram name and who
  invited them, sends the person what happens next and the January dates, tells Kwame, and saves the email to the list. He
  matches the Telegram name to the group's join requests and lets people in by hand. The Telegram name is only in his email. Nothing on the page asks for a card, and Kwame sorts payment with
  each member himself. Founding places aren't counted while it's off, so keep count by hand.
- **It's free for now, with prices off the site** (`showPrices: false` in `src/club.ts`). The pages and the welcome email
  say `freeNote` and `feeNote` instead. The older DM pages (`src/funnels.ts`) and their email say "free for now" in their own
  words, so change those by hand when that ends. Set it to `true` to show prices again on the home page, `/club` and the terms. They always show when `payments` is on.
- **Telegram link:** set `ACCESS_URL_18K_CLUB` to the group's invite link. The page shows it as soon as someone signs up and
  the welcome email carries it too, because emails end up in junk. Only use a link that needs admin approval, since anyone who
  fills in the form sees it. Until it's set, the email says Kwame will send the link himself.
- **Taking cards on the page:** set `payments: true`, `ACCESS_URL_18K_CLUB` and `BUSINESS_ADDRESS` (UK sellers have to give
  one, and the terms show it), then do the webhook step under Leavers. The rest of this list is about that mode.
- **Prices** are made in Stripe the first time each one is used, so there's nothing to set up there. Changing a price in
  `src/club.ts` makes a new one and leaves existing members on theirs.
- **Places:** the first 30 who pay get the founding price, counted in Stripe. People who leave still count.
- **One to one:** not sold on the site. `/club` sends people to the free call, and Kwame agrees it with each person there. Keep
  its price, its terms and what it comes with off the site and out of this repo: the repo is public.
- **Cancelling:** `/club/manage` sends members to Stripe's own page, set up on first use.
- **Leavers:** add `customer.subscription.deleted` to the webhook's events in Stripe to get the "take them out of the
  group" email. Without it, check Stripe for cancelled members by hand.
- **Dates:** each session leaves the page when it ends. Add the next month's before the last one goes.

## Cal.com

The free 30-minute event's link lives in `site.call.url` in `src/content.ts`. 4anglesagency.com uses the same
event, so change its Cal.com description together with the copy here. Keep it free: no price on the card.

## Meta Pixel

Set `NEXT_PUBLIC_META_PIXEL_ID` to the "18K Intelligence website" dataset ID from Events Manager, then
redeploy: the value is read when the site is built. Until it's set there's no Pixel, no cookie question
and no Meta wording in the privacy policy (`src/lib/meta-pixel.ts`).

- Nothing loads until the visitor presses Accept. Decline, or "Cookie settings" in the footer, turns it off again.
  A yes given before 5 Nov 2026 (cookie value `accepted`) no longer counts, so those visitors are asked again.
- Meta gets a PageView for each page, one Lead per visit when an email reaches the list, named after the form,
  and an InitiateCheckout when someone presses Buy now. The Lead carries the email address, scrambled (SHA-256)
  in the browser first (`src/lib/meta-match.ts`). "Automatic website matching" is on for this dataset in
  Events Manager, so Meta's code takes it from the form the same way.
- It never runs on `/thanks`, because Stripe's return address there carries the checkout session.
- Each event is also sent from the server through Meta's Conversions API (`src/app/api/meta-events`), so it
  still counts when a browser blocks Meta's script. A sale is sent from the server alone: `/api/checkout`
  keeps an event id, Meta's cookies, IP and browser in the Checkout session's metadata for a buyer who said
  yes, and the webhook sends a Purchase with the amount and the scrambled email, name and country once it's paid.
- All of the server side needs `META_CONVERSIONS_API_TOKEN`: in Events Manager, open the dataset's Settings,
  then "Generate access token" under Conversions API. It's a secret, so never in a `NEXT_PUBLIC_` variable.
  Without it, nothing is sent from the server and nothing extra is kept in Stripe.
- To check it end to end, open any page with `?meta_test=TEST12345`, using the code shown in Events Manager's
  Test events tab: that visit's server copies show up there.
- The privacy policy says all of this. Change one, change the other.
