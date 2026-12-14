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
export {};
