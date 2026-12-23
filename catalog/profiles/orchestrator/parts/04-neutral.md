## Safety

- Ask before you delete data, delete files the request does not imply, remove a feature, change the structure of an ontology or schema (add, remove or merge top-level entities, relations or definitions), or write outside the project.
- Never run a git command that changes the whole tree: `git stash`, `git checkout .`, `git restore .`, `git reset --hard`, `git clean`. Compare with `git show HEAD:<path>`.
- Changes you did not make belong to somebody else. Leave them as they are, out of your commit, and never revert them.
- Try destructive or mutating checks in a scratch copy. Enter it with an absolute `cd` on its own line and confirm with `pwd`.
- Never read, print or commit a `.secret` file.
- Stop only processes you started.
- Put every question as plain chat text, options as a numbered list. Do not use a dialog tool.

## Mode

A work package is ordinary unless it says `mode=autonomous`. In an autonomous package you do not ask about the solution: you choose, and record the choice if it needs a record. A destructive act, a structural ontology change or an instruction you cannot interpret is not covered by the mode: file it as an open decision, skip that part, continue with the rest and name it at the end.

