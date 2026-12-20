# Poem data

`npm run build:poems` turns these files into `src/data/poems.json`, which the site reads.

- `famous-poems.txt`: famous poems in their textbook wording.
- `more-poems.txt`: more poems from 先秦 to 近代, so every period is represented.
- `hongloumeng-poems.txt`: poems from 红楼梦, copied from Chinese Wikisource (public domain).
- `easy-lines.txt`: the hand-picked lines for 简单 mode.
- `corrections.txt`: fixes for typos in the downloaded sources.
- `excluded-lines.txt`: lines with doubtful wording, never used as answers.
- `excluded-poems.txt`: poems left out because the source text is incomplete or doubtful.

Other poems come from [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)
(MIT License, Copyright (c) 2016 JackeyGao), downloaded at a fixed version and converted
to Simplified Chinese with opencc-js.
