import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  cleanMeaning,
  countNotes,
  followReferences,
} from "../scripts/chengyu/text.mjs";
import { createEngine, pickStart } from "../src/lib/chengyu/engine.ts";
import { toPinyin } from "../src/lib/chengyu/pinyin.ts";
import { randomFrom } from "../src/lib/random.ts";

const data = JSON.parse(
  readFileSync(new URL("../src/data/chengyu.json", import.meta.url), "utf8"),
);
const engine = createEngine(data.words, data);
const get = (word) =>
  engine.entries.get(word) ?? assert.fail(`missing ${word}`);
const connects = (a, b) => engine.connects(get(a), get(b));

test("links by sound, ignoring tones", () => {
  assert.ok(connects("一马当先", "先发制人")); // same character
  assert.ok(connects("一马当先", "仙风道骨")); // same sound
  assert.ok(connects("一马当先", "显而易见")); // different tone
  assert.ok(!connects("一马当先", "心想事成")); // xian is not xin
  assert.ok(connects("重见天日", "日新月异"));
  assert.ok(!connects("心想事成", "神采飞扬")); // cheng is not shen
  assert.ok(connects("一针见血", "学以致用")); // 血 can be xue
});

test("uses the reading each 成语 really has", () => {
  for (const [word, first, last] of [
    ["重蹈覆辙", "chong", "zhe"],
    ["重建家园", "chong", "yuan"],
    ["否极泰来", "pi", "lai"],
    ["拔苗助长", "ba", "zhang"],
    ["各有所长", "ge", "chang"],
    ["物美价廉", "wu", "lian"],
    ["绿草如茵", "lü", "yin"],
    ["勤学苦练", "qin", "lian"],
  ]) {
    const entry = get(word);
    assert.deepEqual([entry.first, entry.last], [first, last], word);
  }
  assert.ok(!engine.entries.has("百事可乐"));
  assert.ok(connects("五湖四海", "海天一色"));
});

test("every starting 成语 has plenty of answers, and none repeats early", () => {
  const thin = data.starts.filter(
    (w) =>
      data.words.filter((r) => {
        const [, first, , frequency] = r.split("|");
        return first === get(w).last && frequency >= 300;
      }).length < 8,
  );
  assert.deepEqual(thin, []);
  const days = Array.from({ length: data.starts.length }, (_, i) =>
    pickStart(data.starts, 20000 + i),
  );
  assert.equal(new Set(days).size, data.starts.length);
});

test("plays long games without breaking its own rules", () => {
  const random = randomFrom("players");
  let replies = 0;
  let rare = 0;
  let won = 0;
  const lengths = [];
  for (let game = 0; game < 260; game++) {
    let last = get(data.starts[game % data.starts.length]);
    const used = new Set([last.word]);
    let turns = 0;
    while (turns < 60) {
      const options = [...engine.entries.values()].filter(
        (e) => e.frequency >= 300 && !used.has(e.word) && e.first === last.last,
      );
      // With no common answer left, play whatever exists: the site promises one.
      const mine = options.length
        ? options[Math.floor(random() * options.length)]
        : engine.examples(last, used, 1)[0];
      assert.ok(mine, `the site left nothing to follow ${last.word}`);
      assert.ok(engine.connects(last, mine));
      used.add(mine.word);
      turns++;
      const reply = engine.pick(mine, used, randomFrom(`test:${mine.word}`));
      if (!reply) {
        won++;
        break;
      }
      // A seeded generator gives repeatable replies.
      assert.deepEqual(
        reply,
        engine.pick(mine, used, randomFrom(`test:${mine.word}`)),
      );
      assert.ok(engine.connects(mine, reply) && !used.has(reply.word));
      used.add(reply.word);
      replies++;
      if (reply.frequency < 300) rare++;
      last = reply;
    }
    lengths.push(turns);
  }
  lengths.sort((a, b) => a - b);
  console.log(
    `replies ${replies}, rare ${rare}, site stumped ${won}/260, median length ${lengths[130]}, shortest ${lengths[0]}`,
  );
  assert.ok(rare / replies < 0.1);
});

test("accepts quiet 成语 from the player but never offers them", () => {
  const quiet = new Set(data.quiet);
  assert.ok(quiet.size > 0);
  for (const word of quiet) {
    const entry = get(word);
    assert.ok(entry.meaning, `${word} needs a meaning`);
    // Every 成语 that could come before it: none may be answered or hinted with it.
    for (const before of engine.entries.values()) {
      if (before.last !== entry.first) continue;
      for (let i = 0; i < 5; i++)
        assert.notEqual(
          engine.pick(before, new Set(), randomFrom(`${before.word}:${i}`))
            ?.word,
          word,
        );
      assert.ok(
        !engine.examples(before, new Set(), 50).some((e) => e.word === word),
      );
    }
  }
});

test("drops notes without breaking ordinary sentences", () => {
  const counts = countNotes([]);
  const fix = (word, text) => cleanMeaning(word, text, counts);
  assert.equal(fix("两败俱伤", "俱都。双方都受到损伤。"), "双方都受到损伤。");
  assert.equal(
    fix("兼收并蓄", "收收罗；蓄储藏，容纳。把不同的东西收下来。"),
    "把不同的东西收下来。",
  );
  for (const [word, text] of [
    ["井底之蛙", "井底的蛙只能看到井口那么大的一块天。比喻见识狭窄的人。"],
    ["不以为然", "不认为是对的。表示不同意。"],
    ["水涨船高", "水位升高，船身也随之浮起。比喻事物随基础提高。"],
  ])
    assert.equal(fix(word, text), text);
});

test("follows references without dropping real meanings", () => {
  const meaningOf = (word) => ({ 愤愤不平: "心中不服，感到气愤。" })[word];
  assert.equal(
    followReferences("同愤愤不平。", meaningOf),
    "心中不服，感到气愤。",
  );
  assert.equal(
    followReferences("感到气愤。同愤愤不平。", meaningOf),
    "感到气愤。",
  );
  assert.equal(
    followReferences("犹言愤愤不平。", meaningOf),
    "心中不服，感到气愤。",
  );
  assert.equal(
    followReferences("犹言愤愤不平。形容很生气。", meaningOf),
    "形容很生气。",
  );
  for (const text of ["见到有利可图就不顾道义。", "同时进行，不相冲突。"])
    assert.equal(followReferences(text, meaningOf), text);
});

test("common 成语 all have a meaning", () => {
  assert.deepEqual(
    [...engine.entries.values()]
      .filter((e) => e.frequency >= 20 && !e.meaning)
      .map((e) => e.word),
    [],
  );
});

test("every starting 成语 has a story", () => {
  assert.deepEqual(
    data.starts.filter((w) => !get(w).story),
    [],
  );
});

test("common 成语 the site may say all have an example", () => {
  assert.deepEqual(
    [...engine.entries.values()]
      .filter((e) => e.frequency >= 20 && !e.quiet && !e.example)
      .map((e) => e.word),
    [],
  );
});

test("writes pinyin with tones that agrees with the linking sounds", () => {
  const read = (word) => {
    const { first, last } = get(word);
    return toPinyin(word, first, last);
  };
  assert.equal(read("画龙点睛"), "huà lóng diǎn jīng");
  assert.equal(read("朝三暮四"), "zhāo sān mù sì");
  assert.equal(read("一言一行"), "yī yán yī xíng");
  assert.equal(read("塞翁失马"), "sài wēng shī mǎ");
});
