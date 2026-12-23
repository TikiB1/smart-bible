// Shared Bible data: books, chapter counts, translations, extra-canonical catalog.
// Imported by every page of the app and by the build scripts.

const B = (id, name, ch, t, aliases = []) => ({ id, name, ch, t, aliases });

export const BOOKS = [
  B('GEN', 'Genesis', 50, 'OT', ['gen', 'gn']), B('EXO', 'Exodus', 40, 'OT', ['exo', 'ex', 'exod']),
  B('LEV', 'Leviticus', 27, 'OT', ['lev', 'lv']), B('NUM', 'Numbers', 36, 'OT', ['num', 'nm']),
  B('DEU', 'Deuteronomy', 34, 'OT', ['deut', 'dt', 'deu']), B('JOS', 'Joshua', 24, 'OT', ['josh', 'jos']),
  B('JDG', 'Judges', 21, 'OT', ['judg', 'jdg']), B('RUT', 'Ruth', 4, 'OT', ['rut', 'ru']),
  B('1SA', '1 Samuel', 31, 'OT', ['1 sam', '1sam', '1 sm']), B('2SA', '2 Samuel', 24, 'OT', ['2 sam', '2sam', '2 sm']),
  B('1KI', '1 Kings', 22, 'OT', ['1 kgs', '1kgs', '1 kin']), B('2KI', '2 Kings', 25, 'OT', ['2 kgs', '2kgs', '2 kin']),
  B('1CH', '1 Chronicles', 29, 'OT', ['1 chr', '1chr', '1 chron']), B('2CH', '2 Chronicles', 36, 'OT', ['2 chr', '2chr', '2 chron']),
  B('EZR', 'Ezra', 10, 'OT', ['ezr']), B('NEH', 'Nehemiah', 13, 'OT', ['neh']),
  B('EST', 'Esther', 10, 'OT', ['esth', 'est']), B('JOB', 'Job', 42, 'OT', ['jb']),
  B('PSA', 'Psalms', 150, 'OT', ['psalm', 'ps', 'psa', 'pss', 'palm', 'palms', 'psalter']), B('PRO', 'Proverbs', 31, 'OT', ['prov', 'pr', 'prv', 'proverb']),
  B('ECC', 'Ecclesiastes', 12, 'OT', ['eccl', 'ecc', 'qoheleth']), B('SNG', 'Song of Solomon', 8, 'OT', ['song of songs', 'song', 'sos', 'canticles', 'songs']),
  B('ISA', 'Isaiah', 66, 'OT', ['isa', 'is']), B('JER', 'Jeremiah', 52, 'OT', ['jer']),
  B('LAM', 'Lamentations', 5, 'OT', ['lam']), B('EZK', 'Ezekiel', 48, 'OT', ['ezek', 'eze', 'ezk']),
  B('DAN', 'Daniel', 12, 'OT', ['dan', 'dn']), B('HOS', 'Hosea', 14, 'OT', ['hos']),
  B('JOL', 'Joel', 3, 'OT', ['jl']), B('AMO', 'Amos', 9, 'OT', ['am']),
  B('OBA', 'Obadiah', 1, 'OT', ['obad', 'ob']), B('JON', 'Jonah', 4, 'OT', ['jon', 'jnh']),
  B('MIC', 'Micah', 7, 'OT', ['mic']), B('NAM', 'Nahum', 3, 'OT', ['nah']),
  B('HAB', 'Habakkuk', 3, 'OT', ['hab']), B('ZEP', 'Zephaniah', 3, 'OT', ['zeph', 'zep']),
  B('HAG', 'Haggai', 2, 'OT', ['hag']), B('ZEC', 'Zechariah', 14, 'OT', ['zech', 'zec']),
  B('MAL', 'Malachi', 4, 'OT', ['mal']),
  B('MAT', 'Matthew', 28, 'NT', ['matt', 'mt', 'mat']), B('MRK', 'Mark', 16, 'NT', ['mk', 'mrk', 'mar']),
  B('LUK', 'Luke', 24, 'NT', ['lk', 'luk', 'look']), B('JHN', 'John', 21, 'NT', ['jn', 'jhn', 'joh']),
  B('ACT', 'Acts', 28, 'NT', ['acts of the apostles', 'act']), B('ROM', 'Romans', 16, 'NT', ['rom', 'rm']),
  B('1CO', '1 Corinthians', 16, 'NT', ['1 cor', '1cor']), B('2CO', '2 Corinthians', 13, 'NT', ['2 cor', '2cor']),
  B('GAL', 'Galatians', 6, 'NT', ['gal']), B('EPH', 'Ephesians', 6, 'NT', ['eph']),
  B('PHP', 'Philippians', 4, 'NT', ['phil', 'php', 'philippian']), B('COL', 'Colossians', 4, 'NT', ['col']),
  B('1TH', '1 Thessalonians', 5, 'NT', ['1 thess', '1thess', '1 th']), B('2TH', '2 Thessalonians', 3, 'NT', ['2 thess', '2thess', '2 th']),
  B('1TI', '1 Timothy', 6, 'NT', ['1 tim', '1tim']), B('2TI', '2 Timothy', 4, 'NT', ['2 tim', '2tim']),
  B('TIT', 'Titus', 3, 'NT', ['tit']), B('PHM', 'Philemon', 1, 'NT', ['philem', 'phm', 'phlm']),
  B('HEB', 'Hebrews', 13, 'NT', ['heb']), B('JAS', 'James', 5, 'NT', ['jas', 'jm']),
  B('1PE', '1 Peter', 5, 'NT', ['1 pet', '1pet', '1 pt']), B('2PE', '2 Peter', 3, 'NT', ['2 pet', '2pet', '2 pt']),
  B('1JN', '1 John', 5, 'NT', ['1 jn', '1jn', '1 jhn']), B('2JN', '2 John', 1, 'NT', ['2 jn', '2jn']),
  B('3JN', '3 John', 1, 'NT', ['3 jn', '3jn']), B('JUD', 'Jude', 1, 'NT', ['jud', 'jde']),
  B('REV', 'Revelation', 22, 'NT', ['rev', 'revelations', 'apocalypse', 're']),
];

// Books that Catholic Bibles place among the others. They are read in the Douay-Rheims (DRA).
export const DEUTERO = [
  B('TOB', 'Tobit', 14, 'AP', ['tob', 'tobias']), B('JDT', 'Judith', 16, 'AP', ['jdt', 'jth']),
  B('WIS', 'Wisdom of Solomon', 19, 'AP', ['wisdom', 'wis']), B('SIR', 'Sirach', 51, 'AP', ['ecclesiasticus', 'sir', 'ben sira']),
  B('BAR', 'Baruch', 6, 'AP', ['bar']), B('1MA', '1 Maccabees', 16, 'AP', ['1 macc', '1macc', '1 mac']),
  B('2MA', '2 Maccabees', 15, 'AP', ['2 macc', '2macc', '2 mac']),
];

export const ALL_BOOKS = [...BOOKS, ...DEUTERO];
export const BOOK_BY_ID = Object.fromEntries(ALL_BOOKS.map(b => [b.id, b]));

export const TRANSLATIONS = [
  { id: 'kjv', name: 'King James Version', short: 'KJV', year: '1611 / 1769', note: 'Classic Authorized Version (1769 text), with the words of Jesus in red.', license: 'Public Domain', source: 'eBible.org' },
  { id: 'web', name: 'World English Bible', short: 'WEB', year: '2000–2020', note: 'Modern update of the ASV, with the words of Jesus in red.', license: 'Public Domain', source: 'eBible.org' },
  { id: 'bsb', name: 'Berean Standard Bible', short: 'BSB', year: '2016 / 2023', note: 'Modern, readable and accurate, with headings and the words of Jesus in red.', license: 'Public Domain', source: 'berean.bible' },
  { id: 'asv', name: 'American Standard Version', short: 'ASV', year: '1901', note: 'Literal American revision of the KJV.', license: 'Public Domain', source: 'eBible.org' },
  { id: 'ylt', name: 'Young’s Literal Translation', short: 'YLT', year: '1862 / 1898', note: 'Very literal: keeps the Hebrew and Greek tenses.', license: 'Public Domain', source: 'eBible.org' },
  { id: 'darby', name: 'Darby Translation', short: 'DARBY', year: '1890', note: 'Literal translation by J.N. Darby.', license: 'Public Domain', source: 'eBible.org' },
  { id: 'gnv', name: 'Geneva Bible', short: 'GNV', year: '1599', note: 'The Bible of the Pilgrims, in its old spelling.', license: 'Public Domain', source: 'eBible.org' },
  { id: 'dra', name: 'Douay-Rheims (American)', short: 'DRA', year: '1899', note: 'Catholic Bible; includes the Deuterocanon.', license: 'Public Domain', source: 'eBible.org' },
  { id: 'bbe', name: 'Bible in Basic English', short: 'BBE', year: '1949 / 1964', note: 'Simple 850-word English; good for kids.', license: 'Public Domain', source: 'eBible.org' },
  // These three are read from bible-api.com, so they need internet the first time.
  { id: 'oeb-us', name: 'Open English Bible (US)', short: 'OEB', year: '2010–', note: 'Modern open translation (some books in progress). Needs internet.', license: 'Public Domain', source: 'bible-api.com', online: true },
  { id: 'oeb-cw', name: 'Open English Bible (Commonwealth)', short: 'OEB-CW', year: '2010–', note: 'Commonwealth spelling edition. Needs internet.', license: 'Public Domain', source: 'bible-api.com', online: true },
  { id: 'webbe', name: 'World English Bible (British)', short: 'WEBBE', year: '2000–2020', note: 'British spelling edition of the WEB. Needs internet.', license: 'Public Domain', source: 'bible-api.com', online: true },
];
// Copyrighted translations: not bundled. The app links out to the publisher's partner site instead.
export const LICENSED = [
  { id: 'NKJV', name: 'New King James Version', owner: 'Thomas Nelson' },
  { id: 'NIV', name: 'New International Version', owner: 'Biblica / Zondervan' },
  { id: 'ESV', name: 'English Standard Version', owner: 'Crossway' },
  { id: 'NLT', name: 'New Living Translation', owner: 'Tyndale House' },
  { id: 'NASB', name: 'New American Standard Bible', owner: 'The Lockman Foundation' },
  { id: 'AMP', name: 'Amplified Bible', owner: 'The Lockman Foundation' },
];

// Writings outside the 66 books. Every text is bundled with the app; `src` says where:
//  kjva:    public/data/apocrypha/<file>.json (King James Apocrypha, 1611)
//  bible:   chapters of a bundled translation, public/data/<tr>/<book>.json, from chapter `ch`, verses `v`
//  ancient: public/data/ancient/<id>.json
//  enoch, psalm151: their own small files
export const CANON = [
  // ---- Apocrypha / Deuterocanon ----
  { id: 'tobit', title: 'Tobit', cat: 'apocrypha', date: 'c. 225–175 BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'A devout Israelite in exile, his son Tobias, and the angel Raphael: a story of faithfulness, prayer, almsgiving and healing.',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'TOB' }, chapters: 14 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'TOB' }, chapters: 14 }, { id: 'dra', label: 'Douay-Rheims 1899', src: { type: 'bible', tr: 'dra', book: 'TOB' }, chapters: 14 }] },
  { id: 'judith', title: 'Judith', cat: 'apocrypha', date: 'c. 150–100 BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'A widow of Bethulia delivers Israel from the Assyrian general Holofernes through courage and prayer.',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'JDT' }, chapters: 16 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'JDT' }, chapters: 16 }, { id: 'dra', label: 'Douay-Rheims 1899', src: { type: 'bible', tr: 'dra', book: 'JDT' }, chapters: 16 }] },
  { id: 'esther-add', title: 'Additions to Esther', cat: 'apocrypha', date: 'c. 114 BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'Six Greek additions to Esther, including the prayers of Mordecai and Esther. In the Douay-Rheims they are Esther 10:4–16:24.',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611 (Esther 10:4–16:24)', src: { type: 'kjva', file: 'ESG' }, chapters: 7 }, { id: 'dra', label: 'Douay-Rheims 1899 (Esther 10–16)', src: { type: 'bible', tr: 'dra', book: 'EST', ch: 10, v: [4, 999] }, chapters: 7 }, { id: 'web', label: 'World English Bible (the whole Greek Esther)', src: { type: 'bible', tr: 'web', book: 'ESG' }, chapters: 10 }] },
  { id: 'wisdom', title: 'Wisdom of Solomon', cat: 'apocrypha', date: 'c. 50 BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'A meditation on wisdom, righteousness and immortality, written in Solomon’s voice.',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'WIS' }, chapters: 19 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'WIS' }, chapters: 19 }, { id: 'dra', label: 'Douay-Rheims 1899', src: { type: 'bible', tr: 'dra', book: 'WIS' }, chapters: 19 }] },
  { id: 'sirach', title: 'Sirach (Ecclesiasticus)', cat: 'apocrypha', date: 'c. 180 BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'Proverbs and teaching of Jesus ben Sira of Jerusalem on wisdom, family, work and worship.',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'SIR' }, chapters: 51 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'SIR' }, chapters: 51 }, { id: 'dra', label: 'Douay-Rheims 1899', src: { type: 'bible', tr: 'dra', book: 'SIR' }, chapters: 51 }] },
  { id: 'baruch', title: 'Baruch & Letter of Jeremiah', cat: 'apocrypha', date: 'c. 200–100 BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'Prayers of confession and hope attributed to Jeremiah’s scribe. Chapter 6 is the Letter of Jeremiah against idols.',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'BAR' }, chapters: 6 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'BAR' }, chapters: 6 }, { id: 'dra', label: 'Douay-Rheims 1899', src: { type: 'bible', tr: 'dra', book: 'BAR' }, chapters: 6 }] },
  { id: 'azariah', title: 'Prayer of Azariah & Song of the Three', cat: 'apocrypha', date: 'c. 2nd century BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'The prayer and hymn of the three young men in the fiery furnace (Daniel 3:24–90 in the Douay-Rheims).',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'S3Y' }, chapters: 1 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'DAG', ch: 3, v: [24, 90] }, chapters: 1 }, { id: 'dra', label: 'Douay-Rheims 1899 (Daniel 3)', src: { type: 'bible', tr: 'dra', book: 'DAN', ch: 3, v: [24, 90] }, chapters: 1 }] },
  { id: 'susanna', title: 'Susanna', cat: 'apocrypha', date: 'c. 2nd century BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'Young Daniel defends a faithful woman falsely accused by two elders (Daniel 13 in the Douay-Rheims).',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'SUS' }, chapters: 1 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'DAG', ch: 13 }, chapters: 1 }, { id: 'dra', label: 'Douay-Rheims 1899 (Daniel 13)', src: { type: 'bible', tr: 'dra', book: 'DAN', ch: 13 }, chapters: 1 }] },
  { id: 'bel', title: 'Bel and the Dragon', cat: 'apocrypha', date: 'c. 2nd century BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'Daniel exposes the priests of the idol Bel and survives the lions’ den again (Daniel 14 in the Douay-Rheims).',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'BEL' }, chapters: 1 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'DAG', ch: 14 }, chapters: 1 }, { id: 'dra', label: 'Douay-Rheims 1899 (Daniel 14)', src: { type: 'bible', tr: 'dra', book: 'DAN', ch: 14 }, chapters: 1 }] },
  { id: '1macc', title: '1 Maccabees', cat: 'apocrypha', date: 'c. 100 BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'History of the Jewish revolt against Antiochus IV and the Hasmonean leaders (the origin of Hanukkah).',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: '1MA' }, chapters: 16 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: '1MA' }, chapters: 16 }, { id: 'dra', label: 'Douay-Rheims 1899', src: { type: 'bible', tr: 'dra', book: '1MA' }, chapters: 16 }] },
  { id: '2macc', title: '2 Maccabees', cat: 'apocrypha', date: 'c. 124 BC', canon: 'Catholic, Orthodox; KJV 1611 Apocrypha', about: 'A theological retelling of the revolt with martyr stories and prayer for the dead (12:46).',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: '2MA' }, chapters: 15 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: '2MA' }, chapters: 15 }, { id: 'dra', label: 'Douay-Rheims 1899', src: { type: 'bible', tr: 'dra', book: '2MA' }, chapters: 15 }] },
  { id: '1esdras', title: '1 Esdras', cat: 'apocrypha', date: 'c. 150 BC', canon: 'Eastern Orthodox; KJV 1611 Apocrypha', about: 'A parallel account of Josiah’s Passover through Ezra’s reforms, with the contest of the three guards.',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: '1ES' }, chapters: 9 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: '1ES' }, chapters: 9 }] },
  { id: '2esdras', title: '2 Esdras', cat: 'apocrypha', date: 'c. AD 100', canon: 'KJV 1611 Apocrypha; Slavonic', about: 'Apocalyptic visions given to Ezra about suffering, judgment and the end of the age.',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: '2ES' }, chapters: 16 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: '2ES' }, chapters: 16 }] },
  { id: 'manasseh', title: 'Prayer of Manasseh', cat: 'apocrypha', date: 'c. 2nd–1st century BC', canon: 'Eastern Orthodox; KJV 1611 Apocrypha', about: 'A short, moving prayer of repentance by King Manasseh (see 2 Chronicles 33:12–13).',
    tr: [{ id: 'kjva', label: 'KJV Apocrypha 1611', src: { type: 'kjva', file: 'MAN' }, chapters: 1 }, { id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'MAN' }, chapters: 1 }] },
  { id: 'psalm151', title: 'Psalm 151', cat: 'apocrypha', date: 'c. 3rd century BC (Greek)', canon: 'Eastern Orthodox; found in the Dead Sea Scrolls (11QPs-a)', about: 'David’s short psalm about his anointing and his victory over Goliath.',
    tr: [{ id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: 'PS2' }, chapters: 1 }, { id: 'brenton', label: 'Brenton Septuagint 1851', src: { type: 'psalm151' }, chapters: 1 }] },
  { id: '3macc', title: '3 Maccabees', cat: 'apocrypha', date: 'c. 100 BC – AD 50', canon: 'Eastern Orthodox', about: 'Not about the Maccabees: the Jews of Egypt are threatened by King Ptolemy and his elephants, and God delivers them.',
    tr: [{ id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: '3MA' }, chapters: 7 }] },
  { id: '4macc', title: '4 Maccabees', cat: 'apocrypha', date: 'c. AD 20–130', canon: 'Appendix of Greek Orthodox Bibles', about: 'A philosophical sermon on devout reason ruling the passions, honoring the Maccabean martyrs.',
    tr: [{ id: 'web', label: 'World English Bible', src: { type: 'bible', tr: 'web', book: '4MA' }, chapters: 18 }] },
  // ---- Enoch & Old Testament pseudepigrapha ----
  { id: 'enoch', title: '1 Enoch (The Book of Enoch)', cat: 'enoch', date: 'c. 300–100 BC', canon: 'Canon of the Ethiopian Orthodox Tewahedo Church; quoted in Jude 14–15', about: 'Visions of Enoch: the Watchers (Genesis 6), heavenly journeys, the Son of Man, astronomy and the coming judgment.',
    tr: [{ id: 'charles', label: 'R. H. Charles 1917', src: { type: 'enoch' }, chapters: 108 }] },
  { id: '2enoch', title: '2 Enoch (Secrets of Enoch)', cat: 'enoch', date: 'c. 1st century AD', canon: 'Not canonical; preserved in Old Slavonic', about: 'Enoch’s journey through the ten heavens and his instructions to his sons before being taken by God.',
    tr: [{ id: 'fboe', label: 'Forgotten Books of Eden (1926)', src: { type: 'ancient' }, chapters: 68 }] },
  { id: 'jubilees', title: 'Jubilees', cat: 'enoch', date: 'c. 160–150 BC', canon: 'Canon of the Ethiopian Orthodox Tewahedo Church', about: 'Genesis and early Exodus retold to Moses on Sinai, organized into 49-year “jubilees”.',
    tr: [{ id: 'charles', label: 'R. H. Charles 1913', src: { type: 'ancient' }, chapters: 50 }] },
  { id: 'jasher', title: 'Book of Jasher', cat: 'enoch', date: 'Hebrew text first printed 1625 (Venice)', canon: 'Not canonical. Not the lost book named in Joshua 10:13', about: 'A retelling of Genesis through Judges with added traditions. English translation published in 1840.',
    tr: [{ id: 'parry', label: 'J. H. Parry 1840', src: { type: 'ancient' }, chapters: 91 }] },
  { id: 'adameve', title: 'The First Book of Adam and Eve', cat: 'enoch', date: 'c. 5th–6th century AD', canon: 'Not canonical (Ethiopic “Conflict of Adam and Eve”)', about: 'Adam and Eve’s life after leaving Eden, their struggles with Satan, and God’s promise of redemption. (A second book, about Seth’s family, is not included.)',
    tr: [{ id: 'malan', label: 'S. C. Malan, revised 1926', src: { type: 'ancient' }, chapters: 79 }] },
  { id: 'twelve', title: 'Testaments of the Twelve Patriarchs', cat: 'enoch', date: 'c. 2nd century BC – 2nd century AD', canon: 'Not canonical', about: 'Deathbed teachings of the twelve sons of Jacob on virtue, vice and the coming Messiah.',
    tr: [{ id: 'anf', label: 'Ante-Nicene Fathers (R. Sinker)', src: { type: 'ancient' }, chapters: 12 }] },
  { id: 'pss-sol', title: 'Psalms of Solomon', cat: 'enoch', date: 'c. 60–30 BC', canon: 'Listed in some Septuagint manuscripts', about: 'Eighteen psalms responding to Pompey’s capture of Jerusalem, longing for the Messiah son of David.',
    tr: [{ id: 'fboe', label: 'Forgotten Books of Eden (1926)', src: { type: 'ancient' }, chapters: 18 }] },
  { id: 'odes-sol', title: 'Odes of Solomon', cat: 'enoch', date: 'c. AD 100', canon: 'Not canonical; early Christian hymnbook', about: 'Early Christian hymns of joy, love and union with Christ. 39 of the 42 are here: the second is lost, and this translation leaves out 19 and 42.',
    tr: [{ id: 'harris', label: 'J. Rendel Harris 1909', src: { type: 'ancient' }, chapters: 39 }] },
  { id: 'aristeas', title: 'Letter of Aristeas', cat: 'enoch', date: 'c. 2nd century BC', canon: 'Not canonical', about: 'The legendary account of 72 scholars translating the Law into Greek: the origin of the name “Septuagint”.',
    tr: [{ id: 'charles', label: 'H. T. Andrews 1913', src: { type: 'ancient' }, chapters: 10 }] },
  { id: 'ahikar', title: 'Story of Ahikar', cat: 'enoch', date: 'c. 5th century BC (Aramaic)', canon: 'Not canonical; Ahikar appears in Tobit', about: 'A wise counselor betrayed by his nephew, with proverbs that echo Proverbs and Sirach.',
    tr: [{ id: 'fboe', label: 'Forgotten Books of Eden (1926)', src: { type: 'ancient' }, chapters: 7 }] },
  // ---- Lost books & early Christian writings ----
  { id: 'didache', title: 'The Didache', cat: 'lost', date: 'c. AD 50–120', canon: 'Not canonical; valued by early churches', about: '“The Teaching of the Twelve Apostles”: the Two Ways, baptism, the Lord’s Supper and church order.',
    tr: [{ id: 'lightfoot', label: 'J. B. Lightfoot 1891', src: { type: 'ancient' }, chapters: 16 }] },
  { id: 'barnabas', title: 'Epistle of Barnabas', cat: 'lost', date: 'c. AD 70–132', canon: 'Included in Codex Sinaiticus (4th c.)', about: 'An early letter reading the Old Testament in light of Christ, closing with the Two Ways.',
    tr: [{ id: 'lightfoot', label: 'J. B. Lightfoot 1891', src: { type: 'ancient' }, chapters: 21 }] },
  { id: 'hermas', title: 'Shepherd of Hermas', cat: 'lost', date: 'c. AD 100–150', canon: 'Included in Codex Sinaiticus (4th c.)', about: 'Visions, commandments and parables given to Hermas by an angel in the form of a shepherd, calling the church to repentance.',
    tr: [{ id: 'anf', label: 'Ante-Nicene Fathers (F. Crombie)', src: { type: 'ancient' }, chapters: 113 }] },
  { id: '1clement', title: '1 Clement', cat: 'lost', date: 'c. AD 95–97', canon: 'Included in Codex Alexandrinus (5th c.)', about: 'A letter from the church at Rome to Corinth urging humility, unity and peace.',
    tr: [{ id: 'lightfoot', label: 'J. B. Lightfoot 1890', src: { type: 'ancient' }, chapters: 65 }] },
  { id: 'nicodemus', title: 'Gospel of Nicodemus (Acts of Pilate)', cat: 'lost', date: 'c. 4th century AD', canon: 'Not canonical', about: 'The trial of Jesus before Pilate and Christ’s descent into Hades (the “Harrowing of Hell”).',
    tr: [{ id: 'james', label: 'M. R. James 1924', src: { type: 'ancient' }, chapters: 28 }] },
  { id: 'thomas', title: 'Gospel of Thomas', cat: 'lost', date: 'c. AD 100–200', canon: 'Not canonical; found at Nag Hammadi (1945)', about: '114 sayings attributed to Jesus, many paralleling Matthew, Mark and Luke, some with a Gnostic outlook.', tr: [], none: 'Modern translations are copyrighted, so the text is not in the app. The study guide tells you what is in it.' },
  { id: 'mary', title: 'Gospel of Mary', cat: 'lost', date: 'c. 2nd century AD', canon: 'Not canonical', about: 'A fragmentary dialogue in which Mary Magdalene shares teaching she received from Jesus.', tr: [], none: 'Modern translations are copyrighted, so the text is not in the app. The study guide tells you what is in it.' },
  { id: 'infancy', title: 'Infancy Gospel of Thomas', cat: 'lost', date: 'c. 2nd century AD', canon: 'Not canonical', about: 'Legends about Jesus’ childhood between ages five and twelve.', 
    tr: [{ id: 'anf', label: 'Ante-Nicene Fathers (A. Walker)', src: { type: 'ancient' }, chapters: 19 }] },
  { id: 'protev', title: 'Protevangelium of James', cat: 'lost', date: 'c. AD 150', canon: 'Not canonical; influential in Orthodox tradition', about: 'The birth and early life of Mary and the birth of Jesus.', 
    tr: [{ id: 'anf', label: 'Ante-Nicene Fathers (A. Walker)', src: { type: 'ancient' }, chapters: 24 }] },
  { id: 'gpeter', title: 'Gospel of Peter', cat: 'lost', date: 'c. AD 150', canon: 'Not canonical; part of it was found in Egypt in 1886', about: 'A piece of a gospel that retells the trial, death and resurrection of Jesus with added wonders. Serapion of Antioch warned churches about it around AD 200.',
    tr: [{ id: 'anf', label: 'Ante-Nicene Fathers (J. A. Robinson)', src: { type: 'ancient' }, chapters: 1 }] },
];

// Passages that are in the KJV but absent or bracketed in the oldest manuscripts.
export const DISPUTED = [
  { ref: 'MRK 16:9-20', title: 'The longer ending of Mark', note: 'Absent from the two oldest complete Greek manuscripts (Codex Sinaiticus and Codex Vaticanus, 4th century) but present in the great majority of later manuscripts. Irenaeus quoted 16:19 around AD 180.' },
  { ref: 'JHN 7:53-8:11', title: 'The woman caught in adultery', note: 'Absent from the earliest manuscripts (P66, P75, Sinaiticus, Vaticanus). It first appears in Codex Bezae (5th century), and some manuscripts place it after Luke 21:38.' },
  { ref: '1JN 5:7-8', title: 'The Johannine Comma', note: 'The words about the Father, the Word and the Holy Ghost bearing record in heaven appear in no Greek manuscript before the 14th century except as margin notes. They entered the printed Greek text with Erasmus’s third edition (1522).' },
  { ref: 'ACT 8:37', title: 'The eunuch’s confession', note: 'Missing from the early manuscripts. It appears in a few later ones and in the Textus Receptus used by the KJV translators.' },
  { ref: 'MAT 6:13', title: 'The doxology of the Lord’s Prayer', note: '“For thine is the kingdom...” is missing from Sinaiticus and Vaticanus. A shorter form appears in the Didache (chapter 8).' },
  { ref: 'LUK 22:43-44', title: 'The angel and sweat like drops of blood', note: 'Missing from P75, Vaticanus and Alexandrinus. Present in Codex Bezae and in Sinaiticus, where a later corrector marked it.' },
  { ref: 'JHN 5:3-4', title: 'The angel stirring the water', note: 'The end of verse 3 and all of verse 4 are absent from P66, P75, Sinaiticus and Vaticanus.' },
  { ref: 'MAT 17:21', title: 'Prayer and fasting', note: 'Omitted by the earliest manuscripts; likely added from Mark 9:29.' },
  { ref: 'MAT 18:11', title: 'The Son of Man came to save the lost', note: 'Omitted by the earliest manuscripts; likely added from Luke 19:10.' },
  { ref: 'MAT 23:14', title: 'Woe for devouring widows’ houses', note: 'Omitted by the earliest manuscripts; parallels Mark 12:40 and Luke 20:47.' },
  { ref: 'MRK 9:44', title: 'Where their worm dieth not (9:44, 46)', note: 'Verses 44 and 46 repeat verse 48 and are absent from early manuscripts.' },
  { ref: 'MRK 11:26', title: 'Forgiveness of trespasses', note: 'Absent from early manuscripts; parallels Matthew 6:15.' },
  { ref: 'LUK 17:36', title: 'Two men in the field', note: 'Absent from most Greek manuscripts; likely added from Matthew 24:40.' },
  { ref: 'ACT 15:34', title: 'Silas remained at Antioch', note: 'Absent from most early manuscripts.' },
  { ref: 'ROM 16:24', title: 'Grace benediction', note: 'Absent from the earliest manuscripts; similar to 16:20.' },
];

export const PSALM151_BRENTON = [
  'This Psalm is ascribed to David as his own composition (though it is outside the number), composed when he fought in single combat with Goliad.',
  'I was small among my brethren, and youngest in my father’s house: I tended my father’s sheep.',
  'My hands formed a musical instrument, and my fingers tuned a psaltery.',
  'And who shall tell my Lord? the Lord himself, he himself hears.',
  'He sent forth his angel, and took me from my father’s sheep, and he anointed me with the oil of his anointing.',
  'My brothers were handsome and tall; but the Lord did not take pleasure in them.',
  'I went forth to meet the Philistine; and he cursed me by his idols.',
  'But I drew his own sword, and beheaded him, and removed reproach from the children of Israel.',
];

export const CANON_CATS = [
  { id: 'apocrypha', name: 'Apocrypha & Deuterocanon', blurb: 'Books in Catholic and Orthodox Bibles and in the 1611 King James Apocrypha.' },
  { id: 'enoch', name: 'Enoch & Old Testament Pseudepigrapha', blurb: 'Enoch, Jubilees, Jasher and other writings from the time between the Testaments.' },
  { id: 'lost', name: 'Lost Books & Early Christian Writings', blurb: 'Writings read by early churches but not included in the New Testament.' },
  { id: 'disputed', name: 'Disputed Chapters & Verses', blurb: 'Passages in the KJV that the oldest manuscripts lack, with the evidence explained.' },
];

export function bookByName(s) {
  const k = String(s || '').toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
  return ALL_BOOKS.find(b => b.name.toLowerCase() === k || b.id.toLowerCase() === k || b.aliases.includes(k));
}
