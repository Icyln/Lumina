export type BibleVerse = {
  book_name?: string;
  chapter?: number;
  verse: number;
  text: string;
};

export type BibleChapterResponse = {
  reference: string;
  translation_name: string;
  translation_id: string;
  verses: BibleVerse[];
  cached?: boolean;
  copyright?: string;
  fumsToken?: string;
};

export type BibleVersion = {
  id: string;
  name: string;
  abbreviation: string;
  audioBibleId?: string;
  fallback?: boolean;
};
