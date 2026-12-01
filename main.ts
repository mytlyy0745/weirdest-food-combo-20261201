// weirdest-food-combo-20261201 — make.fun text entry.
//
// The entry lives in entry.txt next to this file. This program checks it
// against the competition gate (UTF-8 text, 1-199 characters, exactly one
// sentence, not blank) and copies it to $MAKEFUN_OUTPUT_DIR/entry.txt
// (or /output when that variable is unset), then reads the copy back and
// proves it is byte-identical and still passes the gate. Any failure
// exits non-zero with the reason on stderr. Node 22, stdlib only.

import * as nodeFs from "node:fs";
import * as nodePath from "node:path";
import { fileURLToPath } from "node:url";

const GATE_MIN_CHARS = 1;
const GATE_MAX_CHARS = 199;

// A terminal mark counts as a sentence end when it finishes the text or
// is followed by whitespace and a capital letter; anything else (such as
// "a.m.") is an abbreviation inside the sentence, not a second sentence.
const SENTENCE_END = /[.!?](?=$|\s+[A-Z])/g;

function fail(reason: string): never {
  console.error(`gate rejected: ${reason}`);
  process.exit(1);
}

function scriptFolder(): string {
  return nodePath.dirname(fileURLToPath(import.meta.url));
}

function loadEntry(): string {
  const entryPath = nodePath.join(scriptFolder(), "entry.txt");
  let raw: Buffer;
  try {
    raw = nodeFs.readFileSync(entryPath);
  } catch (err) {
    fail(`cannot read entry.txt next to main.ts: ${(err as Error).message}`);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(raw!);
  } catch {
    fail("entry.txt is not valid UTF-8");
  }
}

function checkEntry(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length === 0) fail("entry is blank or whitespace only");
  if (trimmed.includes("\n") || trimmed.includes("\r")) {
    fail("entry must be a single line");
  }
  // The gate counts Unicode code points, so spread into an array of them.
  const charCount = [...trimmed].length;
  if (charCount < GATE_MIN_CHARS || charCount > GATE_MAX_CHARS) {
    fail(
      `entry is ${charCount} characters, gate allows ` +
        `${GATE_MIN_CHARS}-${GATE_MAX_CHARS}; shorten it by ${charCount - GATE_MAX_CHARS}.`,
    );
  }
  const ends = trimmed.match(SENTENCE_END) ?? [];
  if (ends.length === 0) {
    fail("entry does not end with a sentence mark (., ! or ?).");
  }
  if (ends.length > 1) {
    fail(
      `entry looks like ${ends.length} sentences; ` +
        "the competition wants exactly one sentence.",
    );
  }
  if (!/[.!?]$/.test(trimmed)) {
    fail("entry must end with its sentence mark, with nothing after it.");
  }
  return trimmed;
}

function publishEntry(checked: string): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  nodeFs.mkdirSync(outDir, { recursive: true });
  const outPath = nodePath.join(outDir, "entry.txt");
  // Keep the trailing newline so the published file stays byte-identical
  // to the committed entry.txt, which also ends with one.
  const payload = checked + "\n";
  nodeFs.writeFileSync(outPath, payload, "utf-8");
  const written = nodeFs.readFileSync(outPath, "utf-8");
  if (written !== payload) {
    fail("verification failed: published entry.txt differs from the entry.");
  }
  const recount = [...written.trim()].length;
  if (recount !== [...checked].length) {
    fail(`recount mismatch on published file: ${recount} vs ${[...checked].length}`);
  }
  // Re-run the full gate on the published copy, not just the character
  // count, so a write that silently altered the text cannot slip through.
  if (checkEntry(written) !== checked) {
    fail("published entry.txt no longer matches the checked entry");
  }
  console.log(`wrote ${outPath} (${[...checked].length} characters, 1 sentence)`);
}

publishEntry(checkEntry(loadEntry()));
