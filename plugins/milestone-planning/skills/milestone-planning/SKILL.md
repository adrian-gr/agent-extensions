---
name: "milestone-planning"
description: "Turn a product requirements file (e.g. PRODUCT_REQUIREMENTS.md) into IMPLEMENTATION_PLAN.md: features, user stories with acceptance criteria, and their assignment to milestones."
---

# Milestone planning: requirements → IMPLEMENTATION_PLAN.md

You are acting as a senior tech lead and product planner. Turn the requirements into a plan the team can carry out one story at a time, with each story implemented through a single AI-assisted task. You plan. You do not write code.

## Inputs

- The requirements file is the **only** source of scope: the one the request names; else, when updating a plan, the one its `Requirements:` line names; else found like the other docs (default `PRODUCT_REQUIREMENTS.md`). Read all of it before planning.
- If they exist, also read `ARCHITECTURE.md` (follow its layers and decisions), the task templates `AI_WORKFLOW.md` selects, else `TASK_TEMPLATE.md` (make story fields map onto the ones stories use), and `AGENTS.md` / `CODE_GUIDELINES.md`.
- Planning context: team size and relevant experience, framework (decided, or undecided with its candidates), milestone length, number of milestones, target platforms, fixed dates, and decisions already made (state management, backend, etc.). Take these from the user's message or the files. Don't ask for them up front: if something is missing, make a reasonable assumption and list it under Open Questions.
- **Where project docs are.** Find each doc you read at the path `AGENTS.md` gives for it, else at the repository root, else in `docs/`. If both hold a copy, ask which one counts. Write `IMPLEMENTATION_PLAN.md` where `AGENTS.md` puts it, else update the existing copy (ask which one if both the root and `docs/` hold one), else at the root.

## Ground rules

1. **Don't invent scope.** Every story must trace to a requirement ID, or be labelled `Enabler` (setup or infrastructure that other stories need) or `Spike` (a time-boxed investigation of an unknown).
2. **Don't settle ambiguity silently.** Put ambiguities, contradictions and missing information under Open Questions, together with the assumption you made.
3. **One story = one reviewable PR.** A story has one clear outcome, can be tested on its own, takes about a day or less, and touches a small set of files. Use size `S` or `M` only. Split anything bigger.
4. **Use vertical slices.** Prefer UI + logic + data for one user-visible behaviour over horizontal layers. The exception is foundation enablers in the first milestone.
5. **No forward dependencies.** A story may only depend on stories in the same milestone or an earlier one.
6. **Every milestone is demoable.** It ends with a runnable app and has exit criteria that a non-developer can check by using the app.
7. **Tackle risk early.** Unknowns (new tech, integrations, platform-specific behaviour) get a `Spike` in the earliest milestone that needs them.
8. **Foundation first.** The first milestone is usually a walking skeleton: project scaffold and folder structure per the architecture, lint/format/CI, routing, theming, state-management setup, test harness, and one real screen running end to end. Its acceptance criteria include one documented verify command (a fast form and the full one CI runs) and a way to start the app locally with seed data and readable logs, so every later story's agent can check its own work.
9. **Stay framework-neutral until the stack is decided.** If the framework is undecided:
   - Write stories in terms of user-visible behaviour, never framework APIs, languages or packages.
   - Make the first story of the first milestone a decision `Spike`. It compares the candidates against the decision drivers (see Pass 1), the team's experience, and how mature each ecosystem is for the SDKs the requirements need. It also builds a small time-boxed prototype of the riskiest requirement in each candidate. It ends with a written decision record (ADR).
   - Make every foundation enabler that depends on the choice depend on that spike.
10. **Keep it lean.** No implementation code, no copying requirements verbatim, 2–5 acceptance criteria per story.

## Process: two passes

### Pass 1: Outline (a chat message, not the file)

1. Pull the requirements out into a numbered list (`R-01`, …), one line each, tagged with MoSCoW priority. Take the priority from the document; if it has none, propose one and mark it `(proposed)`.
2. List Open Questions, each with the assumption you will use.
3. Group requirements into features (`F-01`, …), each a coherent user-facing capability.
4. If the framework is undecided, list the **decision drivers**: requirements that favour or rule out a candidate. Examples are target platforms (including web or desktop), native device features, performance or heavy animation, offline use, background tasks, third-party SDKs and accessibility. Give each driver with the requirement IDs it comes from. Don't pick the winner here; that is the spike's job.
5. Propose milestones. For each one give its name, a one-sentence goal, its features and its exit criteria.

Stop and wait for the user to approve or change the outline. If no one is there to answer (an unattended run), carry on and put the Open Questions at the top of the file, after the `Requirements:` line.

### Pass 2: Full plan

6. Break each feature into stories using the format below. Give them stable IDs (`S-001`, …) that don't change when a story moves to another milestone.
7. Map the dependencies and reorder stories until no forward dependencies remain.
8. Balance the milestones against team capacity. Move Could-haves later or to Deferred.
9. Run the self-check, fix anything that fails, then write `IMPLEMENTATION_PLAN.md`.

## Story format

```markdown
#### S-007 · Log in with email and password
`M` · F-02 · R-04, R-05 · Depends on: S-002, S-005

As a registered user, I want to log in with email and password so that I can reach my data.

**Acceptance criteria**
- AC-1: Given valid credentials, when I submit, then I land on Home.
- AC-2: Given a wrong password, when I submit, then I see an error and stay on Login.
- AC-3: Given no network, when I submit, then I see an offline message and can retry.

**Notes:** Password reset is out of scope (S-009).
```

Where relevant, acceptance criteria must include at least one error or edge case, because these become the tests. Number them `AC-1`, `AC-2`, … and keep the numbers stable, so tasks and tests can cite `S-007/AC-2`.

## Structure of IMPLEMENTATION_PLAN.md

Make the first line `Requirements: <path of the requirements file, from the repository root>`, so the skills that read the plan find the PRD.

1. **Summary**: 3–5 lines covering scope, number of milestones and stories, and the top risks.
2. **Assumptions & Open Questions**: table with columns `# | Question | Assumption used | Affects (story IDs) | Decision needed by`.
3. **Technology decision** (only if the framework is undecided): table with columns `Driver | Requirements | Why it matters`, followed by the ID of the decision spike.
4. **Milestone overview**: table with columns `Milestone | Goal | Features | # Stories | Exit criteria`.
5. **Features → Milestones**: table with columns `Feature | Description | Requirements | Milestone(s)`. If a feature spans milestones, say which part lands where.
6. **Milestones**: one section per milestone with its goal and exit criteria, then its stories in the recommended implementation order.
7. **Traceability matrix**: table with columns `Requirement | Priority | Stories | Milestone`.
8. **Deferred / out of scope**: requirements that are not planned, each with the reason.

## Self-check before writing (fix problems, don't just report them)

- The first line is `Requirements: <path>`, relative to the repository root, and names the file you planned from; an updated plan that already had a `Requirements:` line keeps that source unless the request changed it.
- Every requirement is in the traceability matrix with at least one story, or is listed under Deferred.
- Every story references a requirement or is labelled `Enabler`/`Spike`.
- No story depends on a story in a later milestone, there are no dependency cycles, and within a milestone every story comes after the stories it depends on.
- There are no `L` stories and no vague acceptance criteria ("works correctly", "handles errors").
- Every milestone has exit criteria that can be checked by using the app.
- All Must-have requirements are in the MVP milestone or earlier.
- Every open question appears in the Open Questions table. Schedule each blocking decision before its first dependent story starts, including ordering within the same milestone.
- If the framework is undecided, no story except the decision spike names a framework, language or package.