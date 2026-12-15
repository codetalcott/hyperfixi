#!/usr/bin/env npx tsx
/**
 * Write docs/languages/<code>.md (see language-reference.ts).
 *
 * Usage: npx tsx tools/generate-language-reference.ts [--report]
 *
 * `--report` also prints what was left off each page: examples rendered with a
 * misplaced pronoun or event form, and words no example holds.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  buildLanguageReference,
  loadReferenceTools,
  REFERENCE_LANGUAGES,
  referencePath,
} from './language-reference';

async function main(): Promise<void> {
  const tools = await loadReferenceTools();
  for (const language of REFERENCE_LANGUAGES) {
    const ref = buildLanguageReference(tools, language);
    const file = referencePath(language);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, ref.markdown);
    console.log(
      `${path.relative(process.cwd(), file)}: ${ref.rows.length} lines, ${ref.words.length} words, ` +
        `${ref.events.length} events, ${ref.refused.length} refused`
    );
    if (process.argv.includes('--report')) {
      console.log('left off, misformed:', ref.misformed);
      console.log('left off, no example holds it:', ref.unprovenWords.join(' '));
    }
  }
}

main().then(
  () => process.exit(0),
  e => {
    console.error(e);
    process.exit(1);
  }
);
