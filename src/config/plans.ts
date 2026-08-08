export type PlanTemplate = {
  slug: string;
  title: string;
  description: string;
  durationDays: number;
  estimatedMinutes: number;
  category: string;
  coverFigureSlug?: string;
  readings: Array<{
    dayNumber: number;
    title: string;
    book: string;
    chapterStart: number;
    chapterEnd: number;
    reflectionPrompt: string;
  }>;
};

const rangePlan = (
  slug: string,
  title: string,
  description: string,
  book: string,
  chapters: number,
  category: string,
  prompt: (chapter: number) => string,
  coverFigureSlug?: string,
): PlanTemplate => ({
  slug,
  title,
  description,
  durationDays: chapters,
  estimatedMinutes: 8,
  category,
  coverFigureSlug,
  readings: Array.from({ length: chapters }, (_, index) => ({
    dayNumber: index + 1,
    title: `${book} ${index + 1}`,
    book,
    chapterStart: index + 1,
    chapterEnd: index + 1,
    reflectionPrompt: prompt(index + 1),
  })),
});

export const planTemplates: PlanTemplate[] = [
  rangePlan(
    "gospel-of-john-21-days",
    "Gospel of John in 21 Days",
    "Walk slowly through the signs, conversations, claims, death, and resurrection of Jesus.",
    "John",
    21,
    "Gospels",
    (chapter) => `What does John ${chapter} reveal about who Jesus is and how people respond to him?`,
    "john-the-baptist",
  ),
  {
    slug: "psalms-in-30-days",
    title: "Psalms in 30 Days",
    description: "Build a vocabulary for praise, grief, trust, confession, waiting, and hope.",
    durationDays: 30,
    estimatedMinutes: 10,
    category: "Prayer",
    coverFigureSlug: "david",
    readings: Array.from({ length: 30 }, (_, index) => ({
      dayNumber: index + 1,
      title: `Psalms ${index * 5 + 1}–${Math.min(index * 5 + 5, 150)}`,
      book: "Psalms",
      chapterStart: index * 5 + 1,
      chapterEnd: Math.min(index * 5 + 5, 150),
      reflectionPrompt: "Which phrase gives words to what you are carrying today?",
    })),
  },
  {
    slug: "life-of-jesus-28-days",
    title: "The Life of Jesus",
    description: "A four-week guided journey through key moments from the Gospels.",
    durationDays: 28,
    estimatedMinutes: 12,
    category: "Gospels",
    coverFigureSlug: "mary",
    readings: [
      ["Luke", 1], ["Luke", 2], ["Matthew", 3], ["Matthew", 4], ["Matthew", 5], ["Matthew", 6], ["Matthew", 7],
      ["Mark", 1], ["Mark", 2], ["Mark", 4], ["Mark", 5], ["Mark", 6], ["Mark", 8], ["Mark", 9],
      ["John", 2], ["John", 3], ["John", 4], ["John", 6], ["John", 8], ["John", 10], ["John", 11],
      ["John", 13], ["John", 14], ["John", 15], ["John", 17], ["John", 19], ["John", 20], ["John", 21],
    ].map(([book, chapter], index) => ({
      dayNumber: index + 1,
      title: `${book} ${chapter}`,
      book: String(book),
      chapterStart: Number(chapter),
      chapterEnd: Number(chapter),
      reflectionPrompt: "What action, question, or response draws your attention in this chapter?",
    })),
  },
  rangePlan(
    "proverbs-in-31-days",
    "Wisdom for Everyday Life",
    "Read one chapter of Proverbs each day and notice how wisdom becomes practical.",
    "Proverbs",
    31,
    "Wisdom",
    (chapter) => `Which instruction in Proverbs ${chapter} could shape one decision today?`,
    "solomon",
  ),
  {
    slug: "women-of-the-bible-14-days",
    title: "Women of the Bible",
    description: "Meet fourteen women whose stories hold courage, complexity, faith, grief, service, and hope.",
    durationDays: 14,
    estimatedMinutes: 12,
    category: "People",
    coverFigureSlug: "ruth",
    readings: [
      ["Genesis", 3, "Eve"], ["Genesis", 18, "Sarah"], ["Genesis", 24, "Rebekah"], ["Exodus", 2, "Miriam"],
      ["Judges", 4, "Deborah"], ["Ruth", 1, "Ruth"], ["1 Samuel", 1, "Hannah"], ["Esther", 4, "Esther"],
      ["Luke", 1, "Mary"], ["Luke", 2, "Anna"], ["Luke", 8, "Mary Magdalene"], ["Luke", 10, "Martha"],
      ["John", 4, "The Samaritan woman"], ["John", 20, "Mary Magdalene"],
    ].map(([book, chapter, person], index) => ({
      dayNumber: index + 1,
      title: String(person),
      book: String(book),
      chapterStart: Number(chapter),
      chapterEnd: Number(chapter),
      reflectionPrompt: `What do you notice about ${person}’s choices, circumstances, and response to God?`,
    })),
  },
  {
    slug: "courage-and-faith-14-days",
    title: "Courage and Faith",
    description: "Fourteen readings about courage that grows from trust rather than self-confidence.",
    durationDays: 14,
    estimatedMinutes: 10,
    category: "Character",
    coverFigureSlug: "joshua",
    readings: [
      ["Joshua", 1], ["Judges", 4], ["1 Samuel", 17], ["1 Kings", 18], ["2 Kings", 5], ["Esther", 4], ["Daniel", 3],
      ["Daniel", 6], ["Matthew", 14], ["Mark", 5], ["Luke", 7], ["John", 11], ["Acts", 4], ["Acts", 16],
    ].map(([book, chapter], index) => ({
      dayNumber: index + 1,
      title: `${book} ${chapter}`,
      book: String(book),
      chapterStart: Number(chapter),
      chapterEnd: Number(chapter),
      reflectionPrompt: "Where does courage come from in this passage, and what does it make possible?",
    })),
  },
  rangePlan(
    "genesis-foundations-14-days",
    "Genesis: Beginnings and Promise",
    "Spend two weeks with creation, human calling, brokenness, covenant, and the first movements of God’s promise.",
    "Genesis",
    14,
    "Foundations",
    (chapter) => `What pattern of human choice and God’s faithfulness appears in Genesis ${chapter}?`,
    "abraham",
  ),
  rangePlan(
    "acts-church-on-the-move-28-days",
    "Acts: The Church on the Move",
    "Follow the Spirit-led witness of the early church from Jerusalem to the wider Roman world.",
    "Acts",
    28,
    "New Testament",
    (chapter) => `Where do you notice courage, community, or the Spirit’s guidance in Acts ${chapter}?`,
    "paul",
  ),
  rangePlan(
    "romans-grace-and-new-life-16-days",
    "Romans: Grace and New Life",
    "Read Paul’s careful account of grace, faith, renewed humanity, and a life offered to God.",
    "Romans",
    16,
    "Letters",
    (chapter) => `What does Romans ${chapter} reveal about grace and the shape of renewed life?`,
    "paul",
  ),
  {
    slug: "praying-with-jesus-10-days",
    title: "Praying With Jesus",
    description: "Ten Gospel readings that show Jesus withdrawing, asking, thanking, lamenting, and teaching his followers to pray.",
    durationDays: 10,
    estimatedMinutes: 9,
    category: "Prayer",
    coverFigureSlug: "mary",
    readings: [
      ["Matthew", 6, "Prayer without performance"], ["Matthew", 11, "Receiving rest"], ["Matthew", 26, "Honest surrender"],
      ["Mark", 1, "A quiet place"], ["Mark", 9, "Help my unbelief"], ["Luke", 11, "Teach us to pray"],
      ["Luke", 18, "Persistent prayer"], ["John", 11, "Gratitude before the answer"], ["John", 17, "Jesus prays for his people"],
      ["Luke", 22, "Strength in testing"],
    ].map(([book, chapter, title], index) => ({ dayNumber: index + 1, title: String(title), book: String(book), chapterStart: Number(chapter), chapterEnd: Number(chapter), reflectionPrompt: "What does this passage invite you to bring honestly before God?" })),
  },
  {
    slug: "hope-in-hard-seasons-10-days",
    title: "Hope in Hard Seasons",
    description: "A gentle collection for grief, uncertainty, waiting, endurance, and hope that does not deny difficulty.",
    durationDays: 10,
    estimatedMinutes: 10,
    category: "Hope",
    coverFigureSlug: "job",
    readings: [
      ["Psalms", 13], ["Psalms", 42], ["Psalms", 46], ["Lamentations", 3], ["Isaiah", 40],
      ["Habakkuk", 3], ["Matthew", 6], ["John", 14], ["Romans", 8], ["Revelation", 21],
    ].map(([book, chapter], index) => ({ dayNumber: index + 1, title: `${book} ${chapter}`, book: String(book), chapterStart: Number(chapter), chapterEnd: Number(chapter), reflectionPrompt: "Where does this passage make room for pain, and where does it locate hope?" })),
  },
  {
    slug: "covenant-story-12-days",
    title: "The Covenant Story",
    description: "Trace God’s faithful commitments through Noah, Abraham, Israel, David, the prophets, and Jesus.",
    durationDays: 12,
    estimatedMinutes: 12,
    category: "Biblical Theology",
    coverFigureSlug: "noah",
    readings: [
      ["Genesis", 9, "Noah"], ["Genesis", 12, "Abraham’s call"], ["Genesis", 15, "Promise and trust"],
      ["Exodus", 19, "A priestly people"], ["Exodus", 24, "Covenant confirmed"], ["Deuteronomy", 6, "Love and faithfulness"],
      ["2 Samuel", 7, "David’s house"], ["Jeremiah", 31, "A new covenant"], ["Ezekiel", 36, "A new heart"],
      ["Luke", 22, "The covenant meal"], ["Hebrews", 8, "A better covenant"], ["Revelation", 21, "God dwelling with humanity"],
    ].map(([book, chapter, title], index) => ({ dayNumber: index + 1, title: String(title), book: String(book), chapterStart: Number(chapter), chapterEnd: Number(chapter), reflectionPrompt: "What does God promise, and what kind of faithful response does this covenant invite?" })),
  },
];
