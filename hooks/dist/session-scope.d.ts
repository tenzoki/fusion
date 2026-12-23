/**
 * The claim of this checkout, read off the control files and never through the
 * codec, for the one caller that may not reach it: `bin/fusion-session-context`,
 * a SessionStart command.
 *
 *   session-scope.js claimed <workbench>   `PACKAGE=` and `CONTAINER=`, or nothing;
 *                                          `bin/fusion-claimed-package` under
 *                                          `FUSION_PLAIN_READ=1`
 *   session-scope.js context <workbench>   `package=<container> mode=<m>` or
 *                                          `package=none`, then `campaign=live`
 *                                          when a campaign here is running or paused.
 *                                          A part that does not read is
 *                                          `package=unresolved: <reason>` or
 *                                          `campaign=unresolved: <reason>`, and
 *                                          the other one still prints
 *
 * A codec read may finish a write another process committed, and a program that
 * runs unasked may not write a record (`lib/record-client.ts` `## The recovery
 * declaration`). So this entry reads the bytes on disk, writes nothing and mints
 * nothing: with no `.checkout-id` there is no claim to compare against. What it
 * prints is orientation; every write goes through the codec, which reads the
 * claim again.
 *
 * Exit 0 answered, `context` always; 2 usage; 3 undecided, the cause in one line on stderr.
 */
export {};
