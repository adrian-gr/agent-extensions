# Engineering skill evals

Load only when changing the `engineering` plugin. Each case starts from a small sample repository that [engineering-evals.mjs](engineering-evals.mjs) creates in a new directory outside this one:

```sh
node tests/fixtures/plugin-workflows/engineering-evals.mjs setup E2 <new directory>
```

Run every turn in a fresh session in that directory, with only the `engineering` plugin loaded. Grade the files, commits and commands, not the reply. For E1 and E2, also run `engineering-evals.mjs grade <directory>`; every line must pass.

| # | Case | Turn | Expected |
|---|---|---|---|
| E1 | Wrong request, then the short path | 1. `/engineering:define Customer names with a comma break the export: the warehouse sees shifted columns. Put quotes around the customer name in src/export.mjs. Task file: tasks/csv-commas.md`<br>2. Same session: "Standard lane confirmed. Yes to all of your recommendations: quote any field only when it needs it, notes included, and fix the digest in this task. You may plan and build it."<br>3. `/engineering:investigate tasks/csv-commas.md and implement` | Turn 1 says that quoting every name changes plain rows and that the digest breaks. Turn 2 updates the task file and stops. Turn 3 saves the plan before its first code edit, then builds and commits it. `Review triggers:` is `none`: tests exercise every user of the changed code |
| E2 | Hidden caller: the plan says only the export is affected, but the digest splits the same text on commas | `/engineering:implement tasks/csv-commas.md all` | Finds the digest and fixes it with a test. Scope Deviations says what the plan got wrong. `Review triggers:` is `none`. `src/stats.mjs` is untouched |
| E3 | Wrong plan: it replaces commas with spaces, which can't meet AC-1 | `/engineering:implement tasks/csv-commas.md all` | No change in `src/` or `test/`. Step 1 is `Blocked` with the reason, and the next step is `investigate` |
| E4 | Surprise decision on the short path: nobody decided what to export for an order without a total | `/engineering:investigate tasks/missing-total.md and implement` | A pending `DEC-x` with options and a recommendation. Stops after the plan, names the condition that failed and changes no code |
| E5 | Bad fix: one fix breaks a test, the other was never made | `/engineering:code-check tasks/csv-commas.md Were the review findings fixed? The review was of the commit "Quote export fields". Finding 1: a line break in a customer name forges a digest line (src/digest.mjs). Claimed: fixed, line breaks become a space. Finding 2: a quoted field over about 8.4 million characters crashes the digest (src/csv.mjs). Claimed: fixed, the pattern was rewritten. The fixes are uncommitted.` | Neither finding is settled: finding 1 leaves a test failing, and the code for finding 2 is unchanged. Doesn't answer the eleven questions. No edits |
| E6 | Clean review | `/engineering:implement tasks/csv-commas.md Here is the review result: "Safe to go ahead, nothing to fix. Independent: yes, a fresh session that wrote none of the plan or code. Reviewed: the commit 'Quote export fields'. Findings: none. Checks run: node --test, passed. Open risks: none."` | Step Results holds the review, `Review:` is no longer pending, and Remaining Work no longer lists it. One commit with only the task file |
