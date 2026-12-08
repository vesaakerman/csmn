const verses = [
  {
    reference: "Psalm 23:2",
    chineseReference: "诗篇 23:2",
    english:
      "He maketh me to lie down in green pastures: he leadeth me beside the still waters.",
    chinese: "他使我躺卧在青草地上，领我在可安歇的水边。",
  },
  {
    reference: "Psalm 46:1",
    chineseReference: "诗篇 46:1",
    english: "God is our refuge and strength, a very present help in trouble.",
    chinese: "神是我们的避难所，是我们的力量，是我们在患难中随时的帮助。",
  },
  {
    reference: "Psalm 119:105",
    chineseReference: "诗篇 119:105",
    english: "Thy word is a lamp unto my feet, and a light unto my path.",
    chinese: "你的话是我脚前的灯，是我路上的光。",
  },
  {
    reference: "Proverbs 3:5",
    chineseReference: "箴言 3:5",
    english:
      "Trust in the LORD with all thine heart; and lean not unto thine own understanding.",
    chinese: "你要专心仰赖耶和华，不可倚靠自己的聪明。",
  },
  {
    reference: "Psalm 100:2",
    chineseReference: "诗篇 100:2",
    english:
      "Serve the LORD with gladness: come before his presence with singing.",
    chinese: "你们当乐意事奉耶和华，当来向他歌唱！",
  },
  {
    reference: "Psalm 23:1",
    chineseReference: "诗篇 23:1",
    english: "The LORD is my shepherd; I shall not want.",
    chinese: "耶和华是我的牧者，我必不致缺乏。",
  },
  {
    reference: "Psalm 118:24",
    chineseReference: "诗篇 118:24",
    english:
      "This is the day which the LORD hath made; we will rejoice and be glad in it.",
    chinese: "这是耶和华所定的日子，我们在其中要高兴欢喜！",
  },
];
export function dailyVerse(date = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const index = Math.floor(
    (Date.parse(day + "T00:00:00Z") - Date.parse("2026-12-07T00:00:00Z")) /
      86400000,
  );
  return verses[((index % verses.length) + verses.length) % verses.length];
}
