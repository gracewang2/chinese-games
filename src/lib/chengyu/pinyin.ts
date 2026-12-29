import { pinyin } from "pinyin-pro";

/** 成语 that pinyin-pro reads wrongly. */
const FIXES: Record<string, string> = Object.fromEntries(
  `一哄而上 yī hòng ér shàng
  一哄而起 yī hòng ér qǐ
  一哄而散 yī hòng ér sàn
  一应俱全 yī yīng jù quán
  一朝一夕 yī zhāo yī xī
  一盘散沙 yī pán sǎn shā
  一着不慎 yī zhāo bù shèn
  不舍昼夜 bù shě zhòu yè
  倒打一耙 dào dǎ yī pá
  倒背如流 dào bèi rú liú
  倒行逆施 dào xíng nì shī
  半身不遂 bàn shēn bù suí
  各行其是 gè xíng qí shì
  塞翁之马 sài wēng zhī mǎ
  塞翁失马 sài wēng shī mǎ
  多行不义必自毙 duō xíng bù yì bì zì bì
  山重水复 shān chóng shuǐ fù
  强人所难 qiǎng rén suǒ nán
  曲突徙薪 qū tū xǐ xīn
  替天行道 tì tiān xíng dào
  有朝一日 yǒu zhāo yī rì
  气焰嚣张 qì yàn xiāo zhāng
  甚嚣尘上 shèn xiāo chén shàng
  破镜重圆 pò jìng chóng yuán
  老调重弹 lǎo diào chóng tán
  舍己为人 shě jǐ wèi rén
  舍己救人 shě jǐ jiù rén
  舍本逐末 shě běn zhú mò
  舍生取义 shě shēng qǔ yì
  舍生忘死 shě shēng wàng sǐ
  衣锦还乡 yì jǐn huán xiāng
  远涉重洋 yuǎn shè chóng yáng
  过五关斩六将 guò wǔ guān zhǎn liù jiàng
  一吐为快 yī tǔ wéi kuài
  不足为虑 bù zú wéi lǜ
  养虎为患 yǎng hǔ wéi huàn
  化敌为友 huà dí wéi yǒu
  化零为整 huà líng wéi zhěng
  我为鱼肉 wǒ wéi yú ròu
  攻心为上 gōng xīn wéi shàng
  民为邦本 mín wéi bāng běn
  混为一谈 hùn wéi yī tán
  翻手为云 fān shǒu wéi yún
  融为一体 róng wéi yī tǐ
  走为上计 zǒu wéi shàng jì
  金石为开 jīn shí wéi kāi`
    .split("\n")
    .map((line) => {
      const [word, ...syllables] = line.trim().split(" ");
      return [word, syllables.join(" ")];
    }),
);

const toneless = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300\u0301\u0304\u030c]/g, "")
    .normalize("NFC");

/**
 * Pinyin with tone marks, as written in dictionaries (一 and 不 keep their own tones).
 * `first` and `last` are the toneless sounds the game links by, so the two agree.
 */
export function toPinyin(word: string, first: string, last: string): string {
  if (FIXES[word]) return FIXES[word];
  const chars = [...word];
  const syllables = pinyin(word, { type: "array", toneSandhi: false });
  for (const [i, sound] of [
    [0, first],
    [chars.length - 1, last],
  ] as const) {
    if (toneless(syllables[i]) === sound) continue;
    // A character with several readings, such as 朝 in 朝三暮四.
    const match = pinyin(chars[i], { type: "array", multiple: true }).find(
      (s) => toneless(s) === sound,
    );
    if (match) syllables[i] = match;
  }
  return syllables.join(" ");
}
