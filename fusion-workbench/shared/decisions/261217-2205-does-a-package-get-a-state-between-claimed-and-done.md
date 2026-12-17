# Does a package get a state between `claimed` and `done` for work that is built and not yet closed?

---
**Domain:** code
**Filed by:** orchestrator, Kai Stalmann <ks@qantr.com>
**Cross-references:** 261214-2148-who-judges-a-plans-stop-conditions-and-what-does-built-but-unclosed-work-say-about-itself.md; 261115-2310-how-does-the-prior-request-log-stop-growing-once-request-82-is-answered.md

---

## Question

Part (a) of `261214-2148-who-judges-a-plans-stop-conditions-and-what-does-built-but-unclosed-work-say-about-itself.md`, split off because the user ruled part (b) there and deferred this one, and one record carries one state. In the pilot a package whose work was finished still read `claimed`, and "Is the import finished?" was answered correctly in 1 of 6 runs.

## Options

1. **A state `built`** (plan complete, closure pending), proposed to Prior as a contract change, because `codec/contract/transitions.json` is shared with it.
2. **No new state.** Only the closure offer of 13.6.2 lowers the number of packages left `claimed`.

---
Deferred: the wider discussion of the pilot's design ranks (4 and 7) — option 2 holds until then; ruled by user, Kai Stalmann <ks@qantr.com>
