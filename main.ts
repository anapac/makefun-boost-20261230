// Wednesday waypoint chart for the 30 December 2026 Boost round.
// Reads POSTS.json beside this file, walks the four hourly quote
// links as waypoints, and prints a compact chart summary.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const parsed: unknown = JSON.parse(readFileSync(join(here, "POSTS.json"), "utf8"));

if (typeof parsed !== "object" || parsed === null) {
  throw new Error("POSTS.json must be an object");
}
const list = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(list)) {
  throw new Error("POSTS.json must hold a posts array");
}
if (list.length > 4) {
  throw new Error("at most four posts belong in this round");
}

const waypoints: bigint[] = list.map((entry) => {
  if (typeof entry !== "string") throw new Error("post entries must be strings");
  const found = entry.match(/^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/(\d+)$/);
  if (!found) throw new Error(`unexpected post link: ${entry}`);
  return BigInt(found[1]);
});

const seen = new Set<string>();
let widestLeg = 0n;
let shortLegs = 0;
for (let i = 0; i < waypoints.length; i += 1) {
  const key = waypoints[i].toString();
  if (seen.has(key)) throw new Error(`waypoint repeated: ${key}`);
  seen.add(key);
  if (i > 0) {
    const leg = waypoints[i] - waypoints[i - 1];
    if (leg <= 0n) throw new Error("waypoints must move forward in time");
    if (leg > widestLeg) widestLeg = leg;
    // Hourly posts sit far apart in id space; a leg under a million
    // would mean two links landed almost together, so flag the count.
    if (leg < 1000000n) shortLegs += 1;
  }
}

// Bearing folds the last six digits of each id with its position,
// starting from today's date, so reordering links changes it.
let bearing = 30;
waypoints.forEach((id, position) => {
  bearing = (bearing * 37 + Number(id % 1000000n) + (position + 1) * 101) % 999983;
});

console.log(
  `Wednesday waypoint chart: ${waypoints.length} post(s), widest leg ${widestLeg}, ` +
    `short legs ${shortLegs}, bearing ${bearing}`,
);
