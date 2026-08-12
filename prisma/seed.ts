import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { addDays, subDays } from "date-fns";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { figureDefinitions } from "../src/config/figures";
import { planTemplates } from "../src/config/plans";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required before seeding.");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const sampleChapters = {
  "Psalms:23": [
    { verse: 1, text: "Yahweh is my shepherd: I shall lack nothing." },
    { verse: 2, text: "He makes me lie down in green pastures. He leads me beside still waters." },
    { verse: 3, text: "He restores my soul. He guides me in the paths of righteousness for his name’s sake." },
    {
      verse: 4,
      text: "Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me.",
    },
    {
      verse: 5,
      text: "You prepare a table before me in the presence of my enemies. You anoint my head with oil. My cup runs over.",
    },
    {
      verse: 6,
      text: "Surely goodness and loving kindness shall follow me all the days of my life, and I will dwell in Yahweh’s house forever.",
    },
  ],
  "John:14": [
    { verse: 1, text: "Don’t let your heart be troubled. Believe in God. Believe also in me." },
    {
      verse: 6,
      text: "Jesus said to him, ‘I am the way, the truth, and the life. No one comes to the Father, except through me.’",
    },
    { verse: 15, text: "If you love me, keep my commandments." },
    { verse: 18, text: "I will not leave you orphans. I will come to you." },
    {
      verse: 26,
      text: "The Counselor, the Holy Spirit, whom the Father will send in my name, will teach you all things.",
    },
    { verse: 27, text: "Peace I leave with you. My peace I give to you; not as the world gives, I give to you." },
  ],
  "John:15": [
    { verse: 1, text: "I am the true vine, and my Father is the farmer." },
    {
      verse: 4,
      text: "Remain in me, and I in you. As the branch can’t bear fruit by itself unless it remains in the vine, so neither can you, unless you remain in me.",
    },
    { verse: 5, text: "I am the vine. You are the branches. He who remains in me and I in him bears much fruit." },
    { verse: 9, text: "Even as the Father has loved me, I also have loved you. Remain in my love." },
    { verse: 12, text: "This is my commandment, that you love one another, even as I have loved you." },
    { verse: 13, text: "Greater love has no one than this, that someone lay down his life for his friends." },
  ],
};

async function seedFigures() {
  for (const item of figureDefinitions) {
    await prisma.biblicalFigure.upsert({
      where: { slug: item.slug },
      create: item,
      update: item,
    });
  }
}

async function seedPlans() {
  for (const template of planTemplates) {
    const plan = await prisma.readingPlan.upsert({
      where: { slug: template.slug },
      create: {
        slug: template.slug,
        title: template.title,
        description: template.description,
        durationDays: template.durationDays,
        estimatedMinutes: template.estimatedMinutes,
        category: template.category,
        coverFigureSlug: template.coverFigureSlug,
      },
      update: {
        title: template.title,
        description: template.description,
        durationDays: template.durationDays,
        estimatedMinutes: template.estimatedMinutes,
        category: template.category,
        coverFigureSlug: template.coverFigureSlug,
      },
    });
    await prisma.readingPlanDay.deleteMany({ where: { planId: plan.id } });
    await prisma.readingPlanDay.createMany({
      data: template.readings.map((day) => ({ ...day, planId: plan.id })),
    });
  }
}

async function seedBibleSamples() {
  for (const [key, verses] of Object.entries(sampleChapters)) {
    const [book, chapterText] = key.split(":");
    const chapter = Number(chapterText);
    await prisma.bibleChapter.upsert({
      where: { translation_book_chapter: { translation: "WEB", book, chapter } },
      create: { translation: "WEB", book, chapter, verses, source: "Built-in World English Bible excerpt" },
      update: { verses, source: "Built-in World English Bible excerpt" },
    });
  }
}

async function seedDemoUser() {
  if (process.env.SEED_DEMO_ACCOUNT !== "true") {
    console.log("Skipping demo account seed (set SEED_DEMO_ACCOUNT=true to enable it).");
    return;
  }
  const email = (process.env.DEMO_ACCOUNT_EMAIL || "demo@lumina.app").trim().toLowerCase();
  // The portfolio demo signs in through /api/auth/demo. A random fallback keeps direct
  // password login unavailable unless you deliberately configure a local demo password.
  const configuredPassword = process.env.DEMO_ACCOUNT_PASSWORD;
  if (configuredPassword && configuredPassword.length < 12) {
    throw new Error("DEMO_ACCOUNT_PASSWORD must be at least 12 characters when provided.");
  }
  const existingDemo = await prisma.user.findUnique({ where: { email } });
  const configuredPasswordHash = configuredPassword ? await bcrypt.hash(configuredPassword, 12) : null;
  const passwordHashForCreate = configuredPasswordHash || (await bcrypt.hash(`${randomUUID()}-${randomUUID()}`, 12));

  const user = existingDemo
    ? await prisma.user.update({
        where: { id: existingDemo.id },
        data: {
          role: "USER",
          isActive: true,
          isDemo: true,
          // Never randomize an existing demo account's password during an ordinary seed.
          // Only change it when DEMO_ACCOUNT_PASSWORD was deliberately supplied.
          ...(configuredPasswordHash ? { passwordHash: configuredPasswordHash } : {}),
        },
      })
    : await prisma.user.create({
        data: {
          name: "Grace Reader",
          email,
          passwordHash: passwordHashForCreate,
          isDemo: true,
          bio: "Building a steady rhythm of reading, reflection, and remembrance.",
          favoriteVerse: "John 14:27",
          lastReadBook: "John",
          lastReadChapter: 15,
          lastReadVerse: 5,
          settings: { create: { weeklyReadingGoal: 5 } },
          streak: { create: { current: 4, longest: 9, totalReadingDays: 16, lastReadAt: new Date() } },
          goals: {
            create: [
              { type: "READING_DAYS", label: "Read five days this week", target: 5, current: 4 },
              { type: "MEMORY_REVIEWS", label: "Review three saved verses", target: 3, current: 1 },
            ],
          },
          notifications: {
            create: [
              {
                type: "WELCOME",
                title: "Welcome to Lumina",
                message: "Your personal Scripture workspace is ready.",
                href: "/today",
              },
              {
                type: "PLAN_UPDATE",
                title: "Today’s reading is ready",
                message: "Continue with John 15 and a short reflection.",
                href: "/plans",
              },
            ],
          },
        },
      });

  await prisma.userSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, weeklyReadingGoal: 5 },
    update: {},
  });

  const progressItems = [
    ["Psalms", 23],
    ["John", 10],
    ["John", 11],
    ["John", 12],
    ["John", 13],
    ["John", 14],
  ] as const;
  for (let index = 0; index < progressItems.length; index++) {
    const [book, chapter] = progressItems[index];
    const completedAt = subDays(new Date(), progressItems.length - index - 1);
    await prisma.readingProgress.upsert({
      where: { userId_book_chapter: { userId: user.id, book, chapter } },
      create: { userId: user.id, book, chapter, completedAt },
      update: {},
    });
    const session = await prisma.readingSession.findFirst({ where: { userId: user.id, book, chapter } });
    if (!session) {
      await prisma.readingSession.create({
        data: {
          userId: user.id,
          book,
          chapter,
          startedAt: completedAt,
          endedAt: completedAt,
          durationSeconds: 420 + index * 35,
          completed: true,
        },
      });
    }
  }

  await prisma.highlight.upsert({
    where: { userId_book_chapter_verse: { userId: user.id, book: "John", chapter: 14, verse: 27 } },
    create: {
      userId: user.id,
      book: "John",
      chapter: 14,
      verse: 27,
      text: sampleChapters["John:14"].find((v) => v.verse === 27)!.text,
      color: "GREEN",
    },
    update: {},
  });
  await prisma.bookmark.upsert({
    where: { userId_book_chapter_verse: { userId: user.id, book: "John", chapter: 15, verse: 5 } },
    create: {
      userId: user.id,
      book: "John",
      chapter: 15,
      verse: 5,
      text: sampleChapters["John:15"].find((v) => v.verse === 5)!.text,
    },
    update: {},
  });
  if (!(await prisma.verseNote.findFirst({ where: { userId: user.id, book: "John", chapter: 14, verse: 27 } }))) {
    await prisma.verseNote.create({
      data: {
        userId: user.id,
        title: "Peace that is received",
        content: "The peace in this verse is given, not achieved. I want to carry that distinction into today.",
        book: "John",
        chapter: 14,
        verse: 27,
        tags: ["peace", "trust"],
        favorite: true,
      },
    });
  }
  if (!(await prisma.journalEntry.findFirst({ where: { userId: user.id } }))) {
    await prisma.journalEntry.createMany({
      data: [
        {
          userId: user.id,
          type: "REFLECTION",
          title: "Remain",
          content:
            "Today I noticed how often John 15 uses the word remain. Faithfulness can look less like striving and more like staying connected.",
          scriptureReference: "John 15:1–5",
          favorite: true,
          createdAt: subDays(new Date(), 1),
        },
        {
          userId: user.id,
          type: "GRATITUDE",
          title: "Quiet gifts",
          content: "A calm morning, enough time to read, and a friend who checked in.",
          createdAt: subDays(new Date(), 3),
        },
      ],
    });
  }
  const memorySamples = [
    {
      reference: "John 14:27",
      text: sampleChapters["John:14"].find((v) => v.verse === 27)!.text,
      book: "John",
      chapter: 14,
      verse: 27,
    },
    { reference: "Psalm 23:1", text: sampleChapters["Psalms:23"][0].text, book: "Psalms", chapter: 23, verse: 1 },
  ];
  for (const verse of memorySamples) {
    await prisma.memoryVerse.upsert({
      where: {
        userId_book_chapter_verse: { userId: user.id, book: verse.book, chapter: verse.chapter, verse: verse.verse },
      },
      create: { userId: user.id, ...verse, nextReviewAt: new Date() },
      update: {},
    });
  }

  const plan = await prisma.readingPlan.findUniqueOrThrow({
    where: { slug: "gospel-of-john-21-days" },
    include: { days: true },
  });
  const userPlan = await prisma.userPlan.upsert({
    where: { userId_planId: { userId: user.id, planId: plan.id } },
    create: {
      userId: user.id,
      planId: plan.id,
      startDate: subDays(new Date(), 13),
      targetDate: addDays(new Date(), 7),
      currentDay: 15,
    },
    update: { status: "ACTIVE", currentDay: 15 },
  });
  for (const day of plan.days) {
    await prisma.userPlanDay.upsert({
      where: { userPlanId_planDayId: { userPlanId: userPlan.id, planDayId: day.id } },
      create: {
        userPlanId: userPlan.id,
        planDayId: day.id,
        completedAt: day.dayNumber <= 14 ? subDays(new Date(), 15 - day.dayNumber) : null,
      },
      update: {},
    });
  }

  const ruth = await prisma.biblicalFigure.findUniqueOrThrow({ where: { slug: "ruth" } });
  const david = await prisma.biblicalFigure.findUniqueOrThrow({ where: { slug: "david" } });
  await prisma.userUnlockedFigure.upsert({
    where: { userId_figureId: { userId: user.id, figureId: ruth.id } },
    create: { userId: user.id, figureId: ruth.id, isDisplayed: true },
    update: { isDisplayed: true },
  });
  await prisma.userUnlockedFigure.upsert({
    where: { userId_figureId: { userId: user.id, figureId: david.id } },
    create: { userId: user.id, figureId: david.id },
    update: {},
  });
}

async function seedAdminAndResources() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  if (password && !email) {
    throw new Error("INITIAL_ADMIN_EMAIL is required when INITIAL_ADMIN_PASSWORD is set.");
  }

  let admin = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (admin && admin.role !== "ADMIN") {
    throw new Error(
      "INITIAL_ADMIN_EMAIL already belongs to a non-admin account. Choose a fresh bootstrap email instead of promoting an existing user automatically.",
    );
  }

  if (!admin && email && password) {
    if (password.length < 12) throw new Error("INITIAL_ADMIN_PASSWORD must be at least 12 characters.");
    admin = await prisma.user.create({
      data: {
        name: "Lumina Admin",
        email,
        passwordHash: await bcrypt.hash(password, 12),
        role: "ADMIN",
        isActive: true,
        isDemo: false,
      },
    });
  }

  // Once an administrator exists, future seeds can refresh curated resources without
  // keeping the bootstrap password in .env. If no email is configured, reuse an
  // existing active admin rather than creating any hidden/default credential.
  if (!admin && !email) {
    admin = await prisma.user.findFirst({ where: { role: "ADMIN", isActive: true }, orderBy: { createdAt: "asc" } });
  }
  if (!admin) {
    console.log(
      "Skipping administrator/resource seed. Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD once to bootstrap an admin.",
    );
    return;
  }
  await prisma.christianResource.updateMany({
    where: {
      slug: {
        in: [
          "practice-presence-of-god",
          "bibleproject-podcast",
          "bibleproject-classroom",
          "christian-classics-ethereal-library",
          "how-to-read-bible",
        ],
      },
    },
    data: { status: "ARCHIVED", updatedById: admin.id },
  });
  const bibleProjectCredit =
    "BibleProject is the author and owner of this content. Lumina links to the unmodified official resource at bibleproject.com.";
  const gloryCredit =
    "Official PDF download supplied by Glory to God Ministries International. Lumina does not copy or store the book file.";
  const videoCollection = "https://bibleproject.com/videos/collections/how-to-read-the-bible/";
  const booksCollection = "https://glorytogod.org/books/";
  const resources = [
    {
      slug: "bp-what-is-the-bible",
      title: "What Is the Bible?",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description:
        "Begin with a clear animated introduction to the Bible’s origins, structure, and purpose as a unified collection.",
      topic: "Bible reading",
      difficulty: "BEGINNER",
      externalUrl: "https://bibleproject.com/videos/what-is-bible/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/intro-to-the-bible/what-is-the-bible/tr%3Aq-90%2Cw-600/what-is-the-bible_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 1,
      durationMinutes: 6,
      featured: true,
      sortOrder: 10,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-story-of-the-bible",
      title: "The Story of the Bible",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description:
        "Trace the Bible’s central story from creation and rebellion to God’s promise of restoration through Jesus.",
      topic: "Bible reading",
      difficulty: "BEGINNER",
      externalUrl: "https://bibleproject.com/videos/the-story-of-the-bible/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/intro-to-the-bible/the-story-of-the-bible/tr%3Aq-90%2Cw-600/story-of-the-bible_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 2,
      durationMinutes: 6,
      featured: true,
      sortOrder: 20,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-literary-styles",
      title: "Literary Styles in the Bible",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description: "Learn why narrative, poetry, and prose discourse ask readers to pay attention in different ways.",
      topic: "Bible reading",
      difficulty: "BEGINNER",
      externalUrl: "https://bibleproject.com/videos/literary-styles-bible/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/intro-to-the-bible/literary-styles/tr%3Aq-90%2Cw-600/literary-styles_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 3,
      durationMinutes: 6,
      featured: true,
      sortOrder: 30,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-jewish-meditation-literature",
      title: "The Bible as Jewish Meditation Literature",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description:
        "See how repeated, lifelong reading helps the Bible form reflection, wisdom, and a renewed imagination.",
      topic: "Bible reading",
      difficulty: "BEGINNER",
      externalUrl: "https://bibleproject.com/videos/bible-jewish-meditation-literature-h2r/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/intro-to-the-bible/ancient-jewish-meditation-literature/tr%3Aq-90%2Cw-600/jewish-literature_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 4,
      durationMinutes: 5,
      featured: false,
      sortOrder: 40,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-plot-biblical-narrative",
      title: "Plot in Biblical Narrative",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description: "Explore how conflict, turning points, and resolution shape the meaning of biblical narrative.",
      topic: "Narrative",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/videos/plot-biblical-narrative/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/how-to-read-biblical-narrative/plot/tr%3Aq-90%2Cw-600/plot_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 5,
      durationMinutes: 6,
      featured: false,
      sortOrder: 50,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-character-biblical-narrative",
      title: "Character in Biblical Narrative",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description:
        "Notice how biblical authors reveal character through choices, dialogue, contrast, and subtle repetition.",
      topic: "Narrative",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/videos/character-biblical-narrative/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/how-to-read-biblical-narrative/character/tr%3Aq-90%2Cw-600/character_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 6,
      durationMinutes: 6,
      featured: false,
      sortOrder: 60,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-setting-biblical-narrative",
      title: "Setting in Biblical Narrative",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description: "Discover how locations, time, and repeated settings contribute meaning to the Bible’s stories.",
      topic: "Narrative",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/videos/setting-biblical-narrative/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/how-to-read-biblical-narrative/setting/tr%3Aq-90%2Cw-600/setting_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 7,
      durationMinutes: 6,
      featured: false,
      sortOrder: 70,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-design-patterns",
      title: "Design Patterns in Biblical Narrative",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description:
        "Learn to recognize repeated words, images, and story patterns that connect passages across Scripture.",
      topic: "Narrative",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/videos/design-patterns-biblical-narrative/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/how-to-read-biblical-narrative/design-patterns/tr%3Aq-90%2Cw-600/design-patterns_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 8,
      durationMinutes: 7,
      featured: false,
      sortOrder: 80,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-art-biblical-poetry",
      title: "The Art of Biblical Poetry",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description: "Enter the compact world of biblical poetry and learn how parallel lines invite meditation.",
      topic: "Poetry",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/videos/art-biblical-poetry/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/how-to-read-biblical-poetry/poetry/tr%3Aq-90%2Cw-600/poetry_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 9,
      durationMinutes: 6,
      featured: false,
      sortOrder: 90,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-metaphor-biblical-poetry",
      title: "Metaphor in Biblical Poetry",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description:
        "Practice reading images and metaphors that communicate more than literal description alone can carry.",
      topic: "Poetry",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/videos/metaphor-biblical-poetry/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/how-to-read-biblical-poetry/poetic-metaphor/tr%3Aq-90%2Cw-600/poetic-metaphor_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 10,
      durationMinutes: 6,
      featured: false,
      sortOrder: 100,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-book-of-psalms",
      title: "The Book of Psalms",
      creator: "BibleProject Team",
      type: "VIDEO",
      source: "BIBLEPROJECT",
      description: "Conclude the path by seeing how the Psalms were arranged as a guide for prayer and wisdom.",
      topic: "Poetry",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/videos/book-of-psalms/",
      sourcePageUrl: videoCollection,
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/how-to-read-biblical-poetry/the-book-of-psalms/tr%3Aq-90%2Cw-600/book-of-psalms_16.9.jpg",
      seriesTitle: "How to Read the Bible",
      sequenceNumber: 11,
      durationMinutes: 6,
      featured: false,
      sortOrder: 110,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-podcast-how-read-bible",
      title: "How Do You Read the Bible?",
      creator: "BibleProject Team",
      type: "PODCAST",
      source: "BIBLEPROJECT",
      description: "Explore the assumptions and interpretive habits that shape how every reader approaches the Bible.",
      topic: "Bible reading",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/podcasts/how-do-you-read-bible/",
      sourcePageUrl: "https://bibleproject.com/podcasts/",
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/podcast_thumbs_updated2024/tr%3Aq-65%2Cw-600/podcast_paradigm_series.png",
      seriesTitle: "The Paradigm",
      sequenceNumber: 1,
      durationMinutes: 65,
      featured: true,
      sortOrder: 210,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-podcast-exodus-shaped-reality",
      title: "An Exodus-Shaped Reality",
      creator: "BibleProject Team",
      type: "PODCAST",
      source: "BIBLEPROJECT",
      description: "Follow the Exodus pattern as a repeated biblical image of rescue, covenant, and a new way of life.",
      topic: "Exodus",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/podcasts/exodus-shaped-reality/",
      sourcePageUrl: "https://bibleproject.com/podcasts/",
      thumbnailUrl: "https://ik.imagekit.io/bpweb1/web/media/tr%3Aq-65%2Cw-600/Exodus-Way-Podcast_1.1.jpg",
      seriesTitle: "The Exodus Way",
      sequenceNumber: 1,
      durationMinutes: 46,
      featured: true,
      sortOrder: 220,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-podcast-redemption",
      title: "What Does Redemption Mean in the Bible?",
      creator: "BibleProject Team",
      type: "PODCAST",
      source: "BIBLEPROJECT",
      description: "Examine the biblical vocabulary of redemption and how it develops across the story of Scripture.",
      topic: "Biblical theology",
      difficulty: "ADVANCED",
      externalUrl: "https://bibleproject.com/podcasts/what-does-redemption-mean-bible/",
      sourcePageUrl: "https://bibleproject.com/podcasts/",
      thumbnailUrl: "https://ik.imagekit.io/bpweb1/web/media/tr%3Aq-65%2Cw-600/Redemption-App.jpg",
      seriesTitle: "Redemption",
      sequenceNumber: 1,
      durationMinutes: 49,
      featured: false,
      sortOrder: 230,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-article-bible-unified",
      title: "What Makes the Bible a Unified Story?",
      creator: "BibleProject Team",
      type: "ARTICLE",
      source: "BIBLEPROJECT",
      description: "A concise introduction to the themes and design patterns that connect the Bible’s diverse books.",
      topic: "Bible overview",
      difficulty: "BEGINNER",
      externalUrl: "https://bibleproject.com/articles/what-makes-the-bible-unified/",
      sourcePageUrl: "https://bibleproject.com/articles/",
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/intro-to-the-bible/the-story-of-the-bible/tr%3Aq-90%2Cw-600/story-of-the-bible_16.9.jpg",
      readingMinutes: 6,
      featured: true,
      sortOrder: 310,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-article-who-wrote-bible",
      title: "Did God or People Write the Bible?",
      creator: "BibleProject Team",
      type: "ARTICLE",
      source: "BIBLEPROJECT",
      description: "Consider how divine inspiration and human authorship work together in the formation of Scripture.",
      topic: "Bible overview",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/articles/did-god-or-people-write-bible/",
      sourcePageUrl: "https://bibleproject.com/articles/",
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/intro-to-the-bible/what-is-the-bible/tr%3Aq-90%2Cw-600/what-is-the-bible_16.9.jpg",
      readingMinutes: 6,
      featured: false,
      sortOrder: 320,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "bp-article-story-leads-jesus",
      title: "How Does the Bible’s Story Lead to Jesus?",
      creator: "BibleProject Team",
      type: "ARTICLE",
      source: "BIBLEPROJECT",
      description: "See how the Hebrew Bible’s story, promises, and patterns create expectation for Jesus.",
      topic: "Jesus",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://bibleproject.com/articles/how-does-the-bibles-story-lead-to-jesus/",
      sourcePageUrl: "https://bibleproject.com/articles/",
      thumbnailUrl:
        "https://ik.imagekit.io/bpweb1/web/media/video-images/how-to-read-the-bible/intro-to-the-bible/literary-styles/tr%3Aq-90%2Cw-600/literary-styles_16.9.jpg",
      readingMinutes: 8,
      featured: false,
      sortOrder: 330,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: bibleProjectCredit,
    },
    {
      slug: "gtg-mary-handmaiden",
      title: "Mary — A Handmaiden of the Lord",
      creator: "Rev. Dr. Randy C. Brodhagen",
      type: "BOOK",
      source: "GLORY_TO_GOD",
      description: "An approachable study of Mary’s faithful response, humility, and willingness to serve the Lord.",
      topic: "Biblical figures",
      difficulty: "BEGINNER",
      externalUrl: "https://glorytogod.org/?gtg_download=10490",
      sourcePageUrl: booksCollection,
      thumbnailUrl:
        "https://glorytogod.org/cdn-cgi/image/format%3Dauto%2Cquality%3D85%2Cbrowser-cache-ttl%3D0/https%3A//data.glorytogod.org/image/Mary-cover-ready.jpg",
      pageCount: 51,
      featured: true,
      sortOrder: 410,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: gloryCredit,
    },
    {
      slug: "gtg-loves-response",
      title: "Love’s Response",
      creator: "Rev. Dr. Randy C. Brodhagen",
      type: "BOOK",
      source: "GLORY_TO_GOD",
      description:
        "A gentle Christian-living book about answering God’s love through trust, obedience, and daily practice.",
      topic: "Christian living",
      difficulty: "BEGINNER",
      externalUrl: "https://glorytogod.org/?gtg_download=10434",
      sourcePageUrl: booksCollection,
      thumbnailUrl:
        "https://glorytogod.org/cdn-cgi/image/format%3Dauto%2Cquality%3D85%2Cbrowser-cache-ttl%3D0/https%3A//data.glorytogod.org/image/LovesResponse-cover.jpg",
      featured: false,
      sortOrder: 420,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: gloryCredit,
    },
    {
      slug: "gtg-safe-place",
      title: "The Safe Place",
      creator: "Rev. Dr. Randy C. Brodhagen",
      type: "BOOK",
      source: "GLORY_TO_GOD",
      description: "A brief, reassuring exploration of finding spiritual refuge and steadiness in God’s presence.",
      topic: "Trust",
      difficulty: "BEGINNER",
      externalUrl: "https://glorytogod.org/?gtg_download=10442",
      sourcePageUrl: booksCollection,
      thumbnailUrl:
        "https://glorytogod.org/cdn-cgi/image/format%3Dauto%2Cquality%3D85%2Cbrowser-cache-ttl%3D0/https%3A//data.glorytogod.org/image/TheSafePlace-3-cover-1280.jpg",
      pageCount: 43,
      featured: false,
      sortOrder: 430,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: gloryCredit,
    },
    {
      slug: "gtg-servant-of-christ",
      title: "A Servant of Christ",
      creator: "Rev. Dr. Randy C. Brodhagen",
      type: "BOOK",
      source: "GLORY_TO_GOD",
      description:
        "A more demanding reflection on Christian service, character, responsibility, and faithful discipleship.",
      topic: "Discipleship",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://glorytogod.org/?gtg_download=10483",
      sourcePageUrl: booksCollection,
      thumbnailUrl:
        "https://glorytogod.org/cdn-cgi/image/format%3Dauto%2Cquality%3D85%2Cbrowser-cache-ttl%3D0/https%3A//data.glorytogod.org/image/A-Servant-Of-Christ-1_800.jpg",
      featured: false,
      sortOrder: 440,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: gloryCredit,
    },
    {
      slug: "gtg-real-lord-of-job",
      title: "The REAL Lord of Job",
      creator: "Rev. Dr. Randy C. Brodhagen",
      type: "BOOK",
      source: "GLORY_TO_GOD",
      description:
        "A substantial treatment of Job, suffering, God’s character, and the questions raised by the biblical book.",
      topic: "Job",
      difficulty: "ADVANCED",
      externalUrl: "https://glorytogod.org/?gtg_download=10485",
      sourcePageUrl: booksCollection,
      thumbnailUrl:
        "https://glorytogod.org/cdn-cgi/image/format%3Dauto%2Cquality%3D85%2Cbrowser-cache-ttl%3D0/https%3A//data.glorytogod.org/image/THE-LORD-OF-JOB-cover.jpg",
      featured: false,
      sortOrder: 450,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: gloryCredit,
    },
    {
      slug: "gtg-victory",
      title: "Victory",
      creator: "Rev. Dr. Randy C. Brodhagen",
      type: "BOOK",
      source: "GLORY_TO_GOD",
      description: "A practical intermediate-level read about perseverance, faith, and living from Christ’s victory.",
      topic: "Christian living",
      difficulty: "INTERMEDIATE",
      externalUrl: "https://glorytogod.org/?gtg_download=10474",
      sourcePageUrl: booksCollection,
      thumbnailUrl:
        "https://glorytogod.org/cdn-cgi/image/format%3Dauto%2Cquality%3D85%2Cbrowser-cache-ttl%3D0/https%3A//data.glorytogod.org/image/Victory-cover.jpg",
      featured: false,
      sortOrder: 460,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: gloryCredit,
    },
    {
      slug: "gtg-disciple-of-jesus",
      title: "How to Be a Disciple of Jesus",
      creator: "Rev. Dr. Randy C. Brodhagen",
      type: "BOOK",
      source: "GLORY_TO_GOD",
      description:
        "An accessible introduction to following Jesus through everyday habits, choices, and faithful action.",
      topic: "Discipleship",
      difficulty: "BEGINNER",
      externalUrl: "https://glorytogod.org/?gtg_download=10334",
      sourcePageUrl: booksCollection,
      thumbnailUrl:
        "https://glorytogod.org/cdn-cgi/image/format%3Dauto%2Cquality%3D85%2Cbrowser-cache-ttl%3D0/https%3A//data.glorytogod.org/image/Disciple-of-Jesus-cover.jpg",
      featured: true,
      sortOrder: 470,
      copyrightStatus: "EXTERNAL_LINK_ONLY",
      copyrightNote: gloryCredit,
    },
  ] as const;
  for (const item of resources) {
    await prisma.christianResource.upsert({
      where: { slug: item.slug },
      create: { ...item, status: "PUBLISHED", publishedAt: new Date(), createdById: admin.id, updatedById: admin.id },
      update: { ...item, status: "PUBLISHED", updatedById: admin.id },
    });
  }
}

async function main() {
  await seedFigures();
  await seedPlans();
  await seedBibleSamples();
  await seedDemoUser();
  await seedAdminAndResources();
  console.log(
    "Lumina seed complete. Credentials are read from environment variables; no fixed passwords are embedded in the seed.",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
