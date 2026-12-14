/**
 * The positional forms of `bin/fusion-record`, turned into the one request
 * the codec reads; the wrapper pipes the line this prints into the bundle.
 *
 *   record-args.js show <path>       {"op":"show","record":{"path":<control path>}}
 *   record-args.js list [<scope>]    {"op":"list"[,"scope":<scope>]}
 *
 * `<path>` is any form `lib/record-path.ts` resolves, against the workbench in
 * `FUSION_WORKBENCH`; with none set it is sent as given and the bundle answers
 * `unknown-scope` as it does for any request without a workbench. `<scope>` is
 * sent verbatim. The protocol is unchanged: this is Claude-side sugar over it.
 *
 * Exit 0 with the request on stdout; exit 2 with the reason on stderr and
 * nothing on stdout (a wrong argument count, or a path the resolver refused).
 */

import { controlPathOf } from "./lib/record-path.js";

function request(argv: string[]): { op: string; [k: string]: unknown } | string {
  const [op, ...rest] = argv;
  if (op === "list") return rest.length > 1 ? "list takes at most one <scope>" : { op, ...(rest.length === 1 && { scope: rest[0] }) };
  if (op !== "show" || rest.length !== 1) return "usage: fusion-record show <path> | list [<scope>]";
  const workbench = process.env.FUSION_WORKBENCH;
  if (workbench === undefined || workbench === "") return { op, record: { path: rest[0] } };
  const resolved = controlPathOf(workbench, rest[0]);
  return "error" in resolved ? resolved.error : { op, record: { path: resolved.ok } };
}

const r = request(process.argv.slice(2));
if (typeof r === "string") {
  process.stderr.write(`fusion-record: ${r}\n`);
  process.exit(2);
}
process.stdout.write(`${JSON.stringify(r)}\n`);
