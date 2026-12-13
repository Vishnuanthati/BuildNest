# BuildScope Studio Telangana acceptance review

Reviewed against the BuildNest project brief on 11 December 2026. The application implements a local demonstration. The brief's live planning, account verification, and AI requirements are partially met.

| Brief area | Current implementation | Remaining gap |
|---|---|---|
| Telangana marketplace | Plot and villa pages, search, filters, property details, enquiries, site-visit requests, and seller target handover dates. Includes fictional, labelled listings and Supabase-backed paths. | Real listing data and seller authority need verification. Ready-villa floor plans and property-specific walkthroughs are unavailable. |
| Development layout | Clickable plot numbers, roads, north indicator, availability states, and an equivalent list. | The perspective layout uses CSS transforms. A full 3D development scene remains open. |
| Authentication and permissions | Supabase email/password flows, private storage, property-scoped assignments, seller approval, listing publication, admin workflows, and audit logs are in the source and migrations. | A configured Supabase instance and live entitlement tests are required to verify confirmation, storage access, publication restrictions, cross-property access, and immediate revocation. |
| Address lookup and planning | Optional address candidates and pin confirmation, feet/metres, entered site measurements, bounded historical rule selection, citations, and a Needs Verification state. | Zero verified planning areas. Official parcel, zoning, jurisdiction, and restriction evidence must be integrated with a current, versioned rules adapter. Parking, coverage, and site-specific height remain unresolved. |
| 2D and 3D Building Studio | Shared geometry, SVG plot plan, GLB concepts, controls for rotation and placement, concept comparison, checked-limit labels, saved concepts, and printable reports. | Available concepts show building massing. Bedroom count does not generate architectural floor plans. |
| Construction estimator | Estimated finish range, dependency-based working calendar, phase comparison, Gantt chart, pre-construction milestones, and contractor duration overrides. | Default durations are demo assumptions. Reviewed templates and separate basement inputs are unavailable. |
| AI assistance | Ask Building Studio uses validated inputs and deterministic explanations with rule citations. | No LLM integration, survey extraction, or plain-English design and schedule controls. |
| Required 40 x 50 ft demo | Fictional sample with a 40 ft road, dimensions, cited results, two concepts, timeline, and local buyer/seller visit fixtures. | The required official parcel/zone confirmation and real assigned-seller sign-in remain unverified. Demo role switching uses browser-local state. |
| Technical deliverables | Runnable Next.js app, dependency lockfile, database migrations and sample seed, setup instructions, environment-variable documentation, and a planning source register. | See [test results](TEST_RESULTS.md) and the [coverage register](PLANNING_SOURCES.md) for verification status. |

The highest-priority acceptance gap is the required verified Hyderabad-area pilot. It needs official boundaries and parcel-level evidence, a complete review of the applicable orders and amendments, and a server-side connection between verified spatial records and published rule versions.

