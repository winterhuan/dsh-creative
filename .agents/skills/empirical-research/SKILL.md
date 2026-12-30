---
name: empirical-research
description: Investigate a consequential or uncertain product or engineering choice with evidence; use when unknown facts could change the recommendation, not for routine well-specified edits.
---

# Empirical research

Use this skill when a new request has a decision-relevant unknown, plausible alternatives with different costs, or a risk that warrants evidence beyond code inspection. Scale the work to the consequence and reversibility of the choice.

1. Read the relevant [project goals](../project-goals/SKILL.md), [design principles](../design-principles/SKILL.md), repository instructions, and active decision records.
2. State the decision to make, the important unknown, and what observation would change the recommendation. Set a scope, time or cost limit, and stop condition before broad investigation.
3. Choose the smallest evidence source that can answer the question. Options include source and history, tests, a disposable prototype, production-shaped measurement, real-client verification, user reports, or current external references.
4. Use the specialist workflow that owns the evidence. Examples include `benchmark-checklist` for performance claims, the repository's `verify` skill for real DSH behavior, and a subsystem's formal-verification skill for modeled concurrency or recovery guarantees.
5. Check the actual artifact or observation. Separate direct evidence from inference, record version and conditions when they matter, and state gaps that could change the result. Do not claim a proxy proves a user outcome.
6. Recommend an action only to the strength of the evidence. Report support, contradiction, or inconclusive evidence, with the relevant limitations. Stop when the decision is supported, the stop condition is reached, or the remaining uncertainty requires human judgment.
7. Put durable project outcomes in the project-goals document and durable engineering rationale in the existing Agent Note. Do not create a research report for a routine investigation; retain one only when its evidence must be independently reviewed or reused.

The human owns value priorities, acceptable losses, and authorization for irreversible or external actions. The agent owns bounded investigation, transparent evidence, reversible implementation, and verification.
