// Builds src/data/chengyu.json for 成语接龙. Run with: npm run build:chengyu
// Sources and their licenses are listed in data/README.md.
import { readFile, writeFile } from "node:fs/promises";
import {
  cleanMeaning,
  countNotes,
  followReferences,
  plainMeaning,
} from "./text.mjs";

const RAW = "https://raw.githubusercontent.com/";
const DICTIONARY = `${RAW}pwxcoo/chinese-xinhua/fe6d6c2e8baa82187f4c96bbe042e43f96c05666/data/idiom.json`;
const FREQUENCY = `${RAW}thunlp/THUOCL/a30ce79d895d01ab5132a5c74c29703ff7efb4cc/data/THUOCL_chengyu.txt`;
const PHRASES = `${RAW}fxsjy/jieba/67fa2e36e72f69d9134b8a1037b83fbb070b9775/jieba/dict.txt`;

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.text();
}
async function rows(path) {
  const text = await readFile(
    new URL(`../../${path}`, import.meta.url),
    "utf8",
  );
  return text.split("\n").filter((l) => l.trim() && !l.startsWith("#"));
}

const han = (s) => (s.match(/\p{Script=Han}/gu) ?? []).join("");
/** "lǜ" → "lü": drops the tone but keeps the two dots. */
const toneless = (s) =>
  s
    .toLowerCase()
    .replaceAll("ɡ", "g")
    .replaceAll("ɑ", "a")
    .normalize("NFD")
    .replace(/[\u0300\u0301\u0304\u0306\u030c]/g, "")
    .normalize("NFC");

// Every standard syllable, to catch typos such as "yie" or "zh".
const SYLLABLES = new Set(
  `a ai an ang ao e ei en eng er o ou
  ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu
  pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu
  ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu
  fa fan fang fei fen feng fo fou fu
  da dai dan dang dao de dei den deng di dian diao die ding diu dong dou du duan dui dun duo
  ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo
  na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nü nuan nüe nuo
  la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu long lou lu lü luan lüe lun luo
  ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo
  ka kai kan kang kao ke ken keng kong kou ku kua kuai kuan kuang kui kun kuo
  ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo
  ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun
  qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun
  xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun
  zha zhai zhan zhang zhao zhe zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo
  cha chai chan chang chao che chen cheng chi chong chou chu chuai chuan chuang chui chun chuo
  sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo
  ran rang rao re ren reng ri rong rou ru ruan rui run ruo
  za zai zan zang zao ze zei zen zeng zi zong zou zu zuan zui zun zuo
  ca cai can cang cao ce cen ceng ci cong cou cu cuan cui cun cuo
  sa sai san sang sao se sen seng si song sou su suan sui sun suo
  ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun
  wa wai wan wang wei wen weng wo wu`.split(/\s+/),
);

const dictionary = JSON.parse(await download(DICTIONARY));
const frequency = new Map(
  (await download(FREQUENCY))
    .split("\n")
    .map((l) => l.trim().split(/\s+/))
    .filter((r) => r.length === 2)
    .map(([word, n]) => [word, Number(n)]),
);

// How often each character has each reading, to fill gaps and fix typos.
const readings = new Map();
const entries = new Map();
const notes = countNotes(dictionary.map((e) => [han(e.word), e.explanation]));
for (const { word: raw, pinyin, explanation } of dictionary) {
  const word = han(raw);
  const chars = [...word];
  if (chars.length < 3 || entries.has(word)) continue;
  const sounds = pinyin
    .split(/[\s,，、;；·']+/)
    .filter(Boolean)
    .map(toneless);
  const aligned = sounds.length === chars.length;
  if (aligned)
    chars.forEach((c, i) => {
      if (!SYLLABLES.has(sounds[i])) return;
      const counts = readings.get(c) ?? readings.set(c, new Map()).get(c);
      counts.set(sounds[i], (counts.get(sounds[i]) ?? 0) + 1);
    });
  entries.set(word, {
    first: aligned ? sounds[0] : "",
    last: aligned ? sounds.at(-1) : "",
    meaning: cleanMeaning(word, explanation, notes),
  });
}
for (const word of frequency.keys())
  if (!entries.has(word))
    entries.set(word, { first: "", last: "", meaning: "" });

// Set phrases from jieba's word list: accepted from the player, never played by the site.
for (const line of (await download(PHRASES)).split("\n")) {
  const [word, , tag] = line.trim().split(" ");
  if (tag !== "i" || [...word].length !== 4 || han(word) !== word) continue;
  if (!entries.has(word) && !word.includes("令狐"))
    entries.set(word, { first: "", last: "", meaning: "" });
}

// Counted as common, so the site may answer with them too.
const EXTRA_FREQUENCY = 400;
for (const line of await rows("data/chengyu/extra.txt")) {
  const [word, meaning] = line.split("|");
  if (entries.get(word)?.meaning) continue;
  entries.set(word, { first: "", last: "", meaning });
  frequency.set(word, Math.max(EXTRA_FREQUENCY, frequency.get(word) ?? 0));
}

// Hand-edited meanings. Only those in the first file are counted as common.
for (const [file, common] of [
  ["meanings.txt", true],
  ["meanings-less-common.txt", false],
])
  for (const line of await rows(`data/chengyu/${file}`)) {
    const [word, meaning, ...rest] = line.split("|");
    if (!meaning || rest.length) throw new Error(`Bad meaning: ${line}`);
    entries.set(word, { first: "", last: "", ...entries.get(word), meaning });
    if (common)
      frequency.set(word, Math.max(EXTRA_FREQUENCY, frequency.get(word) ?? 0));
  }

// Hand-written stories replace the dictionary's meaning.
const stories = [];
for (const line of await rows("data/chengyu/stories.txt")) {
  const [word, source, meaning, story, ...rest] = line.split("|");
  if (!story || rest.length) throw new Error(`Bad story: ${line}`);
  if (stories.some((s) => s.startsWith(`${word}|`)))
    throw new Error(`Two stories: ${word}`);
  stories.push([word, source, story].join("|"));
  const old = entries.get(word) ?? { first: "", last: "" };
  entries.set(word, { ...old, meaning });
  frequency.set(word, Math.max(EXTRA_FREQUENCY, frequency.get(word) ?? 0));
}

const sentencesOf = (text) => text.match(/[^。]+。?/g) ?? [];
const meaningOf = (word) => entries.get(word)?.meaning;
for (const e of entries.values())
  e.meaning = plainMeaning(followReferences(e.meaning, meaningOf));

const ranked = (c) => [...(readings.get(c) ?? [])].sort((a, b) => b[1] - a[1]);
const unsure = [];
function settle(word, char, sound) {
  const [best, next] = ranked(char);
  if (!SYLLABLES.has(sound)) {
    if (next && next[1] >= best[1] * 0.05 && frequency.has(word))
      unsure.push(`${word}:${char}=${best[0]}/${next[0]}`);
    return best?.[0];
  }
  // A one-off reading of a common character in a rare 成语 is almost always a typo.
  const count = readings.get(char).get(sound);
  return count === 1 && best[1] >= 10 && !frequency.has(word) ? best[0] : sound;
}

const fixes = new Map(
  (await rows("data/chengyu/corrections.txt")).map((l) => {
    const [word, ...sounds] = l.trim().split(/\s+/);
    return [word, sounds];
  }),
);
for (const [word, [first, last]] of fixes) {
  if (first === "-") entries.delete(word);
  else entries.set(word, { meaning: "", ...entries.get(word), first, last });
}

// Rare 成语 about torture, dismemberment or eating people are left out. Common ones
// such as 尸横遍野 stay, since they turn up in literature.
const GORY =
  /四种刑具|各种酷刑|残酷的刑罚|凌迟|剖挖|剖开心胸|杀掉头|被杀头|被砍头|抽筋剥皮|尸体遍野|残酷的屠杀/;
const GORY_WORD = /[碎粉焚]尸|易口|析骸/;
const gory = [];
for (const [word, e] of entries)
  if (
    (frequency.get(word) ?? 0) < 20 &&
    (GORY.test(e.meaning) || GORY_WORD.test(word))
  ) {
    gory.push(word);
    entries.delete(word);
  }

// 成语 whose main sense is sexual are left out. A passing "也指男女私情" (风流韵事)
// doesn't count, but brothels do wherever they are mentioned.
const BROTHEL = /妓|娼|嫖|卖淫|狎/;
const SEXUAL =
  /淫乱|淫秽|淫荡|淫欲|淫念|奸淫|猥亵|男女欢|男女私|男女偷情|男女亲昵|男女调情|男女暗中通情|不正当的?男女关系|偷情|私通|调戏|玩弄女|好色|喜欢女色|勾引(妇女|女子|异性)|引诱妇女|色情|欢会|欢爱|欢情|挑逗|调情|到处留情|轻薄之意|轻薄放荡的男子|风流韵事|风流女子|男女之间强烈的?情欲|可寻欢|黄色的、不健康|恣淫/;
const ASIDE = /^(也|亦|或|有时)/;
// Moral terms, couples and flirting that the patterns above would wrongly catch.
const NOT_SEXUAL = new Set(
  [
    ..."五毒俱全 荒淫无耻 诲淫诲盗 诲盗诲淫 逼良为娼 狗马声色 酒地花天 争锋吃醋 打情骂俏 打情卖笑",
    ..." 鸾俦凤侣 鸳俦凤侣 漏泄春光 漏洩春光 投梭之拒 投梭折齿 斗牙拌齿 断金零粉 色胆如天 色胆迷天",
    " 始乱终弃 酒色财气",
  ]
    .join("")
    .split(" "),
);
const sexual = [];
for (const [word, e] of entries)
  if (
    !NOT_SEXUAL.has(word) &&
    (BROTHEL.test(e.meaning) ||
      sentencesOf(e.meaning).some((s) => SEXUAL.test(s) && !ASIDE.test(s)))
  ) {
    sexual.push(`${word}|${frequency.get(word) ?? 0}|${e.meaning}`);
    entries.delete(word);
  }
// And any whose meaning only points at one of those, such as "指" plus one of them.
const gone = sexual.map((row) => row.split("|")[0]);
for (const [word, e] of entries)
  if (gone.some((g) => e.meaning.includes(g))) {
    sexual.push(`${word}|${frequency.get(word) ?? 0}|${e.meaning}`);
    entries.delete(word);
  }

const result = [];
let dropped = 0;
let unexplained = 0;
for (const [word, e] of entries) {
  // Only 成语 with a meaning are accepted: the rest are mostly typos and stray phrases.
  if (!e.meaning) {
    unexplained++;
    continue;
  }
  const first = fixes.has(word) ? e.first : settle(word, word[0], e.first);
  const last = fixes.has(word) ? e.last : settle(word, word.at(-1), e.last);
  if (first && last)
    result.push(
      [word, first, last, frequency.get(word) ?? 0, e.meaning].join("|"),
    );
  else dropped++;
}
result.sort();

// Example sentences, written for the common and known 成语.
const examples = [];
for (const line of await rows("data/chengyu/examples.txt")) {
  const [word, example, ...rest] = line.split("|");
  if (!example || rest.length) throw new Error(`Bad example: ${line}`);
  if (!result.some((r) => r.startsWith(`${word}|`)))
    throw new Error(`Example for a missing 成语: ${word}`);
  if (!example.includes(word))
    throw new Error(`Example doesn't use ${word}: ${example}`);
  if (!/[。！？”]$/.test(example))
    throw new Error(`Example doesn't end a sentence: ${example}`);
  if (examples.some((e) => e.startsWith(`${word}|`)))
    throw new Error(`Two examples: ${word}`);
  examples.push(line);
}

// Accepted from the player, but the site never answers or hints with them.
const quiet = (await rows("data/chengyu/quiet.txt")).flatMap((l) =>
  l.trim().split(/\s+/),
);
const absent = quiet.filter((w) => !result.some((r) => r.startsWith(`${w}|`)));
if (absent.length)
  throw new Error(`Quiet but not in the list: ${absent.join(" ")}`);

const starts = (await rows("data/chengyu/starts.txt")).flatMap((l) =>
  l.trim().split(/\s+/),
);
const missing = starts.filter(
  (w) => !entries.get(w)?.meaning || quiet.includes(w),
);
if (missing.length)
  throw new Error(`Not in the dictionary: ${missing.join(" ")}`);
if (new Set(starts).size !== starts.length)
  throw new Error("A starting 成语 is listed twice");

await writeFile(
  new URL("../../src/data/chengyu.json", import.meta.url),
  `${JSON.stringify({ starts, stories, quiet, sentences: examples, words: result }, null, 0).replaceAll('","', '",\n"')}\n`,
);
console.log(
  `${result.length} 成语, ${starts.length} starts, ${stories.length} stories, ${examples.length} examples, ${dropped} dropped, ${unexplained} without a meaning`,
);
if (process.argv.includes("--unsure")) console.log(unsure.join(" "));
if (process.argv.includes("--gory")) console.log(gory.join(" "));
if (process.argv.includes("--sexual")) console.log(sexual.join("\n"));
