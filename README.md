# BannerPilot MVP

Shopify embedded app for automatic ecommerce hero campaigns based on a commercial event calendar.

## Current vertical slice

- Shopify React Router embedded app foundation
- PostgreSQL + Prisma data model
- Brand onboarding
- Israel + global event calendar seed
- GPT Image 2 desktop and mobile visual generation
- Upload generated images to Shopify Files
- Campaign preview and scheduling
- App-data metafield runtime manifest
- Theme App Extension: `BannerPilot Hero`
- Storefront schedule runtime with App Proxy refresh
- Required public-app compliance webhook routes

## Architecture

`Merchant Admin -> BannerPilot app -> PostgreSQL -> GPT Image 2 -> Shopify Files -> Runtime manifest -> Theme App Extension`

The campaign schedule is written ahead of time to the app-data metafield. The storefront runtime selects the correct campaign by UTC time. The App Proxy is used as a refresh channel for last-minute changes.

## Requirements

- Node.js 20.19+ or compatible Node 22
- Shopify CLI
- PostgreSQL
- Shopify Partner / Dev Dashboard app
- Shopify development store with an Online Store 2.0 theme
- OpenAI API key with GPT Image 2 access

## Setup

1. Copy `.env.example` to `.env` and fill credentials.
2. Create a PostgreSQL database and set `DATABASE_URL`.
3. Run `npm install`.
4. Run `npm run db:generate`.
5. Run `npm run db:migrate`.
6. Run `npm run db:seed`.
7. Link/create the Shopify app with `shopify app config link` or initialize the project in the Shopify Dev Dashboard.
8. Replace the placeholder `client_id`, `application_url`, and redirect URLs in `shopify.app.toml` through Shopify CLI configuration.
9. Run `npm run dev` and install on a development store.
10. Complete Brand Profile onboarding.
11. Add `BannerPilot Hero` to the homepage via the provided Theme Editor deep link.
12. Create a campaign and generate Desktop + Mobile imagery with GPT Image 2.

## Important implementation notes

### GPT Image 2

The server uses `POST /v1/images/generations` with `model=gpt-image-2`. The API key never reaches the browser or Shopify theme.

The image contains no marketing text. Headline, subheadline and CTA are rendered as HTML in the theme block.

### Image sizes

MVP generation uses:

- Desktop: `1536x1024`
- Mobile: `1024x1536`

The theme crops responsively with `object-fit: cover`. A later image-processing step can introduce exact theme-specific hero ratios.

### Scheduling

A scheduled campaign is synced to an app-data metafield before its start time. Storefront JavaScript selects the active campaign based on `startAt` and `endAt`. No critical server job has to execute at the exact campaign start second.

### Shopify scopes

Initial scopes:

- `write_files`
- `write_app_proxy`

The MVP intentionally does not request access to customers, orders, products, discounts, or theme code.

## Next development milestones

1. Theme extension activation detection in Admin
2. Manual image upload in addition to GPT Image 2
4. Regenerate / edit visual flow
5. Product-image input for GPT Image 2 editing
6. Campaign overlap validation
7. History, cancel, restore and audit log UI
8. Automatic verification with browser rendering
9. Email notifications before upcoming events
10. Event relevance scoring by store category
