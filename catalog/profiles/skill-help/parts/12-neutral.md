
1. **Use the launcher.** If you installed via the HTTPS installer, `fusion` runs an agent: bare `fusion` invokes the orchestrator; `fusion code-implementer`, `fusion implementation-planner`, etc. dispatch a specific agent directly. Add `--yolo` to clear permission prompts (`fusion --yolo code-implementer`). If you installed via the Claude Code marketplace, start an agent directly with `claude --agent fusion:orchestrator`.

2. **Say what you want.** The session plans, changes, tests and commits by itself, in one thread, and reports once at the end. It asks only where the answer is yours: an unclear goal, a contradiction, a destructive step. You do not pick an agent. If you want a role's work, name it:
   - a written plan for work over several packages → **implementation-planner**, or **requirements-designer** if the goal itself needs working out
   - a review of code or data → **reviewer**; it also runs before a release and on changes to security, stored data, locking or public interfaces
   - a customer document, deck or translation → **document-editor**
   - a study before work, or tracing a failed run → **analyst**
   - a second opinion → **consultant**
