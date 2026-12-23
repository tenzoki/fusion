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

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { git } from "./lib/git.js";
import { CAMPAIGN_STORE, CONTAINER_STORE } from "./lib/stores.js";

interface Claimed {
  container: string;
  mode: string;
}

/** The directories of `store` that hold `file`, in order. */
function directories(workbench: string, store: string, file: string): string[] {
  const base = join(workbench, store);
  if (!existsSync(base)) return [];
  return readdirSync(base)
    .sort()
    .filter((dir) => existsSync(join(base, dir, file)));
}

/** One control file, parsed. One that is no JSON object throws, naming itself. */
function control(workbench: string, store: string, dir: string, file: string): Record<string, unknown> {
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(join(workbench, store, dir, file), "utf-8"));
  } catch {
    throw new Error(`${store}/${dir}/${file} does not parse`);
  }
  if (typeof json !== "object" || json === null || Array.isArray(json)) throw new Error(`${store}/${dir}/${file} holds no JSON object`);
  return json as Record<string, unknown>;
}

const reason = (e: unknown): string => (e instanceof Error ? e.message : String(e)).split("\n")[0];

/** What `context` prints: each part read on its own, so a failure costs its own line and no other. */
function context(workbench: string): string[] {
  const out: string[] = [];
  try {
    const held = claimed(workbench);
    out.push(`package=${held === null ? "none" : `${held.container} mode=${held.mode}`}`);
  } catch (e) {
    out.push(`package=unresolved: ${reason(e)}`);
  }
  let live = false;
  const failed: string[] = [];
  try {
    for (const dir of directories(workbench, CAMPAIGN_STORE, "campaign.json")) {
      try {
        const { state } = control(workbench, CAMPAIGN_STORE, dir, "campaign.json");
        live ||= ["running", "paused"].includes(String((state as { state?: unknown } | null)?.state));
      } catch (e) {
        failed.push(reason(e));
      }
    }
  } catch (e) {
    failed.push(reason(e));
  }
  return [...out, ...(live ? ["campaign=live"] : []), ...failed.map((f) => `campaign=unresolved: ${f}`)];
}

function claimed(workbench: string): Claimed | null {
  if (!existsSync(join(workbench, "workbench.json"))) {
    throw new Error(`the workbench at ${workbench} is in the old Markdown format; run /fusion:migrate`);
  }
  let mine: string;
  try {
    mine = readFileSync(join(workbench, ".checkout-id"), "utf-8").trim();
  } catch {
    return null;
  }
  if (git(workbench, ["rev-parse", "--is-inside-work-tree"]) === null) return null;
  const held = directories(workbench, CONTAINER_STORE, "package.json")
    .map((dir) => ({ dir, json: control(workbench, CONTAINER_STORE, dir, "package.json") }))
    .filter(({ json }) => json.status === "claimed" && (json.claim as { checkout_id?: unknown } | null)?.checkout_id === mine);
  if (held.length > 1) {
    throw new Error(`this checkout claims more than one work package (${held.map((h) => h.dir).join(", ")}); release all but one`);
  }
  if (held.length === 0) return null;
  return { container: held[0].dir, mode: String((held[0].json.mode as { value?: unknown } | null)?.value ?? "ordinary") };
}

function main([sub, workbench]: string[]): number {
  if ((sub !== "claimed" && sub !== "context") || !workbench) {
    process.stderr.write("usage: session-scope.js claimed|context <workbench>\n");
    return 2;
  }
  if (sub === "context") {
    process.stdout.write(`${context(workbench).join("\n")}\n`);
    return 0;
  }
  const held = claimed(workbench);
  if (held !== null) process.stdout.write(`PACKAGE=${CONTAINER_STORE}/${held.container}/${held.container}.md\nCONTAINER=${CONTAINER_STORE}/${held.container}\n`);
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (e) {
  process.stderr.write(`${reason(e)}\n`);
  process.exitCode = 3;
}
