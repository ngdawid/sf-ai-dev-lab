# Opportunity with Products (Account screen flow)

Status: draft

## Functional

- **Who uses it:** Partner Sales team, users with the profile "Custom: Sales Profile", on the desktop Account
  record page (Lightning Experience). The admin team owns it after go-live. A developer helps only occasionally.
- **What it does:** a screen flow embedded in the Account record page. The user enters the Opportunity header, then
  picks several products from the Standard Price Book (active entries only) and sets quantity and price for all of
  them on one screen. Saving creates the Opportunity and all its Opportunity Products together: either all records
  are saved or none are.
- **Acceptance criteria**
  1. Given a Partner Sales user on an Account record page, when the page loads, then the "New Opportunity with
     Products" flow is visible on the page. Users without the permission set don't see it.
  2. Given the header screen, when the user leaves Name, Close Date or Stage empty, then the flow does not continue
     and shows which field is missing. These three are the only required fields. They are required in the flow
     only, with no validation rule (O1).
  3. Given the header screen, when it opens, then Account is set to the current Account and can't be changed, Name
     is pre-filled with `<Account Name> - <today>`, Close Date is today + 30 days and Stage is "Prospecting". All
     three can be edited (O4).
  4. Given the header screen, when the user enters a Close Date before today, then the flow does not continue and
     shows "Close Date can't be in the past." on the field. Today is allowed. The check is in the flow only, with no
     validation rule (O5).
  5. Given the product screen, when it opens, then it lists only active Standard Price Book entries whose Product is
     active, with Product Name, Product Code and List Price. The user can select several at once.
  6. Given selected products, when the user reaches the line-edit screen, then all selected lines are on one screen
     with Quantity = 1 and Sales Price = List Price as defaults. Quantity must be > 0, and Sales Price must be ≥ 0.
  7. Given valid input, when the user clicks Save, then one Opportunity linked to the Account and the Standard Price
     Book is created with one Opportunity Product per selected line, and the Opportunity Amount equals the sum of
     the line totals.
  8. Given a save error (validation rule, missing access), when the save fails, then no Opportunity and no
     Opportunity Products remain, and the user sees the error message and can go back and correct the input.
  9. Given a successful save, when the confirmation screen shows, then it shows the new Opportunity's name as a
     link that opens the Opportunity, and "Finish" restarts the flow empty for the next Opportunity. The human asked
     for the flow to open the Opportunity automatically. That isn't possible declaratively for an embedded flow
     (choice point 4), so the link stays.
  10. Given a user with no product selected, when they click Next on the product screen, then the flow asks them to
      select at least one product. Every Opportunity created by this flow has at least one product (O2).
- **Out of scope:** mobile app, console, Experience Cloud; other price books; multi-currency (not enabled); quotes,
  schedules (revenue/quantity schedules); editing existing Opportunities or their products; Opportunities without
  products; required fields beyond Name, Stage and Close Date; validation rules on Opportunity; automatic
  navigation to the new Opportunity after save (see choice point 4).

## Solution options

Context from the guide ([forms-and-ui](../../.claude/skills/sf-solution-design/references/forms-and-ui.md)):
internal users, desktop record page, two objects, a few steps with back navigation, simple field validation,
standard Lightning look, admin-owned.

### Choice point 1: the form (overall tool)

| Option                                               | Fit on the guide's factors                                                                                                                                                                                                                     | Effort      | Verdict                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------- |
| Standard "New" Opportunity + standard "Add Products" | Out of the box, with a multi-select and edit grid for products. But it takes two separate steps, the user has to choose the price book, there's no guided defaults and no all-or-nothing save. Users can save an Opportunity without products. | none        | rejected: doesn't meet the story's "one guided path, all fields filled" |
| **Screen Flow (standard screen components)**         | Multi-object, multi-step, back navigation, standard look, admin-owned. No unit tests for screen flows, so manual test steps are needed.                                                                                                        | low–medium  | **recommended**                                                         |
| Screen Flow + LWC grid screen component              | Richer line grid (inline search, live totals) but two technologies, Jest tests, developer-owned                                                                                                                                                | medium–high | fallback only if the spike for choice point 2 fails                     |
| LWC + Apex                                           | Full control of the UX, but developer-owned and more code to secure and test. UX bar doesn't need it                                                                                                                                           | high        | rejected: the admin team owns it                                        |

What would change the recommendation: a UX bar above the standard Lightning look (live totals, product search with
type-ahead, bundles), mobile use, or a developer team taking ownership.

### Choice point 2: entering several products on one screen

| Option                                                        | Fit                                                                                                                                                                                                                                                                                                                                                       | Effort      | Verdict                                             |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------- |
| **A. Data Table (select) → editable Data Table (edit lines)** | Screen 1: Data Table of price book entries, multi-select, read-only. Screen 2: editable Data Table of the new in-memory Opportunity Product lines (Quantity, Sales Price, Discount). Editable Data Table is GA since Spring '26 (flow API ≥ 66.0, project is 68.0). Users can pick from a list that shows prices, and all lines are edited on one screen. | low         | **recommended, subject to spike S1**                |
| B. Repeater                                                   | One screen, user adds rows and picks a product per row (picklist or record choice), then enters quantity and price. Fully declarative. Picking per row is slower with many products, and the list price can't be shown as a default in the row.                                                                                                           | low         | fallback if S1 fails                                |
| C. LWC grid screen component                                  | One screen, best UX. Developer-owned, needs Jest tests.                                                                                                                                                                                                                                                                                                   | medium–high | only with the human's approval if A and B both fail |

**Spike S1** (≤ 1 h in the scratch org, before building): check that the editable Data Table (a) works on records
that haven't been saved yet (Opportunity Product lines without an Id), (b) returns the edited values in "Edited
Rows", and (c) can edit Percent (Discount). Sources disagree on Percent. If (a) fails, use B. Don't save the
Opportunity early just to make the table editable, because that breaks all-or-nothing (AC 7). If only (c) fails,
drop Discount from the grid and keep A.

With about 50 active products (O3), one Data Table without a search or filter step is enough. What would change
the recommendation: growth to more than about 200 active products, because selecting from one Data Table then gets
slow and the screen needs a search or filter step first.

### Choice point 3: where the flow appears

| Option                                                                                                  | Fit                                                                                                             | Verdict                                                          |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| **Flow component embedded in the Account Lightning page, shown only to users with a custom permission** | Matches the story. Uses component visibility, so there's no profile-based page assignment and no profile edits. | **recommended**                                                  |
| Screen-flow quick action ("New Opportunity with Products" button)                                       | Uses less space on the page and opens in a modal. Not what the story asks for.                                  | alternative if users find the embedded flow takes too much space |

### Choice point 4: after a successful save

The human asked for the flow to open the new Opportunity after saving, if that is possible declaratively.
**Result: it isn't, for a flow embedded in a record page.** Flow Builder has no standard element that navigates
to a record. When an embedded flow finishes, it starts a new interview and shows its first screen again. The
`retURL` parameter works only when the flow is launched by URL, and `finishLocation` only when it runs in
Visualforce. Neither applies to the Flow component on a Lightning page.

| Option                                                                                                | Fit                                                                                                                                | Effort | Verdict                                                      |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------ |
| **Confirmation screen with a link to the new Opportunity**                                            | Declarative, admin-owned. Takes one extra click.                                                                                   | none   | **recommended (decided with the human)**                     |
| Small LWC used as a flow action after the save, calling `NavigationMixin.Navigate` to the record page | Opens the Opportunity automatically. Needs a developer-owned LWC with Jest tests, which goes against the admin-ownership decision. | low    | rejected for now; possible follow-up if users ask for it     |
| Third-party "navigate" flow component (e.g. from unofficialSF)                                        | Opens the Opportunity automatically. It's still code (an LWC or Aura component), and it isn't owned by the team or Salesforce.     | low    | rejected: unowned code in the org                            |
| LWC wrapper around `lightning-flow` that navigates when the flow finishes                             | Opens the Opportunity automatically. The flow is no longer placed directly on the page; a developer-owned component hosts it.      | medium | rejected: same ownership reason, and more code than option 2 |

What would change the recommendation: a future release adding a standard "navigate to record" option for screen
flows (re-check the release notes at build time), or the team accepting one small developer-owned LWC.

## Technical design

- **Metadata and components**
  - `flows/Account_New_Opportunity_With_Products.flow-meta.xml`: Screen Flow, API 68.0, input variable `recordId`
    (Account). Elements:
    1. Get Records: Account (Name), and the Standard Price Book (`Pricebook2` where `IsStandard = true`). Don't
       hard-code the Id.
    2. Screen "Opportunity": Name (default `{Account.Name} - {today}`), Close Date (default today + 30 days), Stage
       (picklist, default "Prospecting"). All three are required on the screen. No other fields, no validation
       rule. Close Date has the component's input validation `{!CloseDate} >= {!$Flow.CurrentDate}`, with the
       error message "Close Date can't be in the past." (AC 10, O5).
    3. Get Records: `PricebookEntry` where `Pricebook2Id = standard`, `IsActive = true`, `Product2.IsActive = true`,
       sorted by Product Name.
    4. Screen "Products": Data Table, multi-select, minimum 1 row.
    5. Loop + Assignment: build an in-memory collection of `OpportunityLineItem` with `PricebookEntryId`,
       `Quantity = 1`, `UnitPrice = PricebookEntry.UnitPrice`.
    6. Screen "Lines": editable Data Table (per S1) with validation for Quantity > 0 and Sales Price ≥ 0, and Back
       navigation allowed.
    7. Create Records: Opportunity (`AccountId = recordId`, `Pricebook2Id = standard`). Loop: set
       `OpportunityId` on each line. Create Records: line collection (one DML).
    8. Fault path on both Create elements: **Roll Back Records** element, then an error screen showing
       `{!$Flow.FaultMessage}` with Back. Records created earlier in the same transaction are not rolled back
       automatically, so the fault path needs the Roll Back Records element.
    9. Confirmation screen with the new Opportunity's name as a link to `/lightning/r/Opportunity/{Id}/view`, which
       opens in the same tab. There's no automatic navigation (choice point 4).
  - `flexipages/Account_Record_Page.flexipage-meta.xml`: add the flow component with a visibility filter on the
    custom permission. **Retrieve the current Account page from the target org first** (it's not in this repo yet)
    and add the component to it. Don't create a competing page.
  - `customPermissions/Partner_Sales_Opportunity_Entry.customPermission-meta.xml`
  - `permissionsets/Partner_Sales_Opportunity_Entry.permissionset-meta.xml`: custom permission, flow access for this
    flow, Opportunity Read/Create, Product2 and Pricebook2 Read, FLS (Read/Edit) on every Opportunity and
    OpportunityLineItem field the flow writes. The profile "Custom: Sales Profile" is **not** edited. Assigning the
    permission set to the Partner Sales users is a deployment step for the admin team.
  - `data/` sample Products and Standard Price Book entries (sf data import tree) for scratch-org testing only.
- **Data access and sharing:** the flow runs in **user context** (set explicitly, not "default"). Object
  permissions, FLS and sharing of the running user apply. Users who can't read the Account or create Opportunities
  get the fault screen, not a silent bypass. No Apex.
- **Limits and volume:** 3 queries (Account, Standard Price Book, price book entries) and 2 DML statements
  (Opportunity, line collection) per run. The price book entry query returns about 50 active entries (O3), so one
  Data Table needs no filter step. Lines per Opportunity are a few to about 20, well within limits. Existing automation on Opportunity and
  OpportunityLineItem in production isn't visible in this repo (risk R1).
- **Test plan**
  - Automated: there's no Apex and no LWC, so nothing new goes into the Apex or Jest runs, and Flow tests don't
    support screen flows. The definition-of-done checks still run (deploy, existing tests, Code Analyzer, lint).
  - Manual, in `lab-feat<N>` with the sample data and a test user with the permission set: one run per acceptance
    criterion 1–10. For AC 10, try yesterday (blocked) and today (allowed). For AC 7, force a failure by temporarily activating a validation rule on OpportunityLineItem
    (scratch org only) and check that no Opportunity remains. For AC 1, check with a user without the permission
    set as well.

## Decisions with the human

| Date       | Decision                                                                                                              | Why                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 2026-12-07 | Admin team maintains it; developer only occasionally                                                                  | leads to a declarative Screen Flow, no LWC unless the spike fails                   |
| 2026-12-07 | Standard Lightning look is fine; several products on one screen, not one product per screen                           | rules out a loop with one screen per product                                        |
| 2026-12-07 | Standard Price Book, active products only                                                                             | no price book choice in the flow                                                    |
| 2026-12-07 | Desktop record page only                                                                                              | mobile and other surfaces out of scope                                              |
| 2026-12-08 | O1: required fields are Name, Stage and Close Date only; required in the flow, no validation rule                     | other channels (standard New, integrations) aren't affected                         |
| 2026-12-08 | O2: at least one product per Opportunity                                                                              | the products screen needs a minimum of one selected row (AC 9)                      |
| 2026-12-08 | O3: about 50 active products                                                                                          | one Data Table is enough, no search or filter step                                  |
| 2026-12-08 | O4: defaults confirmed: Name `<Account> - <date>`, Close Date today + 30 days, Stage "Prospecting" (first open stage) | AC 3                                                                                |
| 2026-12-08 | Open the new Opportunity after save if possible declaratively; otherwise keep the link                                | not possible declaratively for an embedded flow, so the link stays (choice point 4) |
| 2026-12-08 | O5: Close Date can't be in the past (today is allowed); checked in the flow only                                      | AC 10; consistent with O1 (no validation rule), so other channels aren't affected   |

## Open points

- None. O1–O5 are answered (see decisions above). Spike S1 runs first in the build.

## Risks and known limits

- **R1:** production may have triggers, flows or validation rules on Opportunity or OpportunityLineItem that this
  repo doesn't contain. They run inside the flow's save transaction and could fail it. AC 7 covers rollback, but
  the admin team should list them before go-live.
- **R2:** the editable Data Table on unsaved records is unverified (S1). The fallback is the Repeater, with a slower
  product pick.
- **R3:** screen flows have no automated tests. Regressions after admin changes are caught only by the manual
  steps above.
- **R4:** the embedded flow restarts after Finish and always shows its first screen on the Account page, so it takes
  vertical space on the page (see choice point 3 for the quick-action alternative).
- **R5:** opening the new Opportunity takes one click on the confirmation link. If the user clicks Finish instead,
  the flow restarts and the link is gone. The Opportunity is still in the Account's Opportunities related list.
