# Blueprint 3D Website

## Purpose and stack

The public Blueprint 3D Studios site and its management dashboard are a React,
TypeScript, and Vite application in `src/` at the repository root. Public routes include the home,
product catalog and product details, quote configurator, modeling request,
showcase, bilingual blog index and article details, and contact pages. Management routes cover orders, products, filaments,
gallery, bilingual articles, customers, modeling requests, and analytics. The public header links to the showcase gallery and blog. The showcase displays only API-backed projects and has localized loading, error, and empty states without sample fallbacks. Cards display the image, title, and description without print settings, category badges, or filters.
The site header uses the supplied wordmark image with a separate “3D” title to its left, plus a blue-and-orange cursor mark rendered as thick FDM-printed plastic with pronounced filament ridges and visible layered sidewalls. Brand assets are served from `public/brand/`. The favicon uses the supplied white pointer-pencil SVG geometry on a blue background, with the SVG as the primary icon and a matching PNG fallback.
Headings use the site's Hebrew-capable Rubik face with Assistant fallback. Accent text uses solid colors, and interface motion uses smooth ease-out timing; the header's active navigation marker animates with transforms.
Gallery projects support up to 10 uploaded images. The first image is the cover; gallery cards let visitors browse the remaining photos. Existing projects with a single `imageUrl` remain supported.
The management image uploader accepts PNG, JPG/JPEG, WebP, and GIF files and reports unsupported formats before upload.

## Blog and article management

The bilingual blog is served at `/blog`, with published article details at `/blog/:slug`.
The management dashboard's Articles section creates, edits, publishes, drafts, and deletes
articles through authenticated API routes. Articles store English and Hebrew titles,
excerpts, and plain-text bodies, plus an optional uploaded cover image. Body text is
rendered as text with preserved paragraphs; arbitrary HTML is not interpreted. The
configured API database currently contains ten published bilingual 3D printing articles,
dated three days apart from December 4 through November 7, 2026. Their article bodies
are stored in the database and managed through the Articles dashboard. Each article has
its own generated WebP cover under `public/blog/`; the matching root-relative cover URL
is stored in the article record. Deploy the storefront assets with the API data update.

## API and order flow

The quote configurator uploads each STL to the Blueprint API slicing endpoint.
An order can be submitted only after every model has a completed slice result
and file reference. The API calculates authoritative weight, print time, and
price from those references. Completed slice prices and VAT come from the API. If the service returns
measurements alone, the storefront calculates the same estimate using the shop
rates in `src/utils/quoteCurrency.ts`. Each copy includes the setup fee,
material by weight and machine time. VAT is calculated after rounding the line
items. Shipping is separate. The receipt uses the stored amount if it has an
explicit currency, otherwise it labels the quote as an estimate. The storefront
collects a request only and does not charge the customer or claim email delivery.

Only active, available colors from the filament catalog can be ordered.
A stock change (FILAMENT_UNAVAILABLE) refreshes the catalog and preserves the
customer's details. The file limit is 100 MiB per STL and 100 files per request.
Quote and order amounts are in Israeli shekels (ILS) in both languages. Catalog product prices
follow the separate storefront product pricing convention.

Slice references expire after 24 hours and can be used in one order. The API
returns the saved order when the same submission is retried. If references
expire, checkout keeps the customer's contact details and refreshes the
slices before the customer submits again. Confirmation shows only a real
order number returned by the API.

Set `VITE_API_URL` to the HTTPS gateway base with its service prefix before the production build. The management
dashboard authenticates through the API's Blueprint admin routes; credentials
belong in the API deployment environment, not this client bundle.

## Localization and accessibility

The site supports Hebrew (RTL) and English (LTR) through the shared language
context and visible language control. Keep new user-facing quote and validation
messages available in both languages. Use semantic status messages and disable
order submission while required model slicing is incomplete.

## Validation

Client unit tests use Node's built-in test runner and can be run with
`node --test tests/*.test.cjs`. The client production build uses
`npm run build` from the repository root. The API is maintained in the separate
`microserver-api` repository.

## Release checks

CI runs the production dependency audit, storefront unit tests, TypeScript/Vite build, and lint. Page
bundles load by route. Releases require a staging checkout against the API
version being promoted, including model download from the dashboard. Deploy
the compatible API before promoting the storefront.

## Editorial standards

The 3D printing blog's research, reporting, writing, safety, localization, and
fact-checking rules are maintained in
[3D_PRINTING_EDITORIAL_PLAYBOOK.md](3D_PRINTING_EDITORIAL_PLAYBOOK.md).
