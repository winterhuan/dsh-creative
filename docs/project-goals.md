---
description: Owner-stated direction, candidate outcomes, and the evidence needed to confirm project and subsystem goals.
---

# Project goals

English | [中文](project-goals.zh.md)

## Summary

This page records the owner's direction for agent autonomy and separates it from outcome candidates that still need confirmation. It does not replace task acceptance criteria, subsystem contracts, or engineering decisions.

## Table of Contents

- [Owner-stated direction](#owner-stated-direction)
- [Outcome candidates](#outcome-candidates)
- [Measurement record](#measurement-record)
- [Decision ownership](#decision-ownership)
- [Related docs](#related-docs)
- [Dev Note](#dev-note)

<a id="owner-stated-direction"></a>
## Owner-stated direction

The owner wants agents to become more autonomous as durable design principles and project goals are clarified and evaluated. The owner remains involved while those foundations are formed and tested. Greater autonomy depends on evaluation evidence; this direction does not delegate product priorities or human-owned decisions to the agent.

This is a qualitative direction. No autonomy threshold, evaluation sample, or acceptable error rate has been approved.

<a id="outcome-candidates"></a>
## Outcome candidates

These candidates are grounded in the owner's stated direction and current subsystem responsibilities. They are not approved priorities or measured goals.

| Focus | Candidate outcome | Evidence to collect | Status |
|---|---|---|---|
| Agent autonomy | Agents complete representative work within confirmed goals and constraints with less avoidable human intervention. | Repeated task evaluations, missed requirements, rework, human interventions, and time or cost. | Candidate; owner confirmation needed. |
| DSH workflows | People complete their intended tasks in supported DSH profiles and can recover from supported failures. | Real-client task completion, blocking failures, recovery, and user feedback. | Candidate; owner confirmation needed. |
| Student | Learners can continue relevant tasks while records retain source, response, verification, and correction basis. | Real-client resume journeys, record and reconciliation checks, and learner or parent feedback. | Candidate; owner confirmation needed. |
| Creative tools | Creators can finish intended work while preserving working material and relevant sources. | Real-client creation tasks, saved files, exports, resume behavior, and user feedback. | Candidate; owner confirmation needed. |

<a id="measurement-record"></a>
## Measurement record

The candidates above have no owner-approved baseline or target. Existing docs define current behavior and task acceptance, which do not by themselves establish ongoing user outcomes.

Before adopting a measurable goal, record its user or subsystem, intended outcome, primary evidence source, collection method, baseline period, target or decision threshold, guardrail, owner, and review date. Mark unavailable values as unknown. Keep feature-level acceptance criteria with the relevant task or subsystem specification.

<a id="decision-ownership"></a>
## Decision ownership

The human confirms outcome priorities, acceptable tradeoffs, and success thresholds. The agent can gather evidence and draft candidates, but must not promote a candidate, set a threshold, or reorder priorities from implementation details alone. Update this page when the human confirms a goal, and update the owning subsystem doc or Agent Note when its contract or rationale changes.

<a id="related-docs"></a>
## Related docs

- [Repository instructions](../AGENTS.md) define project scope and engineering constraints.
- [Domain docs](agents/domain.md) define document ownership and active-decision rules.
- [Subsystem index](subsystems/README.md) links to each subsystem's current responsibilities and contracts.
- [Workspace reference](developer/workspace.md) defines plugin ownership, build commands, and verification expectations.

<a id="dev-note"></a>
## Dev Note

This page records project direction and goal-confirmation state. Owning subsystem docs and Agent Notes remain authoritative for current behavior and engineering rationale.
