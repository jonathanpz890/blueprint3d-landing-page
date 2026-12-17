# Blueprint 3D storefront

Use Node 22.13 or later in the Node 22 release line.

1. Run `npm ci` in this directory.
2. Copy `.env.example` to `.env` and configure the Blueprint API URL.
3. Run `npm run dev`.

Run `node --test tests/*.test.cjs` and `npm run lint`. For a local build against
the development API use `npm run build -- --mode development`.

## Release

Run `npm ci` and `npm run build` from the repository root and publish `dist/`.
Set `VITE_API_URL` in the hosting environment to the public HTTPS gateway base
including the Blueprint service prefix, without the final `/api`. The production
build rejects missing or local gateway URLs. The CI placeholder is only for
compilation checks. Never deploy that test bundle.

See [project documentation](documentation.md) for checkout verification and
[API launch handoff](API-LAUNCH-HANDOFF.md) for the backend checks.
