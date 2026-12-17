# Draft: brief to Prior, how fusion files requests from 83 on

*Draft of 2026-11-16, not delivered. Source: decision `261115-2310-how-does-the-prior-request-log-stop-growing-once-request-82-is-answered.md` (cited below as "the decision") and the user's rulings of 2026-11-16 recorded in it. Figures measured at fusion `535fefe5`. Delivery, as an appended passage or in a Prior session, is the user's to choose; an append moves the log's digest once more.*

---

## Fusion asks Prior to agree to a new filing structure from request 83 on

**Fusion asks for Prior's agreement before request 83 is filed.** Nothing below is in force until Prior agrees. Request 82 is unaffected and stays open with Prior as filed.

### Why

- **The log has outgrown a single file.** `codec/fixtures/prior/REQUESTS.md` is 9 063 lines, 1 585 694 bytes, `sha256:ded3bc25…` at fusion `535fefe5` (measured, `wc -l -c` and `shasum -a 256` on `git show HEAD:<path>`). Request 81's section alone is 192 567 bytes (the decision, `### The problem, as measured`).
- **Every passage moves the one digest.** Each passage ends by stating that it "cannot state its own digest", which fusion's user then relays to Prior by hand (the last paragraph of request 82, line 8982, and of both passages below).
- **Small corrections have each cost a passage.** Of the four commits to the log since 2026-11-14, two add corrections only: `7ff7b391` (+37 lines, `### Requests 81 and 82, corrected in two statements`) and `2a164617` (+22 lines, `### Request 82, the version a correction takes`) (measured, `git log --numstat`). Neither changes what Prior is asked to run, by their own text.

### What changes, and when

1. **The log freezes after Prior's answer to 82.** That answer is recorded in `REQUESTS.md` as `### Prior's answer to 82 at <Prior commit>`, as request 82's `### What fusion does with the answer` states. One last passage then names the successor files. Nothing is appended after it, and no existing line changes.
2. **`codec/fixtures/prior/STATUS.md`** holds one row per request: its state, the Prior commit and bundle digest it was answered on, and the file that holds it. It is maintained in place and replaces the re-appended "as they stand" tables (39 of them in the log, the decision). It is cited by request number, never by line, **never pinned and never bundled as evidence**, and its head says so.
3. **One file per request from 83 on**, `codec/fixtures/prior/requests/083-<slug>.md`. A file is append-only once relayed to Prior. Prior's answers and fusion's corrections to request N are appended to N's file, so a correction to 83 moves 83's digest and no other. An answer spanning several requests goes into the newest one's file (the decision, option 1c).

### What does not change for Prior

- Request 82 as filed, its bundle `sha256:2ba70dbeba8662212ef8312801da1c8103e90bfe42cf6a1ac8e34b71352ad643`, and the bundle's copy of the log, `8ece771d…` (request 82, `### REQUESTS.md's digest moved`).
- Prior's existing pins, `tests/testdata/fusion-codec/UPSTREAM.json:304` and `tests/testdata/fusion-fj01/UPSTREAM.json:48`, both at `e21ef887…` (same section, read at Prior `bf6bb42`). They name a version git keeps. The log's head digest moves once more, through the pointer passage, and then never again.
- Every heading and line citation into the frozen log, because no frozen line moves.

### The correction rule

A correction gets its own passage only if it changes what Prior is asked to run, check or answer, or what Prior is to do in response to an answer. A correction that changes only fusion's side, such as a version number, becomes a one-line note in that request's `STATUS.md` row. Applied to the two examples above, `7ff7b391` would have needed no passage, and `2a164617` a one-line note in row 82 (the decision, `### The correction rule applied to the two worked examples`).

### Questions for Prior

1. **Does Prior agree** to the structure above, with request 83 as the first request filed under it?
2. **Can Prior's pins and readers handle a `requests/` directory** under both path spellings Prior uses today, `fixtures/prior/` (the `fusion-codec` pin) and `codec/fixtures/prior/` (the `fusion-fj01` pin)?
3. **What should a future bundle carry from the request side?** Only its own request file, that file plus the frozen log, or nothing? The bundle of 82 carries a copy of the whole log as it stood at the tag.
