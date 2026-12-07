# Forms and UI: choosing the tool

Summary for this project. Source and full detail: Salesforce Architects, *Architect's Guide to Building Forms*
(https://architect.salesforce.com/decision-guides/build-forms). Re-check the source when a choice is close.

## Decide the context first

Settle these before comparing tools; they decide most cases:

| Factor | Ask |
|---|---|
| Audience | internal users, partners, customers, guests? |
| Surface | record page, app page, console, mobile, Experience Cloud? |
| Scope and navigation | one record or several objects; one screen or several steps; can the user go back? |
| Logic and validation | simple field rules, or conditional steps and cross-record checks? |
| UX precision | standard Lightning look acceptable, or exact styling, layout, interaction? |
| Ownership | who maintains it after go-live: admins or developers? |
| Non-functional | security (running user, sharing), test automation, deployment |

## The options, low code → pro code

| Option | Fits | Watch out |
|---|---|---|
| Dynamic Forms (Lightning App Builder) | create/edit/view layouts of one record on a Lightning record page | not a multi-step or multi-object form |
| Screen Flow | multi-step forms and wizards, several objects, guided navigation, admin-maintained | limited control over styling and interaction; no unit tests for screen flows: plan manual test steps |
| Screen Flow + LWC screen components | Flow for navigation and data, LWC where one screen needs a richer interaction (e.g. a line-item grid) | two technologies to maintain; the LWC needs Jest tests and a developer |
| LWC (with Apex or LDS) | precise UX or branding, complex interaction, reuse across surfaces | developer-owned; more code to test and secure |
| OmniStudio | only where it's already licensed and the team has the skills | licence and skills gate |

## Rules of thumb

- Single-record edit on a record page → Dynamic Forms.
- Multi-step or multi-object form without strict UX needs → Screen Flow.
- Same, but one step needs a richer interaction → Screen Flow + an LWC for that step.
- Strict UX, branding or complex interaction across the whole form → LWC.
- If admins must own it after go-live, lean declarative; if the UX bar is high, lean code. When both pull, say so.
