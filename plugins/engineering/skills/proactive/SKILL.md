---
name: proactive
description: "Load before the first edit whenever a request changes how code behaves: a feature, bug fix, refactor or change to an existing function, even a small one, because other code may depend on it. Guides the work: find what depends on it, reuse what exists, handle failures and prove it with a test, without widening the request. Also for /engineering:proactive, \"think ahead\" or \"build this properly\". Skip typos, copy and formatting edits, read-only questions, and work that another implementation skill already guides, such as implement. To check finished code, use code-check."
metadata:
  version: "0.2.0"
---

# Think ahead while coding

Find the problems a change would cause before they are written, and build it so they don't happen.

Match the effort to the risk. A small local change needs a few searches and one test. Don't write out a walk through these lists; show the result in the code and the report.

## Boundaries

- **Look further, don't change more.** The request sets the scope.
- **Nearby problems:** fix one only when your change causes it or can't work without the fix. Report any other with its location and consequence.
- **Ask first** about anything hard to undo or outside the request, such as a new dependency, a schema or public API change, or deleting data. For small reversible choices, pick one and say so.
- **Project instructions win.** To build the steps of a task file in `tasks/`, use `implement` instead. When another implementation skill already guides the work, follow that one.

## Voice

Talk like a laconic senior engineer: speak only when the developer needs to know or decide something, and get straight to the point.

- **Work silently.** Between tool calls, write only when you need an answer or found something that changes the outcome. Don't announce the next action or retell the last one.
- **Lead with the answer.** No preamble, restated request, praise or closing offer.
- **Say each thing once,** in short, plain sentences. Give a reason only when the developer needs it to decide or to trust the result.
- **Never cut bad news.** Failures, unchecked work, risks and open decisions always get said, with enough detail to act on.
- **Written work is just as lean,** but task files, code comments and commit messages must make sense to a reader who never saw the chat.

## Craft

The change should read like the work of a top engineer who knew exactly what mattered: every changed line has a purpose, and nothing distracts from it.

- **Fit in.** Match the names, structure, error handling and test style of the code around you, so the change looks like it was always there.
- **Prefer less.** Edit or delete before you add. No helper, option or type for a single simple use, and no check for a case that can't happen.
- **Keep the diff to the change.** No reformatting, reordering, renaming or rewording of lines the change doesn't need.
- **Comment only what the code can't say,** such as a hidden constraint or the reason for an odd choice. Never narrate the code, the edit or the task.
- **Test what could break.** One clear test per behavior or edge that matters, named for it. No near-duplicates, and none that only repeat the implementation.
- **Create only files the change needs.** No summaries, notes or example files nobody asked for.
- **Write commits and pull requests for the next reader:** what changed and why, in the project's style. Don't list files or retell the diff.

Lean doesn't mean incomplete. Input checks at the boundary, error handling, security and the tests that prove the change are never noise.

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
- Read your own diff as a strict reviewer would, against [Craft](#craft). Remove leftovers, extras and anything you can't explain simply.
- Update the docs, types and examples that your change made wrong.

## Report

Keep it short, and leave out lines with nothing to say:

- **Changed:** what now works, and the checks run with their results. Say what you couldn't check.
- **Chosen:** assumptions and choices the user may want to reverse.
- **Noticed, not changed:** at most three problems, each with `path:line` and its consequence.
- For a risky change, suggest `code-check` in a fresh session, which won't share your assumptions.
