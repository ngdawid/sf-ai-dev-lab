# Record-triggered automation: Flow or Apex

Summary for this project. Source and full detail: Salesforce Architects, *Architect's Guide to Record-Triggered
Automation* (https://architect.salesforce.com/decision-guides/trigger-automation), updated with the "automation
density" framework. Re-check the source when a choice is close.

## Automation density decides

Assess the object, not just the new requirement:

| Dimension | Ask |
|---|---|
| Quantity | how much automation already runs on this object (flows, triggers, validation, managed packages)? |
| Volume | how many records per transaction and per day; bulk loads, integrations? |
| Dependency sprawl | does one save cascade to other objects? A cascade across about five or more related objects is high density |

| Density | Recommended |
|---|---|
| Low | record-triggered Flow; same-record field updates in a **before-save** flow |
| Medium | record-triggered Flow, with Invocable Apex for the parts Flow handles badly |
| High | Apex trigger + handler (this project: one trigger per object, `<Object>TriggerHandler`, see `.claude/rules/apex.md`) |

## Rules of thumb

- One primary entry point per object: either Flow or an Apex trigger as the main home for its automation, not both
  growing side by side.
- Be careful with async work started from a save (async paths in flows, Queueables from triggers): order, retries and
  limits become harder to reason about.
- Record-triggered flows can have Flow tests; Apex triggers get Apex tests with 251+ records (project rule).
