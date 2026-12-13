# Verification results

Run date: 11 December 2026.

| Check | Result | Evidence |
|---|---|---|
| Semantic typecheck | Passed | `npm.cmd run typecheck` |
| Engine tests | 31 passed | Includes sample R1/R2 fixtures, area and road thresholds, units, ambiguity, rule versions, shared geometry, and scheduling |
| Production build | Passed | `npm.cmd run build` |
| Browser workflow | 2 passed | Existing Playwright specs on an isolated production server using headless Chrome. Covers the fictional sample, 2D plan, concept comparison, timeline, a buyer's site-visit request with a concept, the assigned demo seller's reply, and mobile marketplace filtering. The default development test server could not use port 3000. |
| Responsive pages | Passed | Home, Building Studio, Buy Plots, and Sell a Property rendered without horizontal overflow at 320, 390, 768, and 1440 px. |
| Live Supabase permissions | Skipped | No disposable Supabase project and credentials configured. The demo uses browser-local identities. |
| Verified live planning pilot | Open | No verified parcel, zoning, or restriction datasets and current-rule adapter are connected. |

Run live database checks using the disposable instance setup in [tests/integration/README.md](../tests/integration/README.md).

