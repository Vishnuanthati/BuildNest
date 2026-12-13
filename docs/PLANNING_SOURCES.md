# Telangana planning coverage and source register

Research date: 11 December 2026. Coverage state: **sample-only; live verification incomplete**.

## Official sources inspected

| Source | Official location | Use in this release | Limitations / action required |
|---|---|---|---|
| G.O.Ms.No.168, order dated 07 April 2012 | https://www.hmda.gov.in/wp-content/uploads/2020/07/09-G.O.Ms_.No_.168.pdf | Historical Table III rows 3–4 and road equivalence clause used for the bounded demo | Consolidated current applicability and amendments not verified |
| MDP 2031, G.O.33 dated 24 January 2013 | https://dev.hmda.gov.in/wp-content/uploads/2020/07/G.O.Ms_.No_.33dt.24.1.2013-DMDP-2031.pdf | Official indexed Table 1.1 establishes R1/R2 as residential-use categories for sample tests | Full PDF retrieval failed during research; parcel-specific zoning and current notification must be obtained |
| HMDA government-order register | https://www.hmda.gov.in/gos-acts/ | Discovery register for source updates | Current record matching and complete amendments review required |
| BuildNow government-order register | https://buildnow.telangana.gov.in/go-and-act/ | Identified later building/jurisdiction orders, including 2026 entries | Listing an order is not verification of its full legal effect; download and review each applicable order |
| HYDRAA asset-protection page | https://hydraa.telangana.gov.in/functions/asset-protection | Official restriction-information discovery | Not used to invent parcel buffers; resolve certified boundaries and governing clauses |
| HMDA lake portal | https://lakes.hmda.gov.in/ | Linked for follow-up official FTL / lake records | No lake geometry imported or parcel clearance inferred |

## Encoded excerpt record

Version: `go168-2012-excerpt-demo-v1`. Source order date: 2012-04-07. **Current effective applicability has not been established.** Publication state for live use: disabled.

Applicability subset: fictional rectangular independent-residential plot, one road frontage, R1/R2 fixture, plot area above 100 through 300 m², nominal rule road width 9–24 m, and a checked category ceiling of 10 m. The sample footprint uses the front, rear and two side setbacks from the selected historical row. The rule selectors distinguish the 200 m² boundary and the height subcategories of the next band.

Exact conversion is used for plot measurements: one foot is 0.3048 m. Listed road-width equivalences from Rule 5(xvii) are kept separate. When changing display units, the original nominal road basis is retained until the user edits that road measurement.

The sample checks only the declared subset. It makes no assertion about permissions under other categories. Over-height concepts exceed the checked ceiling; this is not a claim that no other lawful building category exists.

## Unresolved controls and exceptions

- Current local body, planning authority and notified master-plan applicability after jurisdiction changes.
- Certified parcel match and surveyed boundary, approved-layout status, road widening and effective net site dimensions.
- FTL, waterbody buffers, drainage, protected/public land, special development zones, and other parcel restrictions.
- Airport, defence, heritage, fire and other site-specific height limits and clearances.
- Applicability of amendments, TDR concessions, older approved layouts, special schemes and exceptions.
- Parking provision/circulation, coverage caps and maximum storey interpretation. These are deliberately not represented as checked values.

## Live coverage activation record (unfilled)

| Required item | Status |
|---|---|
| Hyderabad pilot boundary and official notification | Not imported |
| Local-body boundary/version | Not imported |
| Parcel polygons and certified survey references | Not imported |
| Parcel zoning evidence | Not imported |
| Restriction polygons and clearance completeness | Not imported |
| Current machine-readable rules and amendment review | Not complete |
| Server rule adapter and version selection | Sample engine only |
| Independent boundary/source validation | Not performed |

Do not insert fictional geometry into verified spatial tables. `ST_Covers` can return multiple candidates on boundaries; this must remain an ambiguous match. An address point and user-selected R1/R2 cannot substitute for official evidence.
