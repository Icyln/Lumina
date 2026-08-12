export type FigureDefinition = {
  name: string;
  slug: string;
  description: string;
  relatedPassage: string;
  characterQuality: string;
  imagePath: string;
  accentColor: string;
  unlockType:
    | "TOTAL_READING_DAYS"
    | "CHAPTERS_COMPLETED"
    | "READING_DAYS_IN_WEEK"
    | "READING_SESSIONS"
    | "BOOKS_COMPLETED"
    | "BOOKS_EXPLORED"
    | "RETURN_AFTER_BREAK"
    | "PLAN_DAYS_COMPLETED"
    | "NOTES_CREATED"
    | "VERSES_REMEMBERED";
  unlockRequirement: number;
  unlockLabel: string;
  displayOrder: number;
};

export function figurePacingRequirements(displayOrder: number) {
  if (displayOrder === 1) return { readingDays: 5, chapters: 5 };
  if (displayOrder === 2) return { readingDays: 10, chapters: 10 };
  if (displayOrder === 3) return { readingDays: 21, chapters: 20 };
  return {
    readingDays: Math.min(180, 21 + (displayOrder - 3) * 5),
    chapters: Math.min(150, 20 + (displayOrder - 3) * 4),
  };
}

const figure = (
  displayOrder: number,
  name: string,
  characterQuality: string,
  relatedPassage: string,
  description: string,
  unlockType: FigureDefinition["unlockType"],
  unlockRequirement: number,
  unlockLabel: string,
  accentColor: string,
): FigureDefinition => {
  const pacing = figurePacingRequirements(displayOrder);
  const pacedLabel =
    displayOrder <= 3
      ? `${pacing.readingDays} reading days and ${pacing.chapters} completed chapters`
      : `${unlockLabel}; plus ${pacing.readingDays} reading days and ${pacing.chapters} completed chapters`;
  return {
    name,
    slug: name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, ""),
    description,
    relatedPassage,
    characterQuality,
    imagePath: `/figures/${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}.webp`,
    accentColor,
    unlockType,
    unlockRequirement,
    unlockLabel: pacedLabel,
    displayOrder,
  };
};

export const figureDefinitions: FigureDefinition[] = [
  figure(
    1,
    "Ruth",
    "Loyalty",
    "Ruth 1–4",
    "Ruth’s ordinary faithfulness became part of a much larger story of belonging, kindness, and redemption.",
    "TOTAL_READING_DAYS",
    5,
    "Read on 5 separate days",
    "#A85F44",
  ),
  figure(
    2,
    "David",
    "Courage and worship",
    "1 Samuel 16–17; selected Psalms",
    "David’s story holds together youthful courage, honest worship, costly leadership, and a lifelong return to God.",
    "TOTAL_READING_DAYS",
    10,
    "Complete 10 reading days",
    "#3D5065",
  ),
  figure(
    3,
    "Esther",
    "Courage and wisdom",
    "Esther 1–10",
    "Esther used patience, wisdom, and bravery to stand for her people when silence would have been safer.",
    "TOTAL_READING_DAYS",
    21,
    "Complete 21 reading days",
    "#7A4E68",
  ),
  figure(
    4,
    "Daniel",
    "Faithfulness",
    "Daniel 1–6",
    "Daniel remained faithful through pressure, exile, responsibility, and danger without surrendering humility.",
    "TOTAL_READING_DAYS",
    30,
    "Complete 30 reading days",
    "#355C49",
  ),
  figure(
    5,
    "Moses",
    "Leadership",
    "Exodus; Deuteronomy",
    "Moses learned to lead through dependence, perseverance, intercession, and obedience across a long wilderness journey.",
    "BOOKS_COMPLETED",
    5,
    "Finish 5 Bible books",
    "#8A5A3B",
  ),
  figure(
    6,
    "Paul",
    "Perseverance",
    "Acts 9–28; Epistles",
    "Paul’s mission crossed cultures and hardships, joining conviction with patient teaching and enduring hope.",
    "BOOKS_EXPLORED",
    10,
    "Read from 10 different books",
    "#315B64",
  ),
  figure(
    7,
    "Deborah",
    "Wisdom and leadership",
    "Judges 4–5",
    "Deborah listened carefully, judged wisely, and gave courageous leadership during a difficult season for Israel.",
    "READING_SESSIONS",
    50,
    "Complete 50 reading sessions",
    "#6B7344",
  ),
  figure(
    8,
    "Peter",
    "Growth and restoration",
    "Gospels; Acts 1–12",
    "Peter’s story makes room for boldness, failure, repentance, restoration, and steady growth into responsibility.",
    "RETURN_AFTER_BREAK",
    1,
    "Return after a missed reading period",
    "#496B78",
  ),
  figure(
    9,
    "Adam",
    "Stewardship",
    "Genesis 1–3",
    "Adam’s story introduces human dignity, responsibility, relationship, choice, and the consequences of turning from God.",
    "CHAPTERS_COMPLETED",
    10,
    "Complete 10 chapters",
    "#5F6B45",
  ),
  figure(
    10,
    "Eve",
    "Life and discernment",
    "Genesis 2–4",
    "Eve’s story stands at the beginning of human family, desire, consequence, sorrow, and hope.",
    "NOTES_CREATED",
    3,
    "Write 3 Scripture notes",
    "#7B6941",
  ),
  figure(
    11,
    "Noah",
    "Obedience",
    "Genesis 6–9",
    "Noah continued a long work of obedience before he could see its outcome, preserving life through the flood.",
    "PLAN_DAYS_COMPLETED",
    5,
    "Complete 5 plan days",
    "#4F6C73",
  ),
  figure(
    12,
    "Abraham",
    "Trust",
    "Genesis 12–22",
    "Abraham learned to walk by promise, leaving certainty behind and trusting God across decades of waiting.",
    "BOOKS_EXPLORED",
    4,
    "Explore 4 Bible books",
    "#7C5B3D",
  ),
  figure(
    13,
    "Sarah",
    "Faith and patience",
    "Genesis 12–23",
    "Sarah’s long journey includes displacement, waiting, doubt, laughter, and the arrival of an unexpected promise.",
    "READING_DAYS_IN_WEEK",
    5,
    "Read on 5 days in one week",
    "#6D6276",
  ),
  figure(
    14,
    "Rebekah",
    "Hospitality",
    "Genesis 24–27",
    "Rebekah’s readiness to serve a stranger became a turning point in a family story shaped by promise and complexity.",
    "NOTES_CREATED",
    5,
    "Write 5 Scripture notes",
    "#5D7A68",
  ),
  figure(
    15,
    "Jacob",
    "Transformation",
    "Genesis 25–35",
    "Jacob’s restless journey moved through ambition, exile, wrestling, reconciliation, and a changed identity.",
    "READING_SESSIONS",
    20,
    "Complete 20 reading sessions",
    "#536979",
  ),
  figure(
    16,
    "Joseph",
    "Integrity",
    "Genesis 37–50",
    "Joseph held to integrity through betrayal, obscurity, power, and the difficult work of forgiveness.",
    "PLAN_DAYS_COMPLETED",
    14,
    "Complete 14 plan days",
    "#3D6A7A",
  ),
  figure(
    17,
    "Joshua",
    "Resolute leadership",
    "Joshua 1–24",
    "Joshua led with courage rooted in God’s presence, careful remembrance, and shared commitment.",
    "CHAPTERS_COMPLETED",
    40,
    "Complete 40 chapters",
    "#7A5439",
  ),
  figure(
    18,
    "Samson",
    "Strength and consequence",
    "Judges 13–16",
    "Samson’s extraordinary strength was joined to impulsiveness, vulnerability, loss, and a final act of resolve.",
    "CHAPTERS_COMPLETED",
    55,
    "Complete 55 chapters",
    "#73533B",
  ),
  figure(
    19,
    "Samuel",
    "Listening",
    "1 Samuel 1–16",
    "Samuel learned to recognize God’s voice and served across a national transition with steadiness and truth.",
    "VERSES_REMEMBERED",
    3,
    "Remember 3 verses",
    "#6C584A",
  ),
  figure(
    20,
    "John the Baptist",
    "Preparation",
    "Matthew 3; John 1",
    "John called people to prepare their hearts, speaking plainly and pointing beyond himself.",
    "READING_SESSIONS",
    35,
    "Complete 35 reading sessions",
    "#64513D",
  ),
  figure(
    21,
    "Mary Magdalene",
    "Devotion",
    "Luke 8; John 20",
    "Mary Magdalene followed Jesus faithfully and became an early witness to the resurrection.",
    "TOTAL_READING_DAYS",
    21,
    "Complete 21 reading days",
    "#8A4F45",
  ),
  figure(
    22,
    "Elijah",
    "Zeal",
    "1 Kings 17–19; 2 Kings 2",
    "Elijah’s bold public ministry was also marked by dependence, exhaustion, quiet renewal, and faithful succession.",
    "CHAPTERS_COMPLETED",
    70,
    "Complete 70 chapters",
    "#5B5A3C",
  ),
  figure(
    23,
    "Judas Iscariot",
    "Warning and self-examination",
    "Matthew 26–27; John 12–13",
    "Judas’s story is a sober invitation to examine divided loyalty, hidden motives, and the cost of betrayal.",
    "NOTES_CREATED",
    12,
    "Write 12 Scripture notes",
    "#554D49",
  ),
  figure(
    24,
    "Martha",
    "Service and trust",
    "Luke 10; John 11–12",
    "Martha served actively, spoke honestly in grief, and confessed trust even before she understood the outcome.",
    "PLAN_DAYS_COMPLETED",
    21,
    "Complete 21 plan days",
    "#8B6847",
  ),
  figure(
    25,
    "Jonathan",
    "Loyal friendship",
    "1 Samuel 14; 18–20",
    "Jonathan joined courage with humility, choosing covenant friendship over personal advantage.",
    "VERSES_REMEMBERED",
    6,
    "Remember 6 verses",
    "#465F78",
  ),
  figure(
    26,
    "Lazarus",
    "Hope restored",
    "John 11–12",
    "Lazarus’s restored life became a sign of Jesus’ compassion and authority in the middle of real grief.",
    "TOTAL_READING_DAYS",
    45,
    "Complete 45 reading days",
    "#77705E",
  ),
  figure(
    27,
    "Benjamin",
    "Belonging",
    "Genesis 35; 42–45",
    "Benjamin’s presence sits at the center of a family’s fear, testing, reunion, and restored belonging.",
    "BOOKS_EXPLORED",
    15,
    "Explore 15 Bible books",
    "#546C78",
  ),
  figure(
    28,
    "Herod the Great",
    "Power examined",
    "Matthew 2",
    "Herod’s story exposes how fear and control can corrupt leadership when power becomes the highest good.",
    "NOTES_CREATED",
    20,
    "Write 20 Scripture notes",
    "#7B3E35",
  ),
  figure(
    29,
    "Mary",
    "Faithful surrender",
    "Luke 1–2; John 2; 19",
    "Mary received an unexpected calling with humility and carried its wonder, cost, and hope across many years.",
    "READING_DAYS_IN_WEEK",
    7,
    "Read every day in one week",
    "#3F6479",
  ),
  figure(
    30,
    "Job",
    "Endurance",
    "Job 1–42",
    "Job gives language to grief, protest, unanswered questions, faithful endurance, and encounter beyond easy explanations.",
    "CHAPTERS_COMPLETED",
    100,
    "Complete 100 chapters",
    "#62584F",
  ),
  figure(
    31,
    "Jonah",
    "Obedience and mercy",
    "Jonah 1–4",
    "Jonah’s reluctant journey through storm, rescue, mission, and resentment reveals the wideness of divine mercy.",
    "BOOKS_COMPLETED",
    10,
    "Finish 10 Bible books",
    "#356B72",
  ),
  figure(
    32,
    "Miriam",
    "Celebration and courage",
    "Exodus 2; 15; Numbers 12",
    "Miriam watched protectively, led the community in song, and remained part of Israel’s difficult wilderness story.",
    "READING_SESSIONS",
    75,
    "Complete 75 reading sessions",
    "#427987",
  ),
  figure(
    33,
    "Hannah",
    "Prayer and devotion",
    "1 Samuel 1–2",
    "Hannah prayed with quiet intensity, received with gratitude, and released what she loved into faithful service.",
    "VERSES_REMEMBERED",
    10,
    "Remember 10 verses",
    "#75627C",
  ),
  figure(
    34,
    "Solomon",
    "Wisdom and discernment",
    "1 Kings 3–11; Proverbs",
    "Solomon asked for wisdom to lead well, became known for discerning judgment, and built the first temple in Jerusalem.",
    "BOOKS_EXPLORED",
    8,
    "Explore 8 Bible books",
    "#8A6A36",
  ),
];

export const figureBySlug = Object.fromEntries(figureDefinitions.map((item) => [item.slug, item]));

const figureSurfaces = ["#F4E7DB", "#FFF1D5", "#F1E8F2", "#E7EDF5", "#EFE6DB", "#E4F0F2", "#E8F4EC", "#FCECE6"];

export const figureBackgroundBySlug = Object.fromEntries(
  figureDefinitions.map((item, index) => [item.slug, figureSurfaces[index % figureSurfaces.length]]),
) as Record<string, string>;

Object.assign(figureBackgroundBySlug, {
  david: "#F4E7DB",
  ruth: "#FFF1D5",
  esther: "#F1E8F2",
  daniel: "#E7EDF5",
  moses: "#EFE6DB",
  peter: "#E4F0F2",
  mary: "#E8EFF5",
  elijah: "#F4E6D7",
});

export const figureDetails: Record<string, { funFact: string; iconicSymbol: string }> = {
  ruth: {
    funFact: "Ruth was a Moabite whose family line became part of the ancestry of King David.",
    iconicSymbol: "Barley sheaves — loyalty expressed through humble work",
  },
  david: {
    funFact: "Before becoming king, David served Saul as a musician and faced Goliath with a shepherd’s sling.",
    iconicSymbol: "Harp and sling — worship joined with courage",
  },
  esther: {
    funFact:
      "Esther’s Hebrew name was Hadassah, and she approached the king without being summoned to protect her people.",
    iconicSymbol: "Crown and royal scepter — courageous influence",
  },
  daniel: {
    funFact: "Daniel served faithfully through changing rulers and empires while keeping a steady practice of prayer.",
    iconicSymbol: "Lion and open window — faithfulness under pressure",
  },
  moses: {
    funFact: "Moses was drawn from the Nile as a baby and later led Israel through the sea and the wilderness.",
    iconicSymbol: "Staff and stone tablets — deliverance and covenant",
  },
  paul: {
    funFact: "Several of Paul’s New Testament letters were written while he was under imprisonment.",
    iconicSymbol: "Scroll and road — teaching carried across nations",
  },
  deborah: {
    funFact: "Deborah was both a prophet and a judge, and people came to her for judgment beneath a palm tree.",
    iconicSymbol: "Palm tree — wisdom offered in public service",
  },
  peter: {
    funFact:
      "Jesus gave Simon the name Peter, linked with the word for rock, long before Peter’s leadership became steady.",
    iconicSymbol: "Fishing net and keys — calling, failure, and restored trust",
  },
  adam: {
    funFact: "Adam’s name is connected with the Hebrew word for ground, highlighting humanity’s bond with the earth.",
    iconicSymbol: "Soil and garden branch — stewardship of creation",
  },
  eve: {
    funFact: "Eve is called the mother of all living, placing life and family at the center of her name and story.",
    iconicSymbol: "Leaf and seed — life, choice, and consequence",
  },
  noah: {
    funFact:
      "After leaving the ark, Noah built an altar; the rainbow became the sign of God’s covenant with the earth.",
    iconicSymbol: "Ark and rainbow — rescue and covenant",
  },
  abraham: {
    funFact: "God changed Abram’s name to Abraham as the promise widened from one household to many nations.",
    iconicSymbol: "Stars and travel tent — promise beyond sight",
  },
  sarah: {
    funFact: "Sarah laughed at the promise of a son, and Isaac’s name preserves the theme of laughter.",
    iconicSymbol: "Tent and cradle — promise after long waiting",
  },
  rebekah: {
    funFact: "Rebekah’s generous offer to water a traveler’s camels became the sign that identified her.",
    iconicSymbol: "Water jar — decisive hospitality",
  },
  jacob: {
    funFact: "After wrestling through the night, Jacob received the new name Israel and walked away with a limp.",
    iconicSymbol: "Ladder and wrestling staff — encounter and transformation",
  },
  joseph: {
    funFact: "Joseph moved from prisoner to Egypt’s food administrator and used that position to preserve many lives.",
    iconicSymbol: "Colored robe and grain — suffering turned toward provision",
  },
  joshua: {
    funFact: "Joshua set up twelve stones after crossing the Jordan so future generations would ask what they meant.",
    iconicSymbol: "Memorial stones and ram’s horn — courage that remembers",
  },
  samson: {
    funFact: "Samson was set apart as a Nazirite, and his uncut hair visibly represented that calling.",
    iconicSymbol: "Long hair and broken columns — strength and consequence",
  },
  samuel: {
    funFact: "Samuel first learned to answer God’s call as a child serving in the sanctuary at Shiloh.",
    iconicSymbol: "Lamp and horn of oil — listening and anointing",
  },
  "john-the-baptist": {
    funFact:
      "John lived simply in the wilderness and consistently redirected attention away from himself toward Jesus.",
    iconicSymbol: "River and rough mantle — repentance and preparation",
  },
  "mary-magdalene": {
    funFact: "In John’s Gospel, Mary Magdalene is the first person to meet the risen Jesus near the tomb.",
    iconicSymbol: "Open tomb at sunrise — devoted witness",
  },
  elijah: {
    funFact: "Ravens brought Elijah food during drought, and later he encountered God in a quiet, gentle sound.",
    iconicSymbol: "Raven and mantle — provision, zeal, and renewal",
  },
  "judas-iscariot": {
    funFact: "Judas served as the disciples’ money keeper before betraying Jesus for thirty pieces of silver.",
    iconicSymbol: "Coin purse — divided loyalty and betrayal",
  },
  martha: {
    funFact: "Before Lazarus was raised, Martha voiced one of the clearest confessions of faith in John’s Gospel.",
    iconicSymbol: "Serving bowl and open doorway — active service and honest trust",
  },
  jonathan: {
    funFact: "Jonathan used an agreed arrow signal to warn David, protecting his friend at great personal cost.",
    iconicSymbol: "Bow and covenant cord — loyal friendship",
  },
  lazarus: {
    funFact: "Lazarus had been in the tomb four days when Jesus called him out by name.",
    iconicSymbol: "Unwrapped burial cloths — life restored",
  },
  benjamin: {
    funFact: "Benjamin was Jacob’s youngest son and the only one of his sons born in the land of Canaan.",
    iconicSymbol: "Young wolf emblem — a small tribe with a strong identity",
  },
  "herod-the-great": {
    funFact:
      "Herod was famous for enormous building projects, including a grand expansion of Jerusalem’s temple complex.",
    iconicSymbol: "Crown and fortress stone — power shaped by fear",
  },
  mary: {
    funFact: "Luke twice describes Mary as treasuring events and pondering them in her heart.",
    iconicSymbol: "Lily and manger cloth — surrender and quiet reflection",
  },
  job: {
    funFact: "Job’s friends first sat silently with him for seven days before anyone attempted an explanation.",
    iconicSymbol: "Broken pottery and whirlwind — grief, endurance, and encounter",
  },
  jonah: {
    funFact: "The biblical text says a great fish—not specifically a whale—swallowed Jonah.",
    iconicSymbol: "Great fish and city gate — reluctant mission and wide mercy",
  },
  miriam: {
    funFact:
      "Miriam first appears watching over Moses’ basket and later leads the women with tambourines after the sea crossing.",
    iconicSymbol: "Tambourine and river reeds — protection and celebration",
  },
  hannah: {
    funFact: "Hannah’s prayerful song in 1 Samuel echoes themes that later appear in Mary’s song in Luke.",
    iconicSymbol: "Prayer shawl and small lamp — devotion that releases",
  },
  solomon: {
    funFact:
      "When invited to ask for anything, Solomon requested an understanding heart rather than long life or wealth.",
    iconicSymbol: "Scroll and temple model — wisdom used to build",
  },
};
