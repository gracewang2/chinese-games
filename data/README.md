# Game data

Each game has its own folder here and in `scripts/`, with the same name as its folders in
`src/lib/`, `src/components/` and `src/app/`.

## 诗词填空 (`poetry/`)

`npm run build:poetry` turns these files into `src/data/poems.json`, which the site reads.

- `famous-poems.txt`: famous poems in their textbook wording.
- `more-poems.txt`: more poems from 先秦 to 近代, so every period is represented.
- `hongloumeng-poems.txt`: poems from 红楼梦, copied from Chinese Wikisource (public domain).
- `curriculum-poems.txt`: textbook poems the other files lack.
- `curriculum.txt`: poems every line of which is a question: the 75 recommended primary-school
  poems for 简单, and the other textbook poems for 中等.
- `famous-lines.txt`: famous lines from other poems. Lines marked ★ are household names and go in
  简单; the rest go in 中等, where at least 4 of each day's 10 questions are famous lines.
  Everything else is 困难.
- `corrections.txt`: fixes for typos in the downloaded sources.
- `excluded-lines.txt`: lines with doubtful wording, never used as answers.
- `excluded-poems.txt`: poems left out because the source text is incomplete or doubtful.

Other poems come from [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)
(MIT License, Copyright (c) 2016 JackeyGao), downloaded at a fixed version and converted
to Simplified Chinese with opencc-js.

## 成语接龙 (`chengyu/`)

`npm run build:chengyu` makes `src/data/chengyu.json`. Each row is
`成语|first sound|last sound|how common it is|meaning`.

- `starts.txt`: the 成语 that open each day's game, used in a shuffled order.
- `meanings.txt`: hand-edited meanings that replace the dictionary's.
- `meanings-less-common.txt`: the same for less common 成语, which keep their usage counts.
- `stories.txt`: meanings and origin stories written for this site.
- `extra.txt`: familiar 成语 the dictionary lacks.
- `corrections.txt`: fixes for wrong sounds, and entries to remove.
- `examples.txt`: example sentences written for this site, one for every common or known
  成语 (used at least 20 times in the counts). Each must contain the 成语 exactly.
- `quiet.txt`: crude 成语 the player may use but the site never answers or hints with.

Only 成语 with a meaning are accepted. Words from the usage counts or jieba that have none are dropped, since most are typos or ordinary phrases. To keep one, give it a meaning in `meanings-less-common.txt`.

The build also leaves out, by rule rather than by name, rare 成语 about torture and gore, and any 成语 whose main sense is sexual. See `GORY` and `SEXUAL` in `scripts/chengyu/build.mjs`; `NOT_SEXUAL` lists harmless ones the patterns would otherwise catch.

The dictionary is from [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) (MIT License)
and the usage counts are from [THUOCL](https://github.com/thunlp/THUOCL) (MIT License,
THUNLP, Tsinghua University). Extra set
phrases that players may use are from [jieba](https://github.com/fxsjy/jieba) (MIT License).
All are downloaded at a fixed version.

## 猜明星 (`celebrities/`)

`npm run build:celebrity` makes `src/data/celebrities.json` from `celebrities.txt`. Each block is
one person or group: a header `名字 | 其他可接受答案 | 地区 | 成名年代` and six hints, hardest first.
Answers also match in Traditional characters, ignoring spaces, punctuation and case.

- Only hint 6 may use characters from the name; the build lists hints 1–5 that do, to check by hand.
- Hints 1–5 were checked against each person's Wikipedia article; hint 6 (nicknames, quotes) by
  web search or by hand. The build refuses any hint still marked ⚠ (not yet fact-checked).
- Everyone appears once per cycle (about 16 months). Hong Kong and Taiwan stars, and those famous
  since 2010, tend to come earlier in each cycle, so they turn up about twice as often.
