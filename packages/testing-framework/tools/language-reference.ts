/**
 * The language reference: one page that teaches writing hyperscript in a language
 * ------------------------------------------------------------------------------
 * `docs/languages/<code>.md` is generated from what this repository already holds:
 * core's reference and hover examples, semantic's profile, and `translate()`. A
 * writer needs the words and whole lines together; the vocabulary browser and the
 * MCP profile tools give words alone.
 *
 * Nothing unproven goes on the page:
 *   - an EXAMPLE is there when the command-shape oracle passes it (the engine's parse
 *     of its translation, read back to English, equals its parse of the source) and
 *     the adapter, which is what a page loads, reads it as the same English;
 *   - a WORD is there when an example with that word in it passes the same way, for
 *     the preferred word and for each other accepted one;
 *   - an example whose translation keeps an English word is in a section that says so;
 *   - an example semantic refuses is listed at the end, as something to write in English.
 *
 * `src/multilingual/language-reference.test.ts` builds the page again and compares it with the
 * committed file, so a change to a word, a render or an example shows up as a
 * change to the page in the same PR. It runs in CI's shipped-sources job too: the
 * one job a diff that only edits `docs/` reaches.
 *
 * What the page cannot prove is that the wording is natural. It says so.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commands, patterns, type CommandCategory } from '../../core/src/reference/index';
import { HOVER_DOCS } from '../../core/src/lsp-metadata';
import {
  collapse,
  initCommandShapes,
  loadEngineReaders,
  type CommandShapeRunner,
  type EngineParser,
} from '../src/multilingual/command-shapes';
import { initLeakScanner, type LeakScanner } from '../src/multilingual/english-leaks';

const here = path.dirname(fileURLToPath(import.meta.url));

/** The languages with a page. Adding one: its NOTES entry below, then the tool. */
export const REFERENCE_LANGUAGES = ['es'] as const;
export type ReferenceLanguage = (typeof REFERENCE_LANGUAGES)[number];

export const referencePath = (language: string): string =>
  path.resolve(here, `../../../docs/languages/${language}.md`);

/** What a page says about the language that no data here holds. */
interface Notes {
  english: string;
  /** How a line is built. Each word in backticks must be in a line of the page. */
  grammar: readonly string[];
  /** Words that are not in the profile's keywords; proven by the lines, like those. */
  smallWords: ReadonlyArray<readonly [english: string, word: string]>;
  /** An event clause with the event's English name. */
  onEnglishEvent(event: string): string;
}

const NOTES: Readonly<Record<ReferenceLanguage, Notes>> = {
  es: {
    english: 'Spanish',
    grammar: [
      'The order is the one English has: the event, the command, what it acts on, then where.',
      'Most commands are infinitives (`alternar`, `poner`). The event takes an article (`al clic`,',
      '`a la entrada`). `me` and `it` join the verb when they are what it acts on (`mostrarme`,',
      '`ponerlo`), and `me` is `mí` after a preposition (`a mí`, `en mí`, `de mí`).',
    ],
    smallWords: [
      ['to', 'a'],
      ['into', 'en'],
      ['on', 'en'],
      ['in', 'en'],
      ['from', 'de'],
      ['with', 'con'],
      ['as', 'como'],
      ['by', 'por'],
      ['my', 'mi'],
      ['its', 'su'],
      ['me', 'mí'],
      ['contains', 'contiene'],
      ['times', 'veces'],
      ['between', 'entre'],
      ['index', 'índice'],
      ['def', 'función'],
    ],
    onEnglishEvent: event => `al ${event}`,
  },
};

// ---------------------------------------------------------------------------
// The examples
// ---------------------------------------------------------------------------

export interface PageExample {
  group: string;
  source: string;
}

const GROUP_OF_CATEGORY: Readonly<Record<CommandCategory, string>> = {
  dom: 'Classes, attributes and elements',
  content: 'Classes, attributes and elements',
  animation: 'Animation',
  data: 'Variables and values',
  async: 'Waiting and fetching',
  events: 'Sending events',
  navigation: 'Navigation, focus and scrolling',
  'control-flow': 'Conditions and loops',
  execution: 'Calling code',
  utility: 'Other commands',
  advanced: 'Other commands',
  behaviors: 'Features and behaviors',
  templates: 'Other commands',
};

const WHOLE = 'Whole handlers';
const PLACES = 'Finding elements and reading values';
const TESTS = 'Conditions and loops';
const REFERENCES = 'Me, it, result and event';
const KEEPS_ENGLISH = 'Lines that keep an English word';

const GROUPS: readonly string[] = [
  WHOLE,
  'Classes, attributes and elements',
  PLACES,
  REFERENCES,
  'Variables and values',
  TESTS,
  'Waiting and fetching',
  'Sending events',
  'Navigation, focus and scrolling',
  'Animation',
  'Calling code',
  'Features and behaviors',
  'Other commands',
  KEEPS_ENGLISH,
];

/**
 * Shapes a page author needs that core's reference has only as a fragment
 * (`first <li/> in #list`, `if .active and .visible`) or not at all.
 */
const PAGE_EXAMPLES: ReadonlyArray<readonly [group: string, source: string]> = [
  [WHOLE, 'on click add .open to #menu then remove .closed from #menu'],
  [WHOLE, 'on click from #save put "Saving" into #status then wait 1s then hide #status'],
  [WHOLE, 'on mouseenter add .glow to #card'],
  [WHOLE, 'on change put my value into #preview'],
  [WHOLE, 'on scroll from window add .scrolled to #header'],
  [WHOLE, 'on keydown from document log event.key'],
  [WHOLE, 'on click or touchstart toggle .open on #menu'],
  [WHOLE, 'on load repeat forever toggle .on then wait 1s end'],
  [WHOLE, 'on click fetch /api/user as json then put its name into #name'],
  [PLACES, 'add .open to first <li/> in #list'],
  [PLACES, 'remove .open from last <li/> in #list'],
  [PLACES, 'show next <.panel/>'],
  [PLACES, 'hide previous <.panel/>'],
  [PLACES, 'add .error to closest <form/>'],
  [PLACES, 'put my value into #echo'],
  [PLACES, "put #name's value into #echo"],
  [PLACES, 'put my @data-price into #price'],
  [PLACES, 'set my @title to "Done"'],
  [PLACES, 'set @aria-expanded of #menu to "true"'],
  [PLACES, 'get #input as Int'],
  [PLACES, 'put "!" at end of #title'],
  [PLACES, 'put "New: " at start of #title'],
  [PLACES, 'put "<hr/>" before me'],
  [PLACES, 'put "<hr/>" after #title'],
  [TESTS, 'if .active and .visible hide me end'],
  [TESTS, 'if .error or .warning show #help end'],
  [TESTS, 'if not .disabled add .ready to me end'],
  [TESTS, 'if my value is empty add .missing to me end'],
  [TESTS, 'if :count is 0 hide #cart else show #cart end'],
  [TESTS, 'if :step is 1 show #one else if :step is 2 show #two else hide me end'],
  [TESTS, 'if :count is not 3 increment :count end'],
  [TESTS, 'if #modal exists hide #modal end'],
  [TESTS, 'if me matches .selected remove .selected from me end'],
  [TESTS, 'if #list contains #item remove #item end'],
  [TESTS, 'if no .selected in #list show #hint end'],
  [TESTS, 'if event.key is "Enter" trigger submit on closest <form/> end'],
  [TESTS, 'repeat until :count is 5 increment :count end'],
  [TESTS, 'for item in :items index i log i end'],
  [TESTS, 'show #more unless :done'],
  [TESTS, 'if my value starts with "0" add .bad to me end'],
  [TESTS, 'if my value ends with ".com" add .ok to me end'],
  [TESTS, 'if :count is between 1 and 10 add .ok to me end'],
  [TESTS, 'if my value is "yes" ignoring case add .ok to me end'],
  ['Classes, attributes and elements', 'add {color: "red"} to me'],
  ['Classes, attributes and elements', 'add .one .two to me'],
  ['Classes, attributes and elements', 'toggle between .light and .dark on body'],
  ['Classes, attributes and elements', 'toggle .open on #menu for 2s'],
  ['Waiting and fetching', 'wait for click from #ok'],
  ['Variables and values', 'set :open to <li/> in #list where it matches .open'],
  ['Variables and values', 'set :names to :users mapped to its name'],
  ['Variables and values', 'set :sorted to :users sorted by its name'],
  ['Variables and values', 'set :parts to my value split by ","'],
  ['Variables and values', 'set :csv to :parts joined by ","'],
];

const dedent = (source: string): string => source.replace(/\s+$/, '');

/** Every example the page could show, each one thing, in the order of its sources. */
export function pageExamples(engine: EngineParser): PageExample[] {
  const reads = (source: string): boolean => {
    try {
      engine.parse(source);
      return true;
    } catch {
      return false;
    }
  };
  // Several snippets written one per line are several examples; a block is one.
  const split = (source: string): string[] => {
    const lines = source.split('\n').filter(line => line.trim());
    return lines.length > 1 && lines.every(line => !/^\s/.test(line) && reads(line))
      ? lines
      : [source];
  };
  const found: PageExample[] = [];
  const add = (group: string, source: string): void => {
    for (const one of split(dedent(source))) found.push({ group, source: one });
  };

  for (const pattern of patterns) add(WHOLE, pattern.code);
  for (const [group, source] of PAGE_EXAMPLES) add(group, source);
  for (const command of Object.values(commands)) {
    for (const example of command.examples) add(GROUP_OF_CATEGORY[command.category], example);
  }
  for (const [word, doc] of Object.entries(HOVER_DOCS)) {
    // The other categories hold fragments; PAGE_EXAMPLES has whole lines for them.
    if (doc.category === 'command') {
      const category = commands[word]?.category ?? 'utility';
      add(GROUP_OF_CATEGORY[category], doc.example);
    } else if (doc.category === 'feature') {
      // `socket` needs an extension script, and the page loads none.
      if (word !== 'socket') add('Features and behaviors', doc.example);
    } else if (doc.category === 'reference') add(REFERENCES, doc.example);
  }

  const seen = new Set<string>();
  return found.filter(({ source }) => {
    const key = collapse(source);
    if (seen.has(key) || !reads(source)) return false;
    seen.add(key);
    return true;
  });
}

// ---------------------------------------------------------------------------
// Proving a row or a word
// ---------------------------------------------------------------------------

interface Profile {
  nativeName: string;
  wordOrder: string;
  keywords: Record<string, { primary: string; alternatives?: string[] }>;
  references?: Record<string, string>;
}

export interface PageRow extends PageExample {
  rendered: string;
}

export interface WordRow {
  english: string;
  /** The preferred word first, then each other word an example proves. */
  words: string[];
}

export interface EventRow {
  english: string;
  clause: string;
}

export interface LanguageReference {
  rows: PageRow[];
  words: WordRow[];
  /** Keywords no example on the page holds: left off the page. */
  unprovenWords: string[];
  events: EventRow[];
  /** Examples semantic refuses in this language, as written in English. */
  refused: string[];
  /** Left off: the render writes a pronoun or an event in a form the language does not use. */
  misformed: string[];
  markdown: string;
}

const LETTER = /[\p{L}\p{N}_$-]/u;

/** Replace `word` where it stands alone (not inside a longer word, a class or an id). */
function replaceWord(text: string, word: string, by: string): string | undefined {
  let from = 0;
  for (;;) {
    const at = text.indexOf(word, from);
    if (at < 0) return undefined;
    const before = text[at - 1] ?? ' ';
    const after = text[at + word.length] ?? ' ';
    if (!LETTER.test(before) && !'.#@:'.includes(before) && !LETTER.test(after)) {
      return text.slice(0, at) + by + text.slice(at + word.length);
    }
    from = at + 1;
  }
}

interface Tools {
  runner: CommandShapeRunner;
  scanner: LeakScanner;
  engine: EngineParser;
  translate(code: string, from: string, to: string): string;
  /** What the adapter hands the engine for a script in `language`. */
  adapt(code: string, language: string): string;
  profile(language: string): Profile;
  eventNames(language: string): Record<string, string>;
}

export async function loadReferenceTools(): Promise<Tools> {
  const readers = await loadEngineReaders();
  const semantic = (await import('@lokascript/semantic')) as unknown as {
    translate: Tools['translate'];
    tryGetProfile(language: string): Profile | undefined;
    eventNameTranslations: Record<string, Record<string, string>>;
  };
  const { preprocess } = await import('@lokascript/hyperscript-adapter');
  return {
    runner: await initCommandShapes(),
    scanner: await initLeakScanner(),
    engine: readers.statements,
    translate: semantic.translate,
    adapt: preprocess,
    profile(language) {
      const profile = semantic.tryGetProfile(language);
      if (!profile) throw new Error(`no semantic profile for ${language}`);
      return profile;
    },
    eventNames: language => semantic.eventNameTranslations[language] ?? {},
  };
}

/** Does `text` read as `english`, to `translate()` and to the adapter? */
function readsAs(tools: Tools, text: string, language: string, english: string): boolean {
  try {
    return (
      tools.translate(text, language, 'en') === english && tools.adapt(text, language) === english
    );
  } catch {
    return false;
  }
}

/** A lone condition (`if .active and .visible`): hover docs show one, a page cannot run one. */
const isFragment = (statements: readonly string[]): boolean =>
  statements.length === 1 && /^if/i.test(statements[0] ?? '');

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

export function buildLanguageReference(
  tools: Tools,
  language: ReferenceLanguage
): LanguageReference {
  const rows: PageRow[] = [];
  const readBack = new Map<string, string>();
  const refused: string[] = [];
  const misformed: string[] = [];
  const notes = NOTES[language];
  const addRow = (group: string, source: string, rendered: string): void => {
    const english = tools.translate(rendered, language, 'en');
    if (!readsAs(tools, rendered, language, english)) {
      throw new Error(`the adapter and translate() read differently: ${rendered}`);
    }
    rows.push({ group, source, rendered });
    readBack.set(rendered, english);
  };
  for (const { group, source } of pageExamples(tools.engine)) {
    const shape = { id: source, source, origin: 'reference:page', family: 'page' };
    const result = tools.runner.runCase(shape, [language]);
    if (isFragment(result.statements)) continue;
    const lane = result.lanes[language];
    if (lane?.outcome === 'silent') {
      throw new Error(`${language} changes the meaning of: ${source}\n  ${lane.detail ?? ''}`);
    }
    if (lane?.outcome !== 'pass' || lane.rendered === undefined) {
      refused.push(source);
      continue;
    }
    const info = tools.scanner.sourceInfo(source, 'statements');
    const leaks = info ? tools.scanner.scan(lane.rendered, info, language) : [];
    if (leaks.some(leak => !leak.kept && leak.kind !== 'word')) {
      misformed.push(source);
      continue;
    }
    addRow(leaks.some(leak => !leak.kept) ? KEEPS_ENGLISH : group, source, lane.rendered);
  }

  const profile = tools.profile(language);
  const words: WordRow[] = [];
  const unprovenWords: string[] = [];
  const vocabulary: Array<[english: string, primary: string, alternatives: string[]]> = [
    ...Object.entries(profile.keywords).map(
      ([english, k]) => [english, k.primary, k.alternatives ?? []] as [string, string, string[]]
    ),
    ...[...Object.entries(profile.references ?? {}), ...notes.smallWords].map(
      ([english, word]) => [english, word, []] as [string, string, string[]]
    ),
  ];
  for (const [english, primary, alternatives] of vocabulary) {
    const holding = rows.filter(
      row =>
        replaceWord(row.source, english, '') !== undefined &&
        replaceWord(row.rendered, primary, '') !== undefined
    );
    if (holding.length === 0) {
      unprovenWords.push(`${english}=${primary}`);
      continue;
    }
    const same = words.find(w => w.english === english);
    if (same) {
      if (!same.words.includes(primary)) same.words.push(primary);
      continue;
    }
    const others = [...new Set(alternatives)].filter(
      word =>
        word !== primary &&
        word !== english &&
        holding.some(row => {
          const changed = replaceWord(row.rendered, primary, word);
          return (
            changed !== undefined &&
            readsAs(tools, changed, language, readBack.get(row.rendered) as string)
          );
        })
    );
    words.push({ english, words: [primary, ...others] });
  }

  const events: EventRow[] = [];
  for (const english of [...new Set(Object.values(tools.eventNames(language)))].sort()) {
    const source = `on ${english} add .x`;
    const rest = tools.translate('add .x', 'en', language);
    const rendered = tools.translate(source, 'en', language);
    if (!rendered.endsWith(` ${rest}`) || !readsAs(tools, rendered, language, source)) continue;
    if (!readsAs(tools, `${notes.onEnglishEvent(english)} ${rest}`, language, source)) {
      throw new Error(
        `${language}: the page says the event's English name works; ${english} does not`
      );
    }
    events.push({ english, clause: rendered.slice(0, -rest.length - 1) });
  }

  const reference = { rows, words, unprovenWords, events, refused, misformed };
  return { ...reference, markdown: page(language, profile, reference) };
}

/** Inline code that may hold a backtick (a template literal). */
const code = (text: string): string => (text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``);
/** The same inside a table cell. */
const cell = (text: string): string => code(text).replace(/\|/g, '\\|');

function page(
  language: ReferenceLanguage,
  profile: Profile,
  ref: Omit<LanguageReference, 'markdown'>
): string {
  const { english, grammar, onEnglishEvent } = NOTES[language];
  const out: string[] = [];
  const line = (...text: string[]): void => void out.push(...text);

  line(
    `<!-- Generated by packages/testing-framework/tools/generate-language-reference.ts. Do not edit. -->`,
    '',
    `# Hyperscript in ${english} (${profile.nativeName})`,
    '',
    `How to write [hyperscript](https://hyperscript.org) in ${english}: the words, and whole lines`,
    `beside their English. A test reads every line back to English and compares it with the English`,
    `beside it, and every word below was read in one of those lines.`,
    '',
    `**No native speaker has reviewed the wording.** The lines run, but some may read oddly. To`,
    `suggest a better word, use the`,
    `[vocabulary page](https://lokascript.org/community/vocabulary/${language}/).`,
    '',
    '## Load it',
    '',
    '```html',
    '<script src="https://unpkg.com/hyperscript.org"></script>',
    `<script src="https://unpkg.com/@lokascript/hyperscript-adapter@7/dist/hyperscript-i18n-${language}.global.js"></script>`,
    '',
    `<button lang="${language}" _="${ref.rows[0]?.rendered}">…</button>`,
    '```',
    '',
    `A script is read in the language of the nearest \`lang\`. One that is not under`,
    `\`lang="${language}"\` stays English. Other ways to load it are in the`,
    `[adapter's README](../../packages/hyperscript-adapter/README.md).`,
    '',
    '## How a line is built',
    '',
    ...grammar,
    '',
    'These stay as they are in every language: classes (`.active`), ids (`#menu`), queries',
    '(`<li/>`), attributes (`@disabled`), variables (`:count`, `$total`), style properties, numbers,',
    'times (`300ms`), URLs, quoted text, JavaScript calls, and the names of behaviors and of your',
    'own events.',
    '',
    '## Events',
    '',
    `An event's English name works too: \`${onEnglishEvent('mouseenter')}\`.`,
    '',
    `| English | ${english} |`,
    '| --- | --- |',
    ...ref.events.map(e => `| \`on ${e.english}\` | ${cell(e.clause)} |`),
    '',
    '## Words',
    '',
    'The first word is the one the lines below use. The others are read too.',
    '',
    `| English | ${english} |`,
    '| --- | --- |',
    ...ref.words.map(w => `| \`${w.english}\` | ${w.words.map(cell).join(', ')} |`),
    '',
    '## Lines',
    ''
  );
  for (const group of GROUPS) {
    const rows = ref.rows.filter(row => row.group === group);
    if (rows.length === 0) continue;
    line(`### ${group}`, '');
    if (group === KEEPS_ENGLISH) {
      line(`Part of each of these stays in English. Write that part as it is here.`, '');
    }
    for (const row of rows.filter(r => !r.source.includes('\n'))) {
      line(`- ${code(row.source)} = ${code(row.rendered)}`);
    }
    for (const row of rows.filter(r => r.source.includes('\n'))) {
      line('', '```text', row.source, '```', '', '```text', row.rendered, '```');
    }
    line('');
  }
  line(
    `## Not in ${english} yet`,
    '',
    `These are refused in ${english}, or read in some lines and not in others. Write the whole`,
    'script in English, on an element with `lang="en"`.',
    '',
    ...ref.refused.map(source => `- ${code(source.replace(/\n\s*/g, ' '))}`),
    ''
  );
  return out.join('\n');
}

export const readCommittedReference = (language: string): string =>
  readFileSync(referencePath(language), 'utf8');
