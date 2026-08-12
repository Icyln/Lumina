export type DailyVerse = { reference: string; text: string; book: string; chapter: number; verse: number };

export const dailyVerses: DailyVerse[] = [
  {
    reference: "Psalm 119:105",
    text: "Your word is a lamp to my feet, and a light for my path.",
    book: "Psalms",
    chapter: 119,
    verse: 105,
  },
  {
    reference: "John 14:27",
    text: "Peace I leave with you. My peace I give to you; not as the world gives, I give to you.",
    book: "John",
    chapter: 14,
    verse: 27,
  },
  {
    reference: "Proverbs 3:5",
    text: "Trust in Yahweh with all your heart, and don’t lean on your own understanding.",
    book: "Proverbs",
    chapter: 3,
    verse: 5,
  },
  {
    reference: "Isaiah 41:10",
    text: "Don’t be afraid, for I am with you. Don’t be dismayed, for I am your God.",
    book: "Isaiah",
    chapter: 41,
    verse: 10,
  },
  {
    reference: "Romans 8:28",
    text: "We know that all things work together for good for those who love God.",
    book: "Romans",
    chapter: 8,
    verse: 28,
  },
  {
    reference: "Philippians 4:6",
    text: "In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God.",
    book: "Philippians",
    chapter: 4,
    verse: 6,
  },
  {
    reference: "Micah 6:8",
    text: "What does Yahweh require of you, but to act justly, to love mercy, and to walk humbly with your God?",
    book: "Micah",
    chapter: 6,
    verse: 8,
  },
  { reference: "Psalm 46:10", text: "Be still, and know that I am God.", book: "Psalms", chapter: 46, verse: 10 },
  {
    reference: "Matthew 11:28",
    text: "Come to me, all you who labor and are heavily burdened, and I will give you rest.",
    book: "Matthew",
    chapter: 11,
    verse: 28,
  },
  {
    reference: "Lamentations 3:23",
    text: "They are new every morning. Great is your faithfulness.",
    book: "Lamentations",
    chapter: 3,
    verse: 23,
  },
];

export function getDailyVerse(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
  return dailyVerses[Math.abs(day) % dailyVerses.length];
}
