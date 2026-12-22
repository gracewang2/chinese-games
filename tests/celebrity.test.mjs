import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Converter } from "opencc-js/t2cn";
import { isMatch } from "../src/lib/celebrity/match.ts";
import { pickPerson, weightOf } from "../src/lib/celebrity/schedule.ts";

const { people } = JSON.parse(
  readFileSync(
    new URL("../src/data/celebrities.json", import.meta.url),
    "utf8",
  ),
);
const toSimplified = Converter({ from: "t", to: "cn" });
const find = (name) =>
  people.find((p) => p.name === name) ?? assert.fail(`missing ${name}`);
const matches = (guess, name) => isMatch(guess, find(name), toSimplified);

test("every person has six fact-checked hints", () => {
  for (const p of people) {
    assert.equal(p.hints.length, 6, p.name);
    assert.ok(!p.hints.some((h) => h.includes("⚠")), p.name);
  }
});

test("accepts the name, aliases, Traditional characters and loose spacing", () => {
  assert.ok(matches("刘德华", "刘德华"));
  assert.ok(matches("劉德華", "刘德华"));
  assert.ok(matches(" 刘 德华 ", "刘德华"));
  assert.ok(matches("Andy Lau", "刘德华"));
  assert.ok(matches("andylau", "刘德华"));
  assert.ok(matches("ＡＮＤＹ　ＬＡＵ", "刘德华"));
  assert.ok(matches("林峰", "林峯"));
  assert.ok(matches("黃霄雲", "黄霄云"));
});

test("refuses other names and empty guesses", () => {
  assert.ok(!matches("刘德", "刘德华"));
  assert.ok(!matches("张学友", "刘德华"));
  assert.ok(!matches("   ", "刘德华"));
  assert.ok(!matches("。", "刘德华"));
});

test("nobody repeats within a cycle, and the pick is repeatable", () => {
  const n = people.length;
  const start = Math.floor(20_000 / n) * n;
  const seen = new Set();
  for (let day = start; day < start + n; day++)
    seen.add(pickPerson(people, weightOf, day, "celebrity"));
  assert.equal(seen.size, n);
  assert.equal(
    pickPerson(people, weightOf, 20_444, "celebrity"),
    pickPerson(people, weightOf, 20_444, "celebrity"),
  );
});

test("no one closes a cycle and opens the next within 60 days", () => {
  const n = people.length;
  const end = Math.floor(20_000 / n) * n;
  const tail = new Set();
  for (let day = end - 60; day < end; day++)
    tail.add(pickPerson(people, weightOf, day, "celebrity"));
  for (let day = end; day < end + 60; day++)
    assert.ok(!tail.has(pickPerson(people, weightOf, day, "celebrity")));
});

test("weighted people come up about twice as often in the first months", () => {
  const n = people.length;
  let heavy = 0;
  let days = 0;
  for (let cycle = 40; cycle < 60; cycle++)
    for (let d = 0; d < 120; d++) {
      const p =
        people[pickPerson(people, weightOf, cycle * n + d, "celebrity")];
      if (weightOf(p) === 2) heavy++;
      days++;
    }
  const share = people.filter((p) => weightOf(p) === 2).length / n;
  // With weight 2, the early share rises well above the plain share.
  assert.ok(heavy / days > share + 0.1, `${heavy / days} vs ${share}`);
});
