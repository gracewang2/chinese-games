import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { puzzleDay } from "../src/lib/daily.ts";
import { nextStreak } from "../src/lib/storage.ts";
import { markGuess, onlyHan, safeTitle } from "../src/lib/poetry/rules.ts";
import { pickQuestions } from "../src/lib/poetry/schedule.ts";

const data = JSON.parse(
  readFileSync(new URL("../src/data/poems.json", import.meta.url), "utf8"),
);
const poems = new Map(data.poems.map((p) => [p.id, p]));
const isHongloumeng = (q) => poems.get(q.poem).author === "曹雪芹";
const marks = (guess, answer) =>
  markGuess(guess, answer)
    .map((m) => m[0])
    .join("");

test("marks characters, counting repeats", () => {
  assert.equal(marks("疑是地上霜", "疑是地上霜"), "ccccc");
  assert.equal(marks("霜是地上疑", "疑是地上霜"), "pcccp");
  assert.equal(marks("春风吹又生", "疑是地上霜"), "aaaaa");
  // The answer has one 霜, so only one guessed 霜 counts.
  assert.equal(marks("霜霜霜霜霜", "疑是地上霜"), "aaaac");
  assert.equal(marks("霜霜天地人", "疑是地上霜"), "paapa");
  assert.equal(marks("唯有杜康", "惟有杜康"), "cccc");
});

test("ignores punctuation and hides answers in titles", () => {
  assert.equal(onlyHan(" 疑是，地上霜。abc"), "疑是地上霜");
  assert.equal(safeTitle("如梦令·昨夜雨疏风骤", "昨夜雨疏风骤"), "如梦令");
  assert.equal(safeTitle("静夜思", "疑是地上霜"), "静夜思");
});

for (const level of ["easy", "medium", "hard"]) {
  test(`${level}: a year of valid daily sets`, () => {
    const pool = data.questions.filter((q) => q.level === level);
    const start = puzzleDay(new Date("2026-12-20T12:00:00Z")).day;
    const lastSeen = new Map();
    let soonest = Infinity;
    for (let day = start; day < start + 365; day++) {
      const set = pickQuestions(pool, isHongloumeng, day, level);
      assert.equal(set.length, 10);
      assert.equal(new Set(set.map((q) => q.poem)).size, 10);
      assert.equal(set.filter(isHongloumeng).length, level === "hard" ? 1 : 0);
      for (const q of set) {
        if (lastSeen.has(q.id))
          soonest = Math.min(soonest, day - lastSeen.get(q.id));
        lastSeen.set(q.id, day);
      }
    }
    console.log(
      level,
      "questions used",
      lastSeen.size,
      "soonest repeat (days)",
      soonest,
    );
    assert.ok(soonest >= 20, `a question repeated after ${soonest} days`);
    const again = pickQuestions(pool, isHongloumeng, start, level);
    assert.deepEqual(again, pickQuestions(pool, isHongloumeng, start, level));
  });
}

test("the day changes at midnight in New York", () => {
  const key = (t) => puzzleDay(new Date(t)).date;
  assert.equal(key("2026-12-20T04:59:59Z"), "2026-12-19");
  assert.equal(key("2026-12-20T05:00:00Z"), "2026-12-20");
  assert.equal(key("2027-07-01T04:00:00Z"), "2027-07-01");
  assert.equal(
    puzzleDay(new Date("2027-03-15T12:00:00Z")).day -
      puzzleDay(new Date("2027-03-13T12:00:00Z")).day,
    2,
  );
});

test("streaks count days in a row, once a day", () => {
  const one = nextStreak(null, "2026-12-31");
  assert.equal(nextStreak(one, "2026-12-31").count, 1);
  const two = nextStreak(one, "2027-01-01");
  assert.equal(two.count, 2);
  assert.deepEqual(nextStreak(two, "2027-01-03"), {
    last: "2027-01-03",
    count: 1,
    best: 2,
  });
});
