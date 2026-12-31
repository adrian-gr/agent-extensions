---
name: proactive
description: "Load before the first edit whenever a request changes how code behaves: a feature, bug fix, refactor or change to an existing function, even a small one, because other code may depend on it. Guides the work: find what depends on it, reuse what exists, handle failures and prove it with a test, without widening the request. Also for /engineering:proactive, \"think ahead\" or \"build this properly\". Skip typos, copy and formatting edits, read-only questions, and work in a task phase, `one cycle` included (the task skills cover this). To check finished code, use code-check."
metadata:
  version: "0.1.0"
---

# Think ahead while coding

Find the problems a change would cause before they are written, and build it so they don't happen.

Match the effort to the risk. A small local change needs a few searches and one test. Don't write out a walk through these lists; show the result in the code and the report.

## Boundaries

- **Look further, don't change more.** The request sets the scope.
- **Nearby problems:** fix one only when your change causes it or can't work without the fix. Report any other with its location and consequence.
- **Ask first** about anything hard to undo or outside the request, such as a new dependency, a schema or public API change, or deleting data. For small reversible choices, pick one and say so.
- **Project instructions win.** For a task file in `tasks/` or a running task phase, `one cycle` included, use the `task` skills instead when they are installed; they already include these questions.

## Before writing

1. State the real problem and how you will know it is solved. For a bug, reproduce it and find the cause first.
2. Search for everything that uses what you will change: callers, tests, stored data, other packages. Note what must keep working.
3. Look for an existing helper or pattern, in the code, the standard library and installed dependencies. Find the module that owns this responsibility.
4. Confirm unfamiliar functions, options and endpoints in the installed version, from its source, types or official documentation, not from memory.
5. Name the one or two likeliest ways this goes wrong, and start with the riskiest part.

## While writing

- **Small steps.** Make the smallest change that solves the problem, and check each step as you go.
- **Failure.** Handle slow, missing, empty and invalid input where it enters. Don't swallow errors or leave work half finished.
- **Misuse.** Check permissions where the user can't bypass them, such as on the server. Keep secrets and personal data out of code and logs.
- **Growth.** Avoid a query, request or full scan per user or row when a simple alternative exists. Don't add caches, flags or layers for needs nobody has stated.
- **Tests.** Write the test that fails without your change. Never weaken a test, lint rule or CI step to pass.
- **Undo.** When a change can't be reverted, such as a data migration, settle the safeguard before running it.
- **Visibility.** Make the likeliest failure show up through the logging or error reporting the project already has.
- **Wrong track.** If the evidence contradicts your approach, stop and rethink instead of patching around it. If that changes what was asked for, tell the user first.

## Before finishing

- Run the project's checks for the code you touched.
- Read your own diff. Remove leftovers, extras and anything you can't explain simply.
- Update the docs, types and examples that your change made wrong.

## Report

Keep it short, and leave out lines with nothing to say:

- **Changed:** what now works, and the checks run with their results. Say what you couldn't check.
- **Chosen:** assumptions and choices the user may want to reverse.
- **Noticed, not changed:** at most three problems, each with `path:line` and its consequence.
- For a risky change, suggest `code-check` in a fresh session, which won't share your assumptions.
