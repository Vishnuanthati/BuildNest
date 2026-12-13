# BuildScope Studio Telangana

A standalone Next.js application, separate from Workora. It combines a fictional Telangana property marketplace, a dimensioned building-concept studio, a working-calendar construction scheduler, and property-scoped Supabase permissions.

## Current scope

This is an implementation preview, **not a production planning-permission service**. All included listings and parcel identifiers are fictional. The rule engine implements a bounded historical source excerpt for sample calculations. **Zero live planning areas are certified.** It deliberately returns `Needs Verification` for real addresses until parcel, jurisdiction, zoning, restriction, and current-rule evidence are available. Do not label the sample parcel as officially verified.

See [planning sources](docs/PLANNING_SOURCES.md), [acceptance status](docs/ACCEPTANCE.md), and [test results](docs/TEST_RESULTS.md) before enabling real transactions or planning coverage.

## Run locally

Use Node.js 22.14+ and npm. In PowerShell:

```powershell
npm.cmd install
npm.cmd run models
node scripts/generate-illustrations.mjs
npm.cmd run dev
```

Open http://localhost:3000. Generated GLB and SVG assets are included and are original procedural artwork. No external image service or model download is required. The app runs in an isolated browser-local demo without Supabase environment variables. `npm.cmd` avoids PowerShell script execution-policy problems.

For production build validation:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd start
```

Do not expose a development server publicly. Production hosting must serve HTTPS.

## Supabase configuration

1. Create a dedicated Supabase project. Enable email/password auth and email confirmations. Configure SMTP for production delivery. To enable Google sign-in, configure the Google OAuth provider in Supabase with Google Cloud OAuth credentials.
2. Run `supabase/migrations/001_initial.sql` followed by subsequent numbered migrations in the Supabase SQL editor. PostGIS is installed in the `extensions` schema.
3. Optionally run `supabase/seed.sql`. It creates fictional sample listings, not live properties, accounts, or coverage polygons.
4. Copy `.env.example` to `.env.local` and populate the public Supabase URL and anon/publishable-compatible key. **Never put a service-role key in the client environment.**
5. In Supabase Auth URL configuration, add `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?next=%2Fprojects` to allowed redirects, plus the equivalent production HTTPS callbacks. Set Site URL to the application origin. For Google OAuth, Google Cloud's authorized redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`; keep the Google client secret in Supabase, never in the app environment.
6. Register and verify your administrator through the app. Bootstrap that one user using the commented SQL statement in `seed.sql`, from an authorised SQL editor session. Client signup metadata cannot grant administrative access.
7. Submit a seller application with a private authority document. Admin creates/identifies the specific property, verifies authority, and approves the application. The approval RPC grants an active assignment in the same database transaction.
8. Seller updates and submits the property. Admin publishes it. Content changes to published listings return them to review; availability-only updates can remain published.

Private survey documents are readable by their owner. Admin can read only documents explicitly linked to seller applications, not all private surveys. A buyer can share a **snapshot** of the selected concept in a visit request. Sellers cannot query the buyer's private projects. Revocation is checked by database policies on every protected query rather than by a stale JWT seller role.

## Environment variables

| Variable | Visibility | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Dedicated Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Anon key; RLS enforces data access |
| `MAPBOX_ACCESS_TOKEN` | Server only | Optional address-candidate geocoding; never verifies parcels |

There is no required LLM key. Ask Building Studio currently uses schema-validated requests and deterministic, source-cited explanations. Optional provider integration and document extraction are future work, not silently simulated. The unused AI placeholders in older environment templates can be ignored.

## Demo walkthrough

1. Open Building Studio and click **Load 40 × 50 ft sample**. The nominal abutting road is 40 ft. Confirm the **fictional** sample zone and dimensions; this is not confirmation of a real parcel.
2. Switch between 3D Studio and 2D Plan. Open Rules & sources to inspect the historical rule excerpt, numeric calculation, and coverage gaps.
3. Compare The Courtyard and The Terrace. Move or rotate the model and inspect the checked-limit result. Both renderers use `geometry()` in `src/lib/engine.ts`.
4. Select Estimate Construction Time. Change the start date, work week, finish, material lead time or contractor duration range. Compare the alternative design.
5. Click Try buyer demo, save the concept, and request a visit for Sample Plot 24. Select the explicit concept-sharing checkbox.
6. Use the bottom-right **Assigned seller** demo switch. Respond to the request. Switch back to Buyer and inspect the reply in My Projects.

Demo identities are UX fixtures stored in localStorage, **not authentication**. They never write to Supabase. Use distinct verified accounts and run the integration tests before claiming real permission verification.

## Architecture

- `src/lib/engine.ts`: Zod input schemas; deterministic source-excerpt selection; shared geometry and fit; dependency scheduler; grounded explanations.
- `src/components/plot-plan.tsx` and `scene.tsx`: SVG dimensions and React Three Fiber / GLB preview, respectively.
- `src/components/studio-app.tsx`: responsive marketplace, studio, authentication, projects, applications, seller and admin workspaces.
- `src/app/api/geocode`: server-side address provider adapter. Only Telangana address candidates are accepted. Map pin selection never implies a parcel match.
- `src/app/api/assistant`: structured input validation and deterministic cited explanations. Browser-provided regulatory answers are ignored.
- `supabase/migrations`: RLS, private storage, active assignments, audit logs, source records, spatial coverage/parcel tables and an `ST_Covers` candidate query.
- `tests`: engine boundary tests, browser workflow tests and live Supabase integration checks.

All source-excerpt outputs retain their rule version. Changes to site inputs clear user confirmation. Model rotation/translation is performed once in shared geometry. Statutory road equivalences and exact plot conversions are distinct.

## Verification

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run test:e2e
```

Browser tests default to installed Microsoft Edge. On another OS, remove `channel: 'msedge'` from `playwright.config.ts` and install the Playwright Chromium browser. Live security tests are opt-in; follow `tests/integration/README.md` and use a disposable Supabase project.

## Release constraints

Live planning release requires a verified Hyderabad-area parcel dataset and boundaries; the current amendment chain; a server-only adapter for published rule versions; and an externally reviewed source register. No manual review of every user calculation is proposed. Source publication remains an administrator-maintained data process.

The current development layout is a CSS-transformed interactive perspective plus an equivalent list, not a georeferenced GLB development scene. House models are editable massing concepts, not architectural room layouts. Uploads are private storage only; survey extraction, natural-language controls, and an LLM provider have not been implemented. Export uses the browser print/PDF facility. See the acceptance register for the remaining work.

## Discovery and business workflows (BRD v1.2)

Open **Discover** to search, rank, shortlist and compare Telangana listings. Search alerts compare the current catalogue with the last saved snapshot on this browser. Commute and amenity matches use disclosed listing attributes. The Telugu toggle covers selected discovery labels.

For a configured Supabase project, apply migrations in numerical order. If 001 and 002 have already succeeded, apply only `003_discovery.sql` and then `004_services.sql`. Leave your existing .env.local in place. Run the application from the folder containing package.json.

Platform admins can create apartment, office and shop inventory in Administration, review publication, and record evidence checks in a published listing's discovery details. Add an agent or finance account through **Discover → Sales and bookings → Manage business team** using the account's profile UUID. New enquiries and existing historical enquiries are grouped into buyer/property leads. Admins assign an agent. Agents or assigned sellers can update stages, follow-ups and visit feedback. Finance staff can record instalments and receipt references.

**Discover → Property services** lists approved service providers, booking progress, leases and maintenance requests. An administrator publishes approved providers. Admins and assigned sellers create leases for existing tenant accounts. Tenants can see their lease and submit maintenance requests. Uploaded tours, evidence and partner links should be approved for public access.

External payment processing, outbound notifications, hosted tour production and live commute feeds require provider configuration and business approval. Receipt tracking records an existing payment. Property ranking uses local preferences. Live database permissions and migrations need verification on a disposable Supabase project before launch.
