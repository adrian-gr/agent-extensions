# Model and effort

Load before the first Codex dispatch of a session, after a Codex config change, or
when choosing a model or effort. Model lineups change quickly; the notes below are
2026 practitioner reports, not benchmarks.

## Rules

1. **Ban.** Never use Claude Fable or GPT Astra models in any stage (developer
   decision, 2026-12-02). Only the developer can lift this ban by changing this rule.
2. **Claude check.** Read the current Claude model from the session context. If it is
   banned, tell the developer before starting the stage. Never pass a banned `model`
   to an `Agent` subagent.
3. **Codex check, per route.** Before the first dispatch on each route (rescue, native
   `/codex:review`) and after any config change, establish the effective Codex model:
   an explicit approved `--model`, or a recheck's recorded model (rule 4), wins; otherwise read `model` in the active
   `~/.codex/config.toml` profile, and check project `.codex/config.toml` overrides
   in the checkout. Check any slug against `~/.codex/models_cache.json`. Reuse the
   result while config and route are unchanged. If the model is banned or cannot be
   established, stop that route and ask the developer for an allowed model, then pass
   it as `--model`. A recheck never substitutes a model: when its original review
   recorded none, or that model is banned or no longer listed, the recheck can't run
   and the required review stays outstanding until the developer decides. Do not infer
   the model from a tool or plan name.
4. **Explicit choice.** Otherwise the developer's explicit model or effort choice wins.
   The rescue wrapper passes `--model` and `--effort` only when the request names
   them, so add them only when the developer named them or approved a plan that
   states them. Without that, leave both unset and the Codex config applies. Exception:
   a recheck passes the model its original review recorded (SKILL.md §6.4), after
   rule 1.
5. **Claude model per stage.** Claude cannot switch its own session model, but an
   `Agent` subagent accepts a `model` override (`opus`, `sonnet`, `haiku`). Use it for
   fresh-context review and mechanical verification; otherwise recommend a switch to
   the developer.

## Defaults

| Agent | Default | Raise when |
|---|---|---|
| Claude | Opus 5.5 for requirements, planning and design; Sonnet 5.5 for Lightweight work, mechanical verification and Standard fresh-context review | Opus for Controlled fresh-context review |
| Codex | Config model, effort `low` for fully specified slices and corrections; `medium` for investigation drafts, plan audits and reviews | `medium` when the spec leaves design choices; `high` for Controlled reviews and recovery diagnosis |

Start at the default and raise effort only when the quality gain is worth the time
and tokens; context size and turn count usually cost more than effort.

## Observed strengths (practitioner reports, unverified)

- **Claude:** unclear requirements, design synthesis, UI fidelity, edge cases in
  review. May leave dead code and stale comments.
- **Codex (Sol):** precise implementation, backend and schema work, terminal-heavy
  runs, debugging, spotting under-specified plans and over-engineering. Builds the
  literal spec, so plan gaps become code gaps; weaker on UI.
- **Codex Terra:** lower cost per token; weaker visual judgment. Use only as an
  optional pre-screen or for mechanical slices the developer approves.

Sources: ideius.com "Claude vs GPT for coding", dev.to (rapls, sebastian_chedal),
kareemf.com part 3, OpenAI Codex best practices and model guides.
