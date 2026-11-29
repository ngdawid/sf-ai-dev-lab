---
paths:
  - "force-app/**/lwc/**"
---

# LWC: project decisions

These override `experience-lwc-generate` where they differ.

- Every component gets a Jest test in `__tests__/<name>.test.js` that mocks its Apex and wire calls.
- Read data with `@AuraEnabled(cacheable=true)` Apex methods or Lightning Data Service; no hard-coded record Ids.
  If cached data doesn't fit (it must be fresh right after a save), say so in the spec and decide with the human;
  don't work around it.
- Declare targets explicitly in `.js-meta.xml` (e.g. `lightning__RecordPage` with the object).
- Record-page components must handle a changing `recordId` (console tabs, reused pages): reset loading state, data
  and errors when it changes. The Jest test covers a `recordId` switch.
- Keep `@wire` handlers synchronous: no `await` and no further server calls inside them, so the wire service decides
  which result is current. Where you call Apex imperatively and only the latest request counts, tie every response
  to its request (a request token) and apply the same check to results **and errors**. One mechanism per component.
- Navigate with `NavigationMixin`; don't build record URLs by hand.
- The skill's local-preview commands (`sf lightning dev ...`) use `--target-org <scratch alias>` like everything else.
