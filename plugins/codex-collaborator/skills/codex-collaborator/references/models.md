# Model and effort

How to settle the model and effort of a job. Which model suits a step is `model-advice`.

Resolve each route once per unchanged checkout, configuration, band and phase, and again after settings change or the hook refuses a call.

1. **Model.** Claude Fable and GPT Astra are banned in every stage. Take the first that applies:
   1. for a recheck, the original reviewer's recorded model, passed explicitly. If it is unknown, the developer decides or a new eligible review is needed; don't substitute one;
   2. the developer's explicit choice or the approved plan;
   3. the band's model, for a direct companion `task`;
   4. the route's configured default, resolved with `CODEX_HOME`, the active profile and project overrides.

   Check availability against the installed route and the account's model list when you can. Stop if eligibility is unknown or the model is unavailable.
2. **Effort.** Controlled review and recheck need high or above, and the band's effort is a floor for a direct companion `task`. Use the explicit choice when it meets both floors, and raise a conflict before dispatch when it doesn't. Otherwise use the band's value, or the configured default, raised to the stage minimum. If the route can't prove the minimum, pass a supported value that meets it or leave the required review outstanding.
3. **Pass** `--model` for any selected override and `--effort` for any explicit or raised value. Leave a flag unset when a qualifying default applies. Never retry with a guessed slug or switch models silently.
4. **Record** the vendor, model and effort observed at dispatch or in the resolved configuration, and `unknown` for what you can't verify. A review whose observed settings break a gate doesn't count.

**On the Claude side,** a required review needs a fresh context with enforced read-only access. A named model on a subagent or session counts only if the host can establish the model and effort that ran. Stock `/codex:review` is supplementary and gets no band enforcement.
