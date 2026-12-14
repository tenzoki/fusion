## Where this work stops

<The conditions under which this work is finished, and any precondition a later act — a release, a tag, a closure — must satisfy first. One clause per condition, each answerable yes or no. A conditional whose antecedent is a measurement this plan performs is a clause here, never an acceptance criterion; one whose condition never arose is annotated inline, `(condition did not arise: one clause)`.>

## Data Structures

<New types, interfaces, schemas if any>

## API Changes

<New endpoints, modified signatures if any>

## Testing Strategy

<What tests to add, how to verify>

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| ... | ... |

## Open Questions

- [ ] <Question needing clarification>
```

(The **Decidability** line is mandatory and is never left empty. It is defined in `rules/critical-stance.md` §4, which also says what to do when the answer is no. The label reads `**Decidability:**` in every project, a `de` one included: it is defined in this shipped template, which is an exempt surface, while the plan body under it follows the artefact language. See `rules/fusion-workbench-conventions.md` `## Project language`.)

(**The stopping section is mandatory and is never left as the angle-bracket placeholder**, the same standing `**Decidability:**` has; it says where this plan's own work stops. **Its heading is verbatim, `## Where this work stops`** — the noun is the one the check matches on and it is renamed with the check, not here. **A check reads it for presence, never for substance.** `hooks/lib/__tests__/plan-stopping-section-lint.test.ts` fails the suite when a live plan's section is absent, empty, or still the bare placeholder, and it judges no clause. Whether a clause is the right one is a human answering the orchestrator's question at the closing approval, which reads the section back clause by clause, and that remains the whole of that enforcement. The split is what makes the check buildable at all: whether a heading carries a body is settled by reading the file, and whether a stopping condition is correct is not. Write clauses accordingly. Measured: a plan made its own review pass a precondition of the tag, v10.0.0 was tagged and pushed without the pass, and only a post-release reconciliation noticed. Binding decision: fusion's own record `260817-1613_*_does-a-plan-stated-precondition-get-any-mechanism-or-is-it-read-by-a-human-or-not-at-all.md`.)

## Design Principles

Plans must align with the rules loaded in Setup step 2. The defaults below hold even when no project-local rules add specifics:

- **Simplest solution.** No premature abstractions.
- **Single responsibility.** Clear module boundaries.
- **One-way dependencies.** No cycles.
- **Testability.** Design for injection.
- **No hidden deps.** Everything explicit.

