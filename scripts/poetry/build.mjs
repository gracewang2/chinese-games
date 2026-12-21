// Builds src/data/poems.json. See data/README.md.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { Converter } from "opencc-js/t2cn";

const SOURCE =
  "https://raw.githubusercontent.com/chinese-poetry/chinese-poetry/b8594f81a89752241442f2ce267d6f66f96704ee/";
const toSimplified = Converter({ from: "t", to: "cn" });
const root = new URL("../../", import.meta.url);
const readText = async (path) =>
  (await readFile(new URL(path, root), "utf8")).split("\n").map((l) => l.trim());

const dataRows = async (path) => (await readText(path)).filter((l) => l && l[0] !== "#");
const corrections = new Map((await dataRows("data/poetry/corrections.txt")).map((l) => l.split(" → ")));
const authorNames = { 张佑: "张祜", 耿𣲗: "耿湋" };

async function download(path) {
  const res = await fetch(SOURCE + encodeURI(path));
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

/** Splits text into phrases: [{ text, mark }]. */
export const split = (text) =>
  [...text.matchAll(/([^，。？！；：、]+)([，。？！；：、]?)/g)].map((m) => ({
    text: m[1],
    mark: m[2],
  }));
const join = (phrases) => phrases.map((p) => p.text + p.mark).join("");
const endsSentence = (p) => /[。？！；]/.test(p.mark);

function clean(text) {
  return toSimplified(text)
    .replace(/[（(][^）)]*[）)]/g, "") // editors' notes
    .replace(/[\s\u00a0\u3000“”‘’「」『』《》]/g, "")
    .replace(/[,!?:;]/g, (c) => "，！？：；"[",!?:;".indexOf(c)]);
}

/** Turns source text into lines: couplets for regular poems, sentences otherwise. */
function toLines(paragraphs) {
  const phrases = split(clean(paragraphs.join("")));
  for (const p of phrases) p.text = corrections.get(p.text) ?? p.text;
  const regular =
    phrases.length % 2 === 0 &&
    [5, 7].includes(phrases[0].text.length) &&
    phrases.every((p) => p.text.length === phrases[0].text.length);
  const lines = [];
  let current = [];
  phrases.forEach((p, i) => {
    current.push(p);
    if (regular ? i % 2 === 1 : endsSentence(p)) {
      if (!endsSentence(p)) p.mark = "。";
      lines.push(join(current));
      current = [];
    }
  });
  if (current.length) lines.push(join(current));
  return lines;
}

function parseFamous(rows) {
  const poems = [];
  for (const row of rows) {
    if (row.startsWith("==")) {
      const [title, author, dynasty, kind, pool = "hard"] = row.slice(2).split("|").map((s) => s.trim());
      poems.push({ title, author, dynasty, kind, lines: [], pool });
    } else poems.at(-1).lines.push(row);
  }
  return poems;
}

/** Reads "poet：title、title" rows into { section: Set of "title poet" }. */
function parseTitles(rows) {
  const sections = {};
  let current = (sections.all = new Set());
  for (const row of rows) {
    const heading = row.match(/^\[(.+)\]$/)?.[1];
    if (heading) {
      current = sections[heading] = new Set();
      continue;
    }
    const [author, titles] = row.split("：");
    for (const title of titles.split("、")) current.add(`${title} ${author}`);
  }
  return sections;
}

async function loadSources() {
  const [tang, qian, shuimo, ci] = await Promise.all(
    [
      "蒙学/tangshisanbaishou.json",
      "蒙学/qianjiashi.json",
      "水墨唐诗/shuimotangshi.json",
      "宋词/宋词三百首.json",
    ].map(download),
  );
  const poems = [];
  const add = (title, author, dynasty, kind, pool, paragraphs) =>
    poems.push({
      title: toSimplified(title),
      author: authorNames[toSimplified(author)] ?? toSimplified(author),
      dynasty,
      kind,
      lines: toLines(paragraphs),
      pool,
    });

  for (const group of tang.content)
    for (const p of group.content) add(p.chapter, p.author, "唐", "诗", "hard", p.paragraphs);
  for (const group of qian.content)
    for (const p of group.content) {
      const [, dynasty = "宋", author] = p.author.match(/^(?:（(.+?)）)?(.+)$/);
      const parts = p.paragraphs.every((x) => typeof x === "string")
        ? [{ paragraphs: p.paragraphs }]
        : p.paragraphs;
      for (const part of parts)
        add(
          part.subchapter ? `${p.chapter}·${part.subchapter}` : p.chapter,
          author, toSimplified(dynasty), "诗", "hard", part.paragraphs,
        );
    }
  for (const p of shuimo) add(p.title, p.author, "唐", "诗", "hard", p.paragraphs);
  for (const p of ci) {
    // These names lost a rare character in the source.
    if (p.author.length < 2 || p.author === "赵令") continue;
    const opening = split(clean(p.paragraphs.join("")))[0].text;
    // Some list two tune names ("A・B"); the second is the usual one.
    add(`${p.rhythmic.split("・").at(-1)}·${opening}`, p.author, "宋", "词", "hard", p.paragraphs);
  }
  return poems;
}

/** Drops poems whose wording mostly repeats one already kept (famous ones come first). */
function dedupe(poems) {
  const seen = new Set();
  return poems.filter((poem) => {
    const phrases = split(poem.lines.join("")).map((p) => p.text).filter((t) => t.length >= 4);
    const repeated = phrases.filter((t) => seen.has(t)).length;
    if (!phrases.length || repeated >= phrases.length * 0.4) return false;
    phrases.forEach((t) => seen.add(t));
    return true;
  });
}

// Characters outside GB2312 are rare or variant forms, so nobody should have to type them.
const gb2312 = new Set();
{
  const decoder = new TextDecoder("gb2312");
  for (let hi = 0xb0; hi <= 0xf7; hi++)
    for (let lo = 0xa1; lo <= 0xfe; lo++) gb2312.add(decoder.decode(Uint8Array.of(hi, lo)));
}
const typable = (text) => [...text].every((c) => gb2312.has(c));

/** Makes one question per phrase that can be blanked out of `phrases`. */
function ask(poem, level, phrases, allowed = () => true) {
  const questions = [];
  phrases.forEach((p, i) => {
    if (p.text.length < 4 || p.text.length > 9 || !allowed(p.text)) return;
    const before = join(phrases.slice(0, i));
    const after = p.mark + join(phrases.slice(i + 1));
    if ((before + after).includes(p.text)) return;
    questions.push({ poem: poem.id, level, before, answer: p.text, after });
  });
  return questions;
}

export async function build() {
  const famous = parseFamous([
    ...(await dataRows("data/poetry/curriculum-poems.txt")),
    ...(await dataRows("data/poetry/famous-poems.txt")),
    ...(await dataRows("data/poetry/more-poems.txt")),
    ...(await dataRows("data/poetry/hongloumeng-poems.txt")),
  ]);
  const excluded = new Set(await dataRows("data/poetry/excluded-lines.txt"));
  const damaged = new Set(await dataRows("data/poetry/excluded-poems.txt"));
  const poems = dedupe([...famous, ...(await loadSources())]).filter(
    (p) => !damaged.has(`${p.title} ${p.author}`),
  );
  for (const poem of poems)
    poem.id = createHash("sha1")
      .update(`${poem.author}|${poem.title}|${poem.lines[0]}`).digest("hex").slice(0, 8);

  const problems = [];
  const name = (poem) => `${poem.title} ${poem.author}`;
  // Every line of these is 简单 or 中等; other poems are 困难 apart from their famous lines.
  const { 简单: easy, 中等: medium } = parseTitles(await dataRows("data/poetry/curriculum.txt"));
  const names = new Set(poems.map(name));
  for (const listed of [...easy, ...medium])
    if (!names.has(listed)) problems.push(`no poem called ${listed}`);
  for (const poem of poems)
    poem.pool = easy.has(name(poem)) ? "easy" : medium.has(name(poem)) ? "medium" : "hard";

  const famousLines = [];
  for (const row of await dataRows("data/poetry/famous-lines.txt")) {
    const household = row.startsWith("★");
    const marked = row.match(/\[(.+)\]/)?.[1];
    const text = row.replace(/[★[\]]/g, "");
    const matches = poems.filter((p) => p.lines.join("").includes(text));
    if (matches.length !== 1) {
      problems.push(`${text} is in ${matches.length} poems`);
      continue;
    }
    if (matches[0].pool === "easy") continue; // all of its lines are already used
    const level = household ? "easy" : "medium";
    // 中等 mixes these with ordinary lines, so they are marked to keep enough of them each day.
    const made = ask(matches[0], level, split(text), (t) => !marked || t === marked).map((q) =>
      level === "medium" ? { ...q, famous: true } : q,
    );
    if (!made.length) problems.push(`${text} makes no question`);
    famousLines.push(...made);
  }

  const famousAnswers = new Set(famousLines.map((q) => q.answer));
  const rest = poems.flatMap((poem) => {
    const all = split(poem.lines.join("")).map((p) => p.text);
    const repeated = (t) => all.indexOf(t) !== all.lastIndexOf(t);
    return poem.lines.flatMap((line) => {
      const phrases = split(line);
      if (phrases.length < 2) return [];
      return ask(
        poem, poem.pool, phrases,
        (t) => typable(t) && !famousAnswers.has(t) && !excluded.has(t) && !repeated(t),
      ).map((q) => {
        // Long sentences: keep only the phrases around the blank.
        const before = split(q.before).slice(-3);
        const after = q.after.match(/^[，。？！；：、]?(?:[^，。？！；：、]+[，。？！；：、]?){0,2}/)[0];
        return { ...q, before: join(before), after };
      });
    });
  });

  // The same visible text must never have two different answers.
  const byPrompt = Map.groupBy([...famousLines, ...rest], (q) => `${q.before}_${q.after}`);
  const questions = [...byPrompt.values()]
    .filter((group) => new Set(group.map((q) => q.answer)).size === 1)
    .map((group) => group[0]);
  for (const q of questions)
    q.id = createHash("sha1").update(`${q.before}_${q.answer}_${q.after}`).digest("hex").slice(0, 10);
  if (new Set(questions.map((q) => q.id)).size !== questions.length) problems.push("duplicate question ids");
  if (new Set(poems.map((p) => p.id)).size !== poems.length) problems.push("duplicate poem ids");
  return { famous, poems, questions, problems };
}

if (import.meta.main) {
  const { poems, questions, problems } = await build();
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  const rows = (items) => `[\n${items.map((x) => JSON.stringify(x)).join(",\n")}\n]`;
  const used = new Set(questions.map((q) => q.poem));
  const kept = poems
    .filter((p) => used.has(p.id))
    .map(({ id, title, author, dynasty, kind, lines }) => ({ id, title, author, dynasty, kind, lines }));
  await writeFile(
    new URL("src/data/poems.json", root),
    `{\n"poems": ${rows(kept)},\n"questions": ${rows(questions)}\n}\n`,
  );
  const count = Object.groupBy(questions, (q) => q.level);
  console.log(`${kept.length} poems`, Object.fromEntries(Object.entries(count).map(([k, v]) => [k, v.length])));
}
