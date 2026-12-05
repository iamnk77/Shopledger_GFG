# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Node.js/Express POS application. `server.js` wires middleware and mounts the API; `config.js` holds shop, tax, inventory, and coupon settings. HTTP handlers live in `routes/`, business logic in `lib/`, browser assets in `public/`, and the JSON-backed store in `data/db.json`. The architecture diagram is in `docs/architecture.svg`. There is no separate test directory currently.

Keep route-specific request and response handling in `routes/`; put reusable calculations and data operations in `lib/`. When changing order totals, review both `lib/pricing.js` and `lib/invoice.js`, since checkout and printable invoices calculate figures independently.

## Build, Test, and Development Commands

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs the Express app at `http://localhost:3000` (or the port set by `PORT`).
- `npm test` is only a placeholder that exits with an error; no automated test suite is configured yet.

Do not treat a successful server start as verification of billing, inventory, or ledger behavior. For changes to those areas, add focused tests when a test framework is introduced and manually inspect representative behavior in the meantime.

## Coding Style & Naming Conventions

Follow the existing CommonJS and ES5-style JavaScript patterns: `var`, single quotes, semicolons, and two-space indentation. Use camelCase for functions and variables, descriptive module filenames such as `pricing.js`, and keep route paths under the existing `/api` mount. Avoid adding dependencies for small helpers. Preserve the established JSON field names because the browser and stored records depend on them.

## Testing Guidelines

There is no configured framework, coverage target, or test naming convention. If adding tests, document the chosen runner and command, keep cases close to the behavior under test or in a clearly named `test/` directory, and cover rounding, GST slab selection, coupon limits, stock boundaries, and khata credit checks.

## Commits & Pull Requests

Git history is not present in this checkout, so no repository commit-message convention could be confirmed. Use a short imperative summary (for example, `Fix HSN slab invoice totals`). Pull requests should explain the user-visible change, list verification performed, link related work when available, and include a screenshot for browser UI changes.

## Security & Data Handling

Do not commit secrets or real customer data. `data/db.json` is mutable application data; back it up before manual changes. Treat admin access and stored financial records as sensitive, and review calculations in both checkout and invoice paths before changing billing behavior.
