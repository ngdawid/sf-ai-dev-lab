---
name: sf-solution-design
description: "Solution design for a Salesforce user story or feature, before any build: choose between declarative and code options (Dynamic Forms, Screen Flow, LWC, record-triggered Flow, Apex), check security, limits and testability, and write the design to docs/design/<feature>.md for approval. Use when the user gives a user story, a feature request or asks how something should be built on Salesforce."
---

# Salesforce solution design

Project skill (sf-ai-dev-lab). Produces the plan from `CLAUDE.md` step 2. Don't write metadata or code in this
phase; the output is one design file and a question to the human.

## Steps

1. **Read the story and the repo.** What exists already (objects, fields, classes, components, permission sets)?
   Note the user, the surface (record page, app page, mobile, Experience Cloud) and the data touched.
2. **Ask before choosing.** The choice usually hangs on facts the story doesn't state. Ask 3–5 questions, among them
   the ones the decision guides name as decisive:
   - Who maintains it after go-live: admins (declarative) or developers?
   - How precise is the UX: standard Lightning look, or exact layout, styling, interaction?
   - Which surfaces: desktop record page only, or mobile, console, Experience Cloud?
   - Volumes: records per transaction, per object, per year; other automation on the same objects?
3. **List the choice points.** Each place where more than one tool fits is a choice point: UI (form or component),
   automation (record-triggered or on demand), data access, async work. Usually one to three per story.
4. **For each choice point, compare at least two options** using the matching guide:
   - UI and forms → [references/forms-and-ui.md](references/forms-and-ui.md)
   - record-triggered automation → [references/record-automation.md](references/record-automation.md)

   Score the options on the guide's factors, recommend one, and say what would change the recommendation.
5. **Check the cross-cutting points** for the recommended design:
   - Security: running user, sharing, field access; permission sets, never profile edits.
   - Limits and volume: queries and DML per transaction, rows per query, async needs.
   - Testability: what gets automated tests (Apex, Jest, Flow tests for record-triggered flows); what can't be
     tested automatically (screen flows, page assignment) gets manual test steps.
   - Maintainability: who changes it next year, and with which tool.
6. **Write the design** from [assets/design-template.md](assets/design-template.md) to `docs/design/<feature>.md`,
   then ask the human to approve. After approval the build phase starts (rules in `.claude/rules/`, build skills).

## Principles

- Start with what the platform gives out of the box; every step toward code is a deliberate trade-off, written down.
- The project rules in `.claude/rules/` and `CLAUDE.md` win over these guides where they differ.
- Name assumptions as assumptions. A decision made with the human goes into the design file, not only into the chat:
  later phases and reviewers read the file, not the conversation.
