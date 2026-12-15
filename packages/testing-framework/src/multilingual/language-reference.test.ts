/**
 * docs/languages/<code>.md says what the code does today (see tools/language-reference.ts).
 *
 * In `test:shipped-sources` as well as the ordinary suite: a diff that only edits the
 * page runs no other job.
 *
 * @vitest-environment node
 */
import { beforeAll, describe, expect, it } from 'vitest';
import {
  buildLanguageReference,
  loadReferenceTools,
  readCommittedReference,
  REFERENCE_LANGUAGES,
  type LanguageReference,
} from '../../tools/language-reference';

describe.each(REFERENCE_LANGUAGES)('docs/languages/%s.md', language => {
  let tools: Awaited<ReturnType<typeof loadReferenceTools>>;
  let reference: LanguageReference;

  beforeAll(async () => {
    tools = await loadReferenceTools();
    // Throws on a line whose meaning changes in the language, and on one the adapter
    // reads differently from translate().
    reference = buildLanguageReference(tools, language);
  }, 60_000);

  it('is what the generator writes', () => {
    expect(
      readCommittedReference(language),
      'run `npx tsx tools/generate-language-reference.ts` in packages/testing-framework'
    ).toBe(reference.markdown);
  });

  it('shows in its lines every form its grammar notes name', () => {
    const notes = reference.markdown.split('## How a line is built')[1]?.split('\n\n')[1] ?? '';
    const forms = [...notes.matchAll(/`([^`]+)`/g)].map(m => m[1] as string);
    const lines = reference.rows.map(row => ` ${row.rendered} `);
    expect(forms.length).toBeGreaterThan(5);
    const absent = forms.filter(
      form =>
        !['me', 'it'].includes(form) &&
        !lines.some(line => line.replace(/\n/g, ' ').includes(` ${form} `))
    );
    expect(absent).toEqual([]);
  });

  it('refuses to build on a line whose meaning changes', () => {
    const broken = {
      ...tools,
      runner: {
        runCase: (...args: Parameters<typeof tools.runner.runCase>) => {
          const result = tools.runner.runCase(...args);
          const lane = result.lanes[language];
          if (args[0].source === 'hide #modal' && lane) lane.outcome = 'silent';
          return result;
        },
      },
    };
    expect(() => buildLanguageReference(broken, language)).toThrow('changes the meaning');
  });

  it('leaves off a word no line proves', () => {
    const withGhost = {
      ...tools,
      profile: (code: string) => {
        const profile = tools.profile(code);
        const toggle = profile.keywords.toggle;
        if (!toggle) throw new Error('no toggle');
        return {
          ...profile,
          keywords: {
            ...profile.keywords,
            toggle: { ...toggle, alternatives: [...(toggle.alternatives ?? []), 'notaword'] },
          },
        };
      },
    };
    const words = buildLanguageReference(withGhost, language).words;
    expect(words.find(w => w.english === 'toggle')?.words).toEqual(
      reference.words.find(w => w.english === 'toggle')?.words
    );
  });
});
