# Open Opportunities with at-risk flag

> As an account manager, I want to see the open Opportunities of an Account on its record page, soonest close date
> first, and flag deals that are at risk with a reason, so that the team knows which deals need attention.

## Functional

**Who uses it:** account managers, on the Account record page. Access comes from the permission set
`Opportunity_At_Risk_Manager`.

**What it does**

- A card lists the Account's open Opportunities (`IsClosed = false`), at most 10, ordered by close date (soonest
  first) and then by name. Columns: Name (opens the Opportunity, as a subtab in console apps), Stage, Close Date,
  Amount, At Risk, Reason.
- If there are more than 10 open Opportunities, the card shows "Showing 10 of N".
- Row action **Flag at risk** opens a dialog where the user picks a reason (required) and saves.
- Row action **Clear flag** removes the flag and empties the reason.
- Users who can read but not edit the at-risk fields see the list without the flag actions.
- If the reasons can't be loaded, **Flag at risk** shows an error instead of an empty dialog.
- Reasons (restricted picklist): Budget, Competitor, Timing, No decision maker, Other.
- Flagging is manual only.

**Acceptance criteria**

1. Given an Account with 12 open and 3 closed Opportunities, when I open the Account, then I see the 10 open ones,
   soonest close date first, and "Showing 10 of 12".
2. Given two open Opportunities with the same close date, then they are ordered by name.
3. Given an open Opportunity, when I flag it with reason "Budget", then the row shows it as at risk with reason
   "Budget" without a page reload.
4. Given I flag an Opportunity without a reason, then the save is refused with a message, also outside the
   component (validation rule).
5. Given a flagged Opportunity, when I clear the flag, then At Risk and Reason are both empty.
6. Given I don't have the permission set, then the card shows that I have no access instead of an error.
7. Given an Opportunity I can't see through sharing, then it is not listed. (Manual test, see below.)
8. Given I switch to another Account in a console tab, then the list reloads for that Account and late results for
   the previous Account are ignored.

**Out of scope:** automatic or rule-based flagging, field history tracking, approval, placing the component on a page
(an admin adds it in Lightning App Builder).

## Technical

**Metadata**

| Type            | Name                                                    | Notes                                                                     |
| --------------- | ------------------------------------------------------- | ------------------------------------------------------------------------- |
| Custom field    | `Opportunity.At_Risk__c`                                | Checkbox, default false                                                   |
| Custom field    | `Opportunity.At_Risk_Reason__c`                         | Restricted picklist: Budget, Competitor, Timing, No decision maker, Other |
| Validation rule | `Opportunity.At_Risk_Reason_Required`                   | `At_Risk__c` true and reason blank → error on the reason field            |
| Permission set  | `Opportunity_At_Risk_Manager`                           | Read/edit on both fields, Apex class access to the controller             |
| Apex class      | `AccountOpportunitiesController`                        | `with sharing`; `getOpenOpportunities(Id accountId)`, cacheable           |
| Apex class      | `TestDataFactory`, `AccountOpportunitiesControllerTest` | Tests                                                                     |
| LWC             | `accountOpenOpportunities`                              | Record page card (`lightning__RecordPage`, Account)                       |
| LWC             | `accountOpportunityRiskModal`                           | `LightningModal` to pick the reason                                       |

**Data access and sharing**

- Read: Apex, SOQL `WITH USER_MODE`, `ORDER BY CloseDate ASC, Name ASC LIMIT 10`, plus a `COUNT()` in user mode for
  the total. Sharing and FLS apply; a user without FLS on the new fields gets a no-access message in the card.
- Write: LDS `updateRecord` from the component, one record per save, so sharing, FLS and the validation rule apply.
  No Apex DML, no trigger, no system mode.
- Clearing the flag sets the reason to null in the same update.

**Test plan**

- Apex (`AccountOpportunitiesControllerTest`): 251 open Opportunities → 10 returned in order, total 251; closed
  excluded; other Accounts excluded; same close date ordered by name; Account without Opportunities → empty;
  user without the permission set → error; validation rule rejects flag without reason.
- Jest: rows and "Showing 10 of N"; empty state; error and no-access states; `recordId` switch including a stale
  result; flagging calls `updateRecord` with the reason; clearing calls `updateRecord` with nulls.
- Manual (AC 7, sharing can't be set up in an Apex test in this org): in a scratch org, set the Opportunity OWD to
  Private, create a user with the permission set, create two open Opportunities on one Account (one owned by the
  test user, one by another user). Log in as the test user, open the Account: only their own Opportunity is listed
  and the count is 1.

**Risks**

- The validation rule also applies to integrations and data loads.
- Users without the permission set don't see the fields; the component shows a no-access message.

**Known limits (left as is on purpose)**

- **Record types:** the reason options come from the user's default Opportunity record type, not from each row's
  record type. The org has no Opportunity record types today. If record types are added and restrict
  `At_Risk_Reason__c` values per type, load the values per row (`getPicklistValuesByRecordType`).
- **Very large Accounts:** the total uses `SELECT COUNT()`, which counts toward the 50,000 query-row limit. An Account
  with more than about 50,000 open Opportunities gets an uncatchable `LimitException` and the card shows a generic
  error. If that becomes realistic, cap the count (e.g. "50,000+").
- **Late errors after a `recordId` switch:** a wire error doesn't say which Account it belongs to. Once the current
  Account has loaded, later errors are ignored. An error for the earlier Account that arrives while the new one is
  still loading shows until the new Account's data arrives and replaces it.
