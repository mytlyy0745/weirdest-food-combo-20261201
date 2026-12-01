// weirdest-food-combo-20261201 — make.fun text entry.
// Reads the single-sentence entry from entry.txt next to this script,
// checks it against the competition gate (UTF-8 text, 1-199 characters,
// not only whitespace, exactly one sentence), and writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output).
// Node 22, standard library only, deterministic.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 199;
const SOURCE_FILE = "entry.txt";
const OUTPUT_FILE = "entry.txt";

// A terminal mark followed by end-of-text, or by whitespace + a capital
// letter, marks the end of a sentence. Anything else (e.g. "a.m.") is
// treated as an abbreviation inside the sentence.
const SENTENCE_END = /[.!?](?=$|\s+[A-Z])/g;

const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, SOURCE_FILE);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = join(outDir, OUTPUT_FILE);

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(sourcePath, "utf8");
} catch (err) {
  fail(`cannot read ${SOURCE_FILE} next to main.ts: ${err.message}`);
}

const sentence = raw.trim();

// The gate counts Unicode code points, so spread into an array of them.
const length = [...sentence].length;

if (length === 0) {
  fail(`${SOURCE_FILE} is empty or contains only whitespace.`);
}
if (length > MAX_CHARS) {
  fail(
    `entry is ${length} characters, which is ${length - MAX_CHARS} over ` +
      `the ${MAX_CHARS}-character limit; shorten it.`,
  );
}

const ends = sentence.match(SENTENCE_END) ?? [];
if (ends.length === 0) {
  fail("entry does not end with a sentence mark (., ! or ?).");
}
if (ends.length > 1) {
  fail(
    `entry looks like ${ends.length} sentences; ` +
      "the competition wants exactly one sentence.",
  );
}
if (!/[.!?]$/.test(sentence)) {
  fail("entry must end with its sentence mark, with nothing after it.");
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, sentence + "\n", "utf8");

// Read the file back and confirm it is byte-identical to what we wrote.
const written = readFileSync(outPath, "utf8");
if (written !== sentence + "\n") {
  fail("verification failed: output does not match the entry.");
}

console.log(`wrote ${outPath} (${length} characters, 1 sentence)`);
