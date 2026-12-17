# Product studio

The shared product detail page is `pages/ProductDetail.tsx`, served at `/products/:slug` using the existing catalog API and BluePrint layout. It supports Hebrew/English, GLB/glTF viewing, angle presets, local-part transform offsets, color customization, and request submission without payment.

Edit a product at `/management/products` to set its `studio` configuration: model URL, starting price label, views, recolorable mesh groups, and details sections. The editor includes a preview and a model-node inspector. Store models under `client/public/models` or use a hosted URL that permits cross-origin requests. Rotation offsets are in degrees around local pivots; movement offsets use the source asset's units.

Products without saved studio settings receive defaults. Only `stash-box` receives the recovered MagicBox model; other products display an explicit unavailable-model placeholder until their own model is assigned. Color swatches come exclusively from active, in-stock filaments in Management → Filaments. The managed default filament is selected initially. Palette changes refresh on page load or window focus. Per-product hardcoded color lists are ignored. Saving studio settings persists them with the product in MongoDB. Client/server default studio definitions must stay in sync.

Requests POST to `/api/product-inquiries` using filament IDs. The API checks current filament availability and stores color, filament name, available materials, and a product-name snapshot. They appear in the Product requests section of `/management/products`. Listing requires existing admin authentication. Requests do not charge customers or send email. Restart the API after deploying the backend changes.

Validation tests: `node --test server/tests/product-studio.test.cjs` from the repository root. The controller tests use mocked storage and do not create database records.

## Optional authored previews

Products persist `hasPreview` (default false) and `previewKey` (currently `magic-box` or null). `components/product-previews/ProductPreview.tsx` is the component registry; each future preview has its own component. Configure these fields in the product management dialog. Unknown components never execute from database data.

The existing `stash-box` product is MagicBox in the catalog. Its `magic-box` preview copies the original story sections, feature carousel, model parts, and animation logic from `product-shop`'s `/product/magic-box`. `product-shop` is unchanged. The seven model assets live under `/models/previews/magic-box/`. Differences are the asset prefix, scene containment, responsive phone framing, and continuation/skip controls. The old cart and duplicate color-customization section are replaced by the existing database-backed product form below the preview.

Snap scrolling lives only in the preview's own viewport. Scrolling past its last section continues into normal product content; Skip Preview scrolls/focuses `#product-customization`. Neither document scrolling nor page navigation receives a snap/slide mechanism. Hidden preview/model viewers unmount their canvases.

The API startup backfills `hasPreview:true, previewKey:'magic-box'` only for existing `stash-box`/`magic-box` records where the flag is absent, preserving later admin opt-outs. `server/scripts/enable-magic-box-preview.cjs` applies the same backfill explicitly.

Local frontend development uses the API gateway configured by `client/.env`: `/api/v1/blueprint/api` at localhost:3000. The running implementation is `microserver-api/src/services/print3d-hub`, which includes the product studio, preview fields, and inquiry routes. The standalone `blueprint-3d/server` implementation is kept compatible; changes must reach the configured gateway too.
