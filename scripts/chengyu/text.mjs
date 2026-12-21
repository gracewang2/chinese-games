// Tidies the downloaded dictionary's meanings, which lost their punctuation.

/** How many characters at the start of `text` are a run of characters from `word`. */
function ownChars(word, text) {
  for (let n = Math.min(word.length - 1, text.length); n > 0; n--)
    if (word.includes(text.slice(0, n))) return n;
  return 0;
}

/** Splits "俱都" into ["俱", "都"] when a clause seems to explain characters in `word`. */
function splitNote(word, clause) {
  let n = ownChars(word, clause);
  if (!n) return null;
  // "依、顺顺从" explains two characters at once.
  while (clause[n] === "、") {
    const more = ownChars(word, clause.slice(n + 1));
    if (!more) break;
    n += 1 + more;
  }
  const term = clause.slice(0, n);
  const note = clause.slice(n);
  // "一眼看去", "不认为是对的" and "井底的蛙" are ordinary sentences, not notes.
  if (
    !note ||
    /^[一不三]$/.test(term) ||
    /^[，。：:、的了着过里得是]/.test(note)
  )
    return null;
  return [term, note];
}

// Everyday words that happen to start with a character of the 成语.
const WORDS =
  /^(喜欢|事情|事实|天空|天地|天气|心里|心情|心思|心神|心中|心跳|水光|水位|水边|水流|脑袋|眼睛|眼力|头发|头脑|头上|头顶|身体|身子|身分|风里|山岳|山野|山和|山上|山峦|前面|后面|人群|人世|人家|人们|家里|家庭|家户|名声|名字|国家|功业|花儿|桃花|树想|精神|精心|精密|精良|枪杆|雷声|丧失|号啕|重新|政事|手上|手脚|同处|兵器|两边|外面|城里|车子|车辆|地上|声音|笑声|歌声|说话|生长|生存|生活|道路|门前|气势|感激|血流|飞翔|坐着|看见|听见|知道|想到|夜里|树木|树叶|草木|鸟儿|一刀斩|一口咬|一年|不伦不|不慌|不说|从开头|人马|千条|万道|分路|床上|另外|天下闻|舌如|大幅|雨大|妖怪|嫌弃|家家|左右|归结|恨到|拍桌|拍掌|风和|星斗|无法|时时|有开头|杀鸡给|果然|果真|谲诡|滂沱大|火烧到|灯光|行事|生下|百年也|石头|空空洞|箭已|锣鼓|纨裤|衣食|聚细|肝肠一|街坊邻|豪迈|赤手空|追究|遇水阻|遮蔽|和声|雨后|马前|沙土|鬼怪|无声|热气蒸|铭刻|养育|坚定|安定下)/;

const notesIn = (word, sentence) =>
  sentence
    .replace(/。$/, "")
    .split("；")
    .map((clause) => splitNote(word, clause));

const tidy = (text) =>
  text
    .replace(/[“”"·](?=指)|[“”"]/g, "")
    .replace(/[◇◆」↑∪‖]/g, "。")
    .replace(/。+/g, "。")
    .replace(/忪懈/g, "松懈")
    .replace(/非肠怕/g, "非常害怕")
    .replace(/(看东西|认识|听起来|处于)凝/g, "$1模糊")
    .replace(/∶象/g, "。像")
    .replace(/[∶≤×⊥∠∝∑]/g, "。")
    // 像 was once written 象; the rest are words that really use 象.
    .replace(
      /(?<![现形对景气印抽大想迹意表万物星脉险幻卦假巨乱])象(?![征牙棋声眼])/g,
      "像",
    )
    .replace(/的的/g, "的")
    .trim();
const sentencesOf = (text) => text.match(/[^。]+。?/g) ?? [];

/** Counts each note in the whole dictionary: real ones such as 俱 → 都 keep coming back. */
export function countNotes(entries) {
  const counts = new Map();
  for (const [word, text] of entries)
    for (const sentence of sentencesOf(tidy(text)).slice(0, -1))
      for (const note of notesIn(word, sentence)) {
        const key = note?.join("：");
        if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
      }
  return counts;
}

/** Drops the notes on single characters that come before a meaning. Leaves doubtful ones alone. */
export function cleanMeaning(word, text, counts) {
  const sentences = sentencesOf(tidy(text));
  let kept = 0;
  for (let i = 0; i < sentences.length - 1; i++) {
    const notes = notesIn(word, sentences[i]);
    const sure = ([term, note]) =>
      !WORDS.test(term + note) &&
      (counts.get(`${term}：${note}`) > 1 ||
        note.startsWith(term) ||
        /^(指|比喻|形容|本指|原指|古代|古时|旧时)/.test(note) ||
        notes.length > 1 ||
        note.length <= 6);
    if (!notes.every((n) => n && sure(n))) break;
    kept = i + 1;
  }
  return sentences.slice(kept).join("");
}

/**
 * Drops sentences that only point at another entry, such as "同愤愤不平" or "亦作某某".
 * An entry that says nothing else takes the other one's meaning. `meaningOf` returns
 * undefined for anything that isn't an entry, so "见到有利可图就不顾道义" is kept.
 */
export function followReferences(text, meaningOf) {
  let target;
  const kept = sentencesOf(text).filter((sentence) => {
    const [, mark, other] =
      sentence.match(/^(亦作|也作|又作|亦称|同|见|犹言|犹)(.+?)。?$/) ?? [];
    if (!mark) return true;
    const meaning = meaningOf(other);
    if (meaning === undefined) return !/^(亦|也|又)/.test(mark);
    target ??= meaning;
    return false;
  });
  return kept.join("") || target || text;
}

/**
 * Tidies what followReferences leaves: "邱，同丘。" notes on how a character is written
 * go when something else is said, and "犹言" ("as if saying") is dropped.
 */
export function plainMeaning(text) {
  const note = /^[^，。]{1,3}[，,]?(同|通|一本作)[^，。]{1,3}[。，]?$/;
  const kept = sentencesOf(text).filter((s) => !note.test(s));
  return (kept.length ? kept.join("") : text)
    .replace(/(^|。|[①-⑩])犹言/g, "$1")
    .replace(/，犹言/g, "，也就是");
}
