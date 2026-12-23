// When things happened, and the great stories of the Bible in order. Dates are approximate. They follow the early date of
// the exodus (1446 BC, counted from 1 Kings 6:1), as many study Bibles do; some scholars date Abraham to Moses later.
import { parseCode } from './refparser.js';

const g = (y) => `about ${y}`;
// For each book: from this chapter (or chapter.verse as text) on, this date.
const WHEN = {
  GEN: [[1, 'In the beginning'], [4, 'The first families'], [6, 'Days of Noah'], [10, 'After the flood'], ['11:27', g('2100 BC')], [12, g('2091 BC')], [15, g('2080 BC')], [17, g('2067 BC')], [21, g('2066 BC')], ['21:22', g('2060 BC')], [22, g('2050 BC')], [23, g('2029 BC')], [24, g('2026 BC')], ['25:7', g('1991 BC')], ['25:19', g('2006 BC')], [26, g('1970 BC')], [27, g('1929 BC')], [29, g('1922 BC')], [31, g('1909 BC')], [34, g('1900 BC')], [37, g('1898 BC')], [39, g('1890 BC')], [41, g('1885 BC')], [42, g('1877 BC')], [45, g('1876 BC')], [47, g('1875 BC')], [48, g('1859 BC')], ['50:22', g('1805 BC')]],
  EXO: [[1, 'before 1526 BC'], [2, g('1526 BC')], ['2:11', g('1486 BC')], [3, g('1446 BC')], [35, g('1445 BC')]],
  LEV: [[1, g('1445 BC')]], NUM: [[1, g('1445 BC')], [15, 'between 1445 and 1406 BC'], [20, g('1406 BC')]], DEU: [[1, g('1406 BC')]],
  JOS: [[1, g('1406 BC')], [13, g('1400 BC')], [23, g('1375 BC')]],
  JDG: [[1, 'after 1375 BC'], [3, g('1350 BC')], [4, g('1216 BC')], [6, g('1169 BC')], [9, g('1126 BC')], [11, g('1100 BC')], [13, g('1090 BC')], [14, g('1075 BC')], [17, 'Days of the judges']],
  RUT: [[1, g('1100 BC')]],
  '1SA': [[1, g('1105 BC')], [3, g('1093 BC')], [4, g('1080 BC')], [8, g('1050 BC')], [13, g('1045 BC')], [16, g('1025 BC')], [21, g('1015 BC')], [31, g('1010 BC')]],
  '2SA': [[1, g('1010 BC')], [5, g('1003 BC')], [7, g('1000 BC')], [11, g('990 BC')], [13, g('987 BC')], [15, g('979 BC')], [24, g('975 BC')]],
  '1KI': [[1, g('970 BC')], [6, g('966 BC')], [8, g('959 BC')], [9, g('946 BC')], [11, g('935 BC')], [12, g('930 BC')], [15, g('910 BC')], ['16:29', g('874 BC')], [17, g('862 BC')], [18, g('860 BC')], [20, g('857 BC')], [22, g('853 BC')]],
  '2KI': [[1, g('852 BC')], [2, g('850 BC')], [5, g('848 BC')], [9, g('841 BC')], [12, g('835 BC')], [13, g('800 BC')], [15, g('750 BC')], [16, g('735 BC')], [17, g('722 BC')], [18, g('715 BC')], ['18:13', g('701 BC')], [21, g('697 BC')], [22, g('622 BC')], ['23:29', g('609 BC')], [24, g('597 BC')], [25, g('586 BC')], ['25:27', g('561 BC')]],
  '1CH': [[1, 'From Adam to the exile'], [10, g('1010 BC')], [11, g('1003 BC')], [13, g('1000 BC')], [21, g('975 BC')], [22, g('971 BC')]],
  '2CH': [[1, g('970 BC')], [3, g('966 BC')], [5, g('959 BC')], [9, g('945 BC')], [10, g('930 BC')], [14, g('900 BC')], [17, g('872 BC')], [21, g('848 BC')], [23, g('835 BC')], [25, g('790 BC')], [28, g('735 BC')], [29, g('715 BC')], [32, g('701 BC')], [33, g('697 BC')], [34, g('622 BC')], [36, g('609 BC')], ['36:11', g('586 BC')], ['36:22', g('538 BC')]],
  EZR: [[1, g('538 BC')], [3, g('536 BC')], [5, g('520 BC')], [6, g('516 BC')], [7, g('458 BC')]], NEH: [[1, g('445 BC')], [13, g('432 BC')]],
  EST: [[1, g('483 BC')], [2, g('479 BC')], [3, g('474 BC')], [4, g('473 BC')]], JOB: [[1, 'Days of the patriarchs']], PSA: [[1, 'Songs of Israel'], [126, 'after the exile'], [127, 'Songs of Israel'], [137, 'in the exile'], [138, 'Songs of Israel']], PRO: [[1, g('950 BC')]], ECC: [[1, g('935 BC')]], SNG: [[1, g('960 BC')]],
  ISA: [[1, g('740 BC')], [7, g('735 BC')], [36, g('701 BC')], [40, g('700 BC')]], JER: [[1, g('627 BC')], [26, g('609 BC')], [27, g('594 BC')], [32, g('587 BC')], [35, g('605 BC')], [37, g('588 BC')], [39, g('586 BC')]], LAM: [[1, g('586 BC')]],
  EZK: [[1, g('593 BC')], [24, g('588 BC')], [33, g('585 BC')], [40, g('573 BC')]],
  DAN: [[1, g('605 BC')], [2, g('603 BC')], [3, g('585 BC')], [4, g('570 BC')], [5, g('539 BC')], [6, g('538 BC')], [7, g('553 BC')], [8, g('551 BC')], [9, g('538 BC')], [10, g('536 BC')]],
  HOS: [[1, g('750 BC')]], JOL: [[1, 'date uncertain']], AMO: [[1, g('760 BC')]], OBA: [[1, 'after 586 BC']], JON: [[1, g('760 BC')]], MIC: [[1, g('735 BC')]], NAM: [[1, g('650 BC')]], HAB: [[1, g('607 BC')]], ZEP: [[1, g('630 BC')]], HAG: [[1, g('520 BC')]], ZEC: [[1, g('520 BC')]], MAL: [[1, g('430 BC')]],
  MAT: [[1, g('5 BC')], [3, g('AD 27')], [5, g('AD 28')], [14, g('AD 29')], [19, g('AD 30')]], MRK: [[1, g('AD 27')], [2, g('AD 28')], [6, g('AD 29')], [10, g('AD 30')]],
  LUK: [[1, g('6 BC')], [2, g('5 BC')], ['2:41', g('AD 8')], [3, g('AD 27')], [5, g('AD 28')], [9, g('AD 29')], [18, g('AD 30')]], JHN: [[1, g('AD 27')], [5, g('AD 28')], [6, g('AD 29')], [11, g('AD 30')]],
  ACT: [[1, g('AD 30')], [6, g('AD 32')], [9, g('AD 34')], [10, g('AD 38')], ['11:19', g('AD 43')], [12, g('AD 44')], [13, g('AD 47')], [15, g('AD 49')], [16, g('AD 50')], [18, g('AD 51')], ['18:23', g('AD 53')], [20, g('AD 57')], [25, g('AD 59')], [28, g('AD 60')]],
  ROM: [[1, g('AD 57')]], '1CO': [[1, g('AD 55')]], '2CO': [[1, g('AD 56')]], GAL: [[1, g('AD 49')]], EPH: [[1, g('AD 61')]], PHP: [[1, g('AD 61')]], COL: [[1, g('AD 61')]], PHM: [[1, g('AD 61')]], '1TH': [[1, g('AD 50')]], '2TH': [[1, g('AD 51')]],
  '1TI': [[1, g('AD 63')]], TIT: [[1, g('AD 64')]], '2TI': [[1, g('AD 65')]], HEB: [[1, 'before AD 70']], JAS: [[1, g('AD 48')]], '1PE': [[1, g('AD 63')]], '2PE': [[1, g('AD 65')]], '1JN': [[1, g('AD 90')]], '2JN': [[1, g('AD 90')]], '3JN': [[1, g('AD 90')]], JUD: [[1, g('AD 65')]], REV: [[1, g('AD 95')]],
};
export function whenAt(book, ch, v = 1) {
  let out = '';
  for (const [at, label] of WHEN[book] || []) { const [c, n = 1] = String(at).split(':').map(Number); if (c < ch || (c === ch && n <= (v || 1))) out = label; }
  return out;
}
// A number for sorting: BC years are negative; "In the beginning" and the like come first.
export function yearOf(label) { const m = label.match(/(AD )?(\d+)( BC)?/); return !m ? (/beginning/.test(label) ? -9999 : /first families/.test(label) ? -9998 : /Noah/.test(label) ? -9997 : /flood/.test(label) ? -9996 : -2200) : m[3] || !m[1] ? -m[2] : +m[2]; }
export const DATE_NOTE = 'Dates are approximate. Those before King David follow the traditional early date of the exodus; some scholars place them later.';

// The great stories and lives, in order. The first pattern that fits the topic is used.
const L = (id, title, match, list) => ({ id, title, match, list: list.split('\n').map((l) => { const [code, ...t] = l.trim().split(' | '); return { code, title: t.join(' | '), r: parseCode(code) }; }) });
export const TIMELINES = [
  L('holyweek', 'The Last Week of Jesus', /holy week|passion|last week|last days of jesus|good friday|easter|palm sunday|crucifi|(?:death|resurrection)(?: and \w+)? of (?:jesus|christ)/i, `JHN 12:1-8 | Mary anoints Jesus in Bethany
    MAT 21:1-11 | Jesus rides into Jerusalem
    MAT 21:12-17 | He cleanses the Temple
    MAT 26:14-16 | Judas agrees to betray Him
    LUK 22:7-20 | The Last Supper
    MAT 26:36-46 | Prayer in Gethsemane
    MAT 26:47-56 | Jesus is arrested
    LUK 22:54-62 | Peter denies Him three times
    JHN 18:28-40 | Before Pilate
    LUK 23:26-43 | The cross
    MAT 27:45-56 | Jesus dies, and the veil is torn
    JHN 19:38-42 | He is laid in the tomb
    MAT 28:1-10 | He is risen
    LUK 24:13-35 | The road to Emmaus`),
  L('christmas', 'The Birth of Jesus', /christmas|birth of (?:jesus|christ)|nativity|manger|wise men|bethlehem/i, `ISA 9:6-7 | Isaiah promises a child
    LUK 1:26-38 | Gabriel visits Mary
    LUK 1:39-56 | Mary visits Elisabeth and sings
    MAT 1:18-25 | An angel speaks to Joseph
    LUK 2:1-7 | Jesus is born in Bethlehem
    LUK 2:8-20 | The shepherds hear the news
    LUK 2:22-38 | Simeon and Anna see Him in the Temple
    MAT 2:1-12 | The wise men follow the star
    MAT 2:13-18 | The family escapes to Egypt
    MAT 2:19-23 | Home to Nazareth`),
  L('miracles', 'Miracles of Jesus', /miracle/i, `JHN 2:1-11 | Water into wine
    MRK 1:29-34 | Peter’s mother-in-law is healed
    MRK 2:1-12 | A paralyzed man walks
    LUK 7:11-17 | The widow’s son is raised
    MRK 4:35-41 | The storm obeys
    MRK 5:21-43 | A sick woman and Jairus’s daughter
    JHN 6:1-14 | Five thousand are fed
    MAT 14:22-33 | Walking on the water
    JHN 9:1-12 | A man born blind sees
    LUK 17:11-19 | Ten lepers are cleansed
    JHN 11:38-44 | Lazarus comes out of the tomb`),
  L('parables', 'Parables of Jesus', /parable/i, `MAT 13:1-23 | The sower
    MAT 13:31-33 | The mustard seed and the leaven
    MAT 18:21-35 | The unforgiving servant
    LUK 10:25-37 | The good Samaritan
    LUK 12:13-21 | The rich fool
    LUK 15:1-7 | The lost sheep
    LUK 15:11-32 | The lost son
    LUK 18:9-14 | The Pharisee and the publican
    MAT 20:1-16 | The workers in the vineyard
    MAT 25:1-13 | The ten virgins
    MAT 25:14-30 | The talents`),
  L('twelve', 'The Twelve Disciples', /disciples|apostles\b|the twelve/i, `JHN 1:35-51 | The first ones follow Him
    MRK 1:16-20 | Fishers of men
    MAT 9:9-13 | Matthew leaves the tax table
    MRK 3:13-19 | Jesus chooses twelve
    MAT 10:1-15 | He sends them out two by two
    MAT 14:13-21 | They hand out the bread
    JHN 6:66-71 | “Lord, to whom shall we go?”
    MRK 9:33-37 | Who is the greatest?
    JHN 13:1-17 | He washes their feet
    MAT 26:47-56 | They all run away
    JHN 20:19-29 | “Peace be unto you”
    MAT 28:16-20 | “Go ye therefore”
    ACT 1:15-26 | Matthias takes the place of Judas
    ACT 2:1-13 | The Holy Spirit comes`),
  L('baptist', 'The Life of John the Baptist', /john the baptist/i, `LUK 1:5-25 | Gabriel promises Zacharias a son
    LUK 1:39-45 | The child leaps for joy
    LUK 1:57-66 | John is born and named
    LUK 1:67-80 | Zacharias sings, and John grows in the desert
    MAT 3:1-12 | He preaches by the Jordan
    MAT 3:13-17 | He baptizes Jesus
    JHN 1:29-34 | “Behold the Lamb of God”
    JHN 3:22-36 | “He must increase, but I must decrease”
    MAT 11:2-15 | His question from prison
    MRK 6:14-29 | Herod has him killed`),
  L('journeys', 'The Journeys of Paul', /journeys?|paul'?s? (?:travel|mission|trip)|missionary/i, `ACT 13:1-12 | Sent out from Antioch to Cyprus
    ACT 13:13-52 | Preaching in Pisidian Antioch
    ACT 14:8-20 | Healed a man and stoned in Lystra
    ACT 15:36-41 | The second journey begins with Silas
    ACT 16:6-15 | The call to Macedonia, and Lydia believes
    ACT 16:16-40 | Songs in the prison at Philippi
    ACT 17:16-34 | On Mars’ hill in Athens
    ACT 18:1-17 | A year and a half in Corinth
    ACT 19:1-20 | The third journey: Ephesus
    ACT 20:17-38 | Farewell to the elders
    ACT 21:27-36 | Arrested in Jerusalem
    ACT 27:13-44 | Storm and shipwreck
    ACT 28:11-31 | Rome at last`),
  L('paul', 'The Life of Paul', /\bpaul\b|saul of tarsus|apostle to the gentiles/i, `ACT 7:54-60 | He watches over the coats when Stephen is killed
    ACT 8:1-3 | He drags believers to prison
    ACT 9:1-9 | Jesus meets him on the Damascus road
    ACT 9:10-22 | Ananias calls him brother
    ACT 11:19-26 | He teaches in Antioch with Barnabas
    ACT 13:1-12 | The first journey
    ACT 15:1-21 | The council in Jerusalem
    ACT 16:16-40 | Songs in the prison at Philippi
    ACT 17:16-34 | In Athens
    ACT 19:1-20 | Two years in Ephesus
    ACT 21:27-36 | Arrested in the Temple
    ACT 27:13-44 | Shipwreck
    ACT 28:16-31 | Preaching in Rome
    2TI 4:6-8 | “I have finished my course”`),
  L('peter', 'The Life of Peter', /\bpeter\b/i, `JHN 1:40-42 | Andrew brings him to Jesus
    LUK 5:1-11 | The great catch of fish
    MAT 14:22-33 | He walks on the water
    MAT 16:13-20 | “Thou art the Christ”
    MAT 17:1-8 | He sees the glory of Jesus
    LUK 22:54-62 | He denies Jesus three times
    JHN 20:1-10 | He runs to the empty tomb
    JHN 21:15-19 | “Feed my sheep”
    ACT 2:14-41 | He preaches at Pentecost
    ACT 3:1-10 | A lame man walks
    ACT 10:23-48 | In the house of Cornelius
    ACT 12:5-17 | An angel leads him out of prison`),
  L('john', 'The Life of John the Apostle', /john the apostle|beloved disciple|apostle john|life of john/i, `MRK 1:16-20 | He leaves his nets
    LUK 9:51-56 | A son of thunder is corrected
    MAT 17:1-8 | He sees the glory of Jesus
    MRK 10:35-45 | James and John ask for the best seats
    JHN 13:21-30 | At the Last Supper
    JHN 19:25-27 | At the cross he receives Mary as his mother
    JHN 20:1-10 | He runs to the tomb and believes
    JHN 21:1-14 | “It is the Lord”
    ACT 4:1-22 | Bold before the council
    ACT 8:14-17 | Sent to Samaria
    REV 1:9-20 | On Patmos he sees the risen Christ`),
  L('mary', 'The Life of Mary, the Mother of Jesus', /mary,? (?:the )?mother|mother of jesus|virgin mary|life of mary/i, `LUK 1:26-38 | “Be it unto me according to thy word”
    LUK 1:39-56 | She sings in Elisabeth’s house
    LUK 2:1-20 | Jesus is born
    LUK 2:22-38 | Simeon’s blessing and warning
    MAT 2:13-23 | To Egypt and home again
    LUK 2:41-52 | She finds Him in the Temple
    JHN 2:1-11 | The wedding at Cana
    MRK 3:31-35 | She comes to see Him
    JHN 19:25-27 | At the cross
    ACT 1:12-14 | Praying with the first believers`),
  L('jesus', 'The Life of Jesus', /\bjesus\b|\bchrist\b|gospels?\b|messiah/i, `LUK 2:1-20 | Born in Bethlehem
    LUK 2:41-52 | In the Temple at twelve
    MAT 3:13-17 | Baptized by John
    MAT 4:1-11 | Tempted in the wilderness
    MRK 1:16-20 | He calls the first disciples
    MAT 5:1-16 | The Sermon on the Mount
    MRK 4:35-41 | He stills the storm
    JHN 6:1-14 | He feeds five thousand
    MAT 17:1-8 | His glory on the mountain
    JHN 11:38-44 | He raises Lazarus
    LUK 22:7-20 | The Last Supper
    LUK 23:33-49 | The cross
    JHN 20:1-18 | The empty tomb
    ACT 1:6-11 | He goes up into heaven`),
  L('church', 'The First Church', /early church|first church|acts of the apostles|book of acts|pentecost|the church\b|christians/i, `ACT 1:6-11 | Jesus goes up into heaven
    ACT 2:1-13 | The Holy Spirit comes
    ACT 2:14-41 | Three thousand believe
    ACT 2:42-47 | They share all they have
    ACT 3:1-10 | A lame man walks
    ACT 6:1-7 | Seven are chosen to serve
    ACT 7:54-60 | Stephen dies for his faith
    ACT 8:26-40 | An Ethiopian officer is baptized
    ACT 9:1-19 | Saul meets Jesus
    ACT 10:23-48 | The Gentiles receive the Spirit
    ACT 11:19-26 | First called Christians in Antioch
    ACT 15:1-21 | The council in Jerusalem
    ACT 28:16-31 | The gospel in Rome`),
  L('africa', 'Africa in the Bible', /africa|black (?:people|history|men|women)|ethiopia|cush/i, `GEN 16:1-14 | Hagar the Egyptian names the God who sees her
    GEN 41:41-52 | Joseph rules Egypt and marries Asenath
    NUM 12:1-10 | God defends Moses and his Cushite wife
    1KI 10:1-13 | The queen of Sheba visits Solomon
    2KI 19:8-13 | Tirhakah, king of Cush, marches against Assyria
    PSA 68:28-35 | “Ethiopia shall soon stretch out her hands unto God”
    JER 38:7-13 | Ebed-melech of Cush saves Jeremiah
    MAT 2:13-15 | Egypt shelters the child Jesus
    MRK 15:16-24 | Simon of Cyrene carries the cross
    ACT 8:26-40 | An Ethiopian officer is baptized
    ACT 11:19-26 | Men of Cyrene preach in Antioch
    ACT 13:1-3 | Leaders in Antioch: Simeon called Niger and Lucius of Cyrene
    ACT 18:24-28 | Apollos of Alexandria`),
  L('women', 'Women of the Bible', /women|woman of the bible|heroines|mothers? (?:in|of) the bible/i, `GEN 3:14-20 | Eve, mother of all living
    GEN 21:1-7 | Sarah laughs for joy
    EXO 15:19-21 | Miriam leads the song
    JOS 2:1-14 | Rahab hides the spies
    JDG 4:4-16 | Deborah leads Israel
    RUT 1:6-18 | Ruth will not leave Naomi
    1SA 1:9-20 | Hannah prays for a son
    1SA 25:18-35 | Abigail keeps the peace
    2KI 22:14-20 | Huldah speaks for God
    EST 4:9-17 | Esther risks her life
    LUK 1:26-38 | Mary says yes
    JHN 20:11-18 | Mary Magdalene sees the risen Lord
    ACT 16:11-15 | Lydia opens her home
    ACT 18:24-28 | Priscilla teaches Apollos`),
  L('exodus', 'The Exodus', /exodus|out of egypt|plagues?|red sea|passover/i, `EXO 1:8-22 | Israel is enslaved
    EXO 2:1-10 | A baby in the bulrushes
    EXO 3:1-15 | The burning bush
    EXO 5:1-9 | “Let my people go”
    EXO 7:14-25 | The plagues begin
    EXO 12:1-14 | The first Passover
    EXO 14:15-31 | Through the Red Sea
    EXO 16:1-15 | Bread from heaven
    EXO 17:1-7 | Water from the rock
    EXO 20:1-17 | The Ten Commandments
    EXO 32:1-14 | The golden calf
    EXO 40:34-38 | God’s glory fills the tabernacle`),
  L('moses', 'The Life of Moses', /moses/i, `EXO 2:1-10 | Drawn out of the river
    EXO 2:11-22 | He runs away to Midian
    EXO 3:1-15 | The burning bush
    EXO 7:1-13 | Before Pharaoh
    EXO 12:21-30 | The night of the Passover
    EXO 14:15-31 | Through the Red Sea
    EXO 19:16-25 | God comes down on Sinai
    EXO 32:1-14 | He prays for the people
    EXO 33:12-23 | “Shew me thy glory”
    NUM 13:25-33 | The spies are afraid
    NUM 20:1-13 | He strikes the rock
    NUM 21:4-9 | The bronze serpent
    DEU 34:1-12 | He sees the land and dies`),
  L('creation', 'From the Beginning to Babel', /creation|beginning|adam|eden|\beve\b|babel|genesis/i, `GEN 1:1-5 | “Let there be light”
    GEN 1:26-31 | People are made in God’s image
    GEN 2:4-17 | The garden of Eden
    GEN 3:1-13 | The serpent and the first sin
    GEN 3:14-24 | A promise, and out of the garden
    GEN 4:1-16 | Cain and Abel
    GEN 5:21-24 | Enoch walks with God
    GEN 6:9-22 | Noah builds the ark
    GEN 7:11-24 | The flood
    GEN 9:8-17 | The rainbow
    GEN 11:1-9 | The tower of Babel`),
  L('noah', 'Noah and the Flood', /noah|flood|\bark\b(?! of)/i, `GEN 6:5-8 | God grieves over the earth
    GEN 6:9-22 | Noah builds the ark
    GEN 7:1-10 | The animals come
    GEN 7:11-24 | The flood
    GEN 8:1-14 | The dove brings an olive leaf
    GEN 8:15-22 | Noah thanks God
    GEN 9:8-17 | The rainbow`),
  L('abraham', 'The Life of Abraham', /abraham|abram|sarah|isaac/i, `GEN 12:1-9 | God calls him to go
    GEN 13:1-18 | He lets Lot choose first
    GEN 14:17-24 | Melchizedek blesses him
    GEN 15:1-21 | God counts the stars with him
    GEN 16:1-14 | Hagar and Ishmael
    GEN 17:1-14 | A new name and a covenant
    GEN 18:1-15 | Three visitors promise a son
    GEN 18:22-33 | He prays for Sodom
    GEN 21:1-7 | Isaac is born
    GEN 22:1-14 | “God will provide himself a lamb”
    GEN 24:1-27 | A wife for Isaac
    GEN 25:7-11 | He dies at 175`),
  L('jacob', 'The Life of Jacob', /jacob|esau|rachel|leah|twelve tribes|patriarchs/i, `GEN 25:21-34 | Twins, and a bowl of stew
    GEN 27:18-29 | He takes the blessing
    GEN 28:10-22 | The ladder at Bethel
    GEN 29:9-30 | He works for Rachel
    GEN 31:17-21 | He starts for home
    GEN 32:22-32 | He wrestles until daybreak
    GEN 33:1-11 | Esau runs to meet him
    GEN 35:1-15 | Back to Bethel
    GEN 37:3-4 | He loves Joseph more than all
    GEN 46:1-7 | He goes down to Egypt
    GEN 49:1-28 | He blesses his twelve sons`),
  L('joseph', 'The Life of Joseph', /joseph(?! (?:of|and mary|the carpenter|the husband))|coat of many/i, `GEN 37:1-11 | The dreamer and his coat
    GEN 37:12-28 | Thrown in a pit and sold
    GEN 39:1-6 | Trusted in Potiphar’s house
    GEN 39:7-23 | Falsely accused, and in prison
    GEN 40:1-23 | He explains two dreams
    GEN 41:14-36 | He explains Pharaoh’s dreams
    GEN 41:37-45 | Ruler over Egypt
    GEN 42:6-17 | His brothers bow before him
    GEN 45:1-15 | “I am Joseph”
    GEN 46:28-34 | His father in his arms
    GEN 50:15-21 | “God meant it unto good”`),
  L('joshua', 'Joshua and the Promised Land', /joshua|jericho|conquest|promised land|canaan/i, `NUM 13:25-33 | Twelve spies return
    JOS 1:1-9 | “Be strong and of a good courage”
    JOS 2:1-14 | Rahab hides the spies
    JOS 3:9-17 | Across the Jordan
    JOS 6:12-21 | The walls of Jericho fall
    JOS 7:16-26 | The sin of Achan
    JOS 9:3-15 | The trick of the Gibeonites
    JOS 10:6-15 | The day the sun stood still
    JOS 14:6-15 | Caleb asks for his mountain
    JOS 24:14-28 | “As for me and my house”`),
  L('gideon', 'Gideon', /gideon|midian/i, `JDG 6:1-10 | Israel hides from Midian
    JDG 6:11-24 | The angel under the oak
    JDG 6:25-32 | He breaks down Baal’s altar
    JDG 6:36-40 | The fleece
    JDG 7:1-8 | Three hundred men
    JDG 7:9-15 | A dream of barley bread
    JDG 7:16-25 | Trumpets and torches
    JDG 8:22-28 | He will not be king`),
  L('samson', 'Samson', /samson|delilah/i, `JDG 13:2-14 | An angel promises a son
    JDG 14:5-9 | The lion and the honey
    JDG 15:4-8 | Foxes in the fields
    JDG 15:9-20 | The jawbone
    JDG 16:4-17 | Delilah asks for his secret
    JDG 16:18-22 | Blind and in chains
    JDG 16:23-31 | His last prayer`),
  L('judges', 'The Days of the Judges', /judges|deborah|barak|ehud|jephthah/i, `JDG 2:11-19 | They forget God, cry out, and He sends judges
    JDG 3:7-11 | Othniel
    JDG 3:15-30 | Ehud
    JDG 4:4-16 | Deborah and Barak
    JDG 5:1-9 | Deborah’s song
    JDG 7:1-22 | Gideon and three hundred men
    JDG 11:29-33 | Jephthah
    JDG 13:2-14 | Samson is promised
    JDG 16:23-31 | Samson’s last prayer
    RUT 1:6-18 | Ruth stays with Naomi
    1SA 3:1-18 | Samuel hears God’s voice`),
  L('ruth', 'The Story of Ruth', /\bruth\b|boaz|naomi/i, `RUT 1:1-5 | Famine and three graves
    RUT 1:6-18 | “Whither thou goest, I will go”
    RUT 1:19-22 | Naomi comes home empty
    RUT 2:1-16 | Ruth gleans in the field of Boaz
    RUT 2:17-23 | Naomi begins to hope
    RUT 3:1-13 | At the threshing floor
    RUT 4:1-12 | Boaz redeems
    RUT 4:13-22 | A baby, the grandfather of David`),
  L('samuel', 'The Life of Samuel', /samuel|hannah|\beli\b/i, `1SA 1:9-20 | Hannah prays for a son
    1SA 1:21-28 | She gives him to the Lord
    1SA 3:1-18 | “Speak; for thy servant heareth”
    1SA 7:3-13 | “Hitherto hath the LORD helped us”
    1SA 8:4-22 | Israel asks for a king
    1SA 9:15-27 | He meets Saul
    1SA 10:1-8 | He anoints Saul
    1SA 12:1-5 | His farewell
    1SA 15:10-23 | “To obey is better than sacrifice”
    1SA 16:1-13 | He anoints David
    1SA 25:1 | He dies, and all Israel mourns`),
  L('david', 'The Life of David', /david|goliath|bathsheba|absalom/i, `1SA 16:1-13 | Anointed among his brothers
    1SA 17:32-50 | He defeats Goliath
    1SA 18:1-9 | Jonathan’s friend, and Saul’s envy
    1SA 24:1-15 | He spares Saul in the cave
    2SA 1:17-27 | He mourns Saul and Jonathan
    2SA 5:1-12 | King over all Israel
    2SA 6:12-23 | He dances before the ark
    2SA 7:1-17 | God promises him a lasting house
    2SA 9:1-13 | Kindness to Mephibosheth
    2SA 11:1-17 | His sin with Bathsheba
    2SA 12:1-14 | Nathan: “Thou art the man”
    2SA 15:13-30 | He flees from Absalom
    2SA 18:31-33 | “O my son Absalom!”
    1KI 2:1-12 | He charges Solomon and dies`),
  L('saul', 'King Saul', /king saul|\bsaul\b/i, `1SA 9:1-14 | Looking for donkeys
    1SA 10:17-27 | Chosen king
    1SA 11:1-11 | He saves Jabesh
    1SA 13:8-15 | He does not wait for Samuel
    1SA 15:10-23 | He keeps what God forbade
    1SA 16:14-23 | David plays the harp for him
    1SA 18:6-16 | He grows jealous
    1SA 24:1-15 | David spares him
    1SA 28:3-20 | He goes to the medium at Endor
    1SA 31:1-13 | He dies on Mount Gilboa`),
  L('solomon', 'King Solomon', /solomon|queen of sheba/i, `1KI 1:28-40 | Crowned as king
    1KI 3:5-15 | He asks for wisdom
    1KI 3:16-28 | Two mothers and one baby
    1KI 4:29-34 | Wiser than all
    1KI 6:1-14 | He builds the Temple
    1KI 8:22-30 | His prayer at the dedication
    1KI 9:1-9 | God answers with a warning
    1KI 10:1-13 | The queen of Sheba
    1KI 11:1-13 | His heart turns away
    1KI 11:41-43 | He dies after forty years`),
  L('elijah', 'The Life of Elijah', /elijah|ahab|jezebel|carmel/i, `1KI 17:1-7 | Fed by ravens
    1KI 17:8-16 | The widow’s flour does not run out
    1KI 17:17-24 | Her son lives again
    1KI 18:20-40 | Fire on Mount Carmel
    1KI 18:41-46 | A cloud like a man’s hand
    1KI 19:1-8 | He is worn out under a tree
    1KI 19:9-18 | A still small voice
    1KI 19:19-21 | He calls Elisha
    1KI 21:17-29 | He faces Ahab over Naboth’s vineyard
    2KI 2:1-12 | Taken up in a whirlwind`),
  L('elisha', 'The Life of Elisha', /elisha|naaman/i, `1KI 19:19-21 | He leaves his plow
    2KI 2:9-15 | The mantle of Elijah
    2KI 4:1-7 | The widow’s oil
    2KI 4:18-37 | The Shunammite’s son
    2KI 4:42-44 | A hundred men are fed
    2KI 5:1-14 | Naaman is healed
    2KI 6:1-7 | The iron floats
    2KI 6:8-23 | “They that be with us are more”
    2KI 7:1-16 | Plenty in the city gate
    2KI 13:14-21 | His last days`),
  L('daniel', 'The Life of Daniel', /daniel|shadrach|furnace|lions? den|nebuchadnezzar|babylon(?!ian exile)/i, `DAN 1:1-7 | Taken to Babylon
    DAN 1:8-21 | He will not eat the king’s food
    DAN 2:24-45 | He explains the king’s dream
    DAN 3:13-30 | His friends in the fiery furnace
    DAN 4:28-37 | The proud king is humbled
    DAN 5:1-9 | Writing on the wall
    DAN 5:24-31 | Babylon falls that night
    DAN 6:10-24 | In the lions’ den
    DAN 7:9-14 | He sees the Son of man
    DAN 9:20-27 | Gabriel answers his prayer`),
  L('esther', 'The Story of Esther', /esther|haman|mordecai|purim/i, `EST 1:10-22 | Vashti refuses the king
    EST 2:1-18 | Esther becomes queen
    EST 2:19-23 | Mordecai saves the king
    EST 3:1-15 | Haman’s plot
    EST 4:9-17 | “For such a time as this”
    EST 5:1-8 | The king holds out his scepter
    EST 6:1-13 | Haman must honor Mordecai
    EST 7:1-10 | Haman is found out
    EST 8:3-17 | The Jews may defend themselves
    EST 9:20-28 | The feast of Purim`),
  L('nehemiah', 'Nehemiah Rebuilds the Wall', /nehemiah|the wall\b|rebuild/i, `NEH 1:1-11 | He weeps and prays
    NEH 2:1-10 | The king sends him
    NEH 2:11-20 | He rides around the wall by night
    NEH 3:1-12 | Everyone takes a part
    NEH 4:1-23 | Tools in one hand, weapons in the other
    NEH 5:1-13 | Justice for the poor
    NEH 6:1-16 | Finished in fifty-two days
    NEH 8:1-12 | Ezra reads the Law
    NEH 12:27-43 | Songs on the wall`),
  L('exile', 'The Exile and the Return', /exile|captivity|return (?:from|to)|ezra|zerubbabel|second temple/i, `2KI 17:6-18 | The northern kingdom falls
    2KI 24:10-17 | The first captives go to Babylon
    JER 29:4-14 | Jeremiah writes to the exiles
    2KI 25:1-12 | Jerusalem and the Temple are destroyed
    PSA 137:1-6 | By the rivers of Babylon
    EZK 37:1-14 | The valley of dry bones
    DAN 5:24-31 | Babylon falls
    EZR 1:1-11 | Cyrus lets them go home
    EZR 3:8-13 | Joy and tears at the new foundation
    EZR 6:13-18 | The Temple is finished
    EZR 7:1-10 | Ezra comes with the Law
    NEH 6:15-19 | The wall is finished`),
  L('jonah', 'The Story of Jonah', /jonah|nineveh|whale/i, `JON 1:1-3 | He runs from God
    JON 1:4-16 | The storm
    JON 1:17-2:10 | Three days in the fish
    JON 3:1-4 | He goes to Nineveh
    JON 3:5-10 | The city repents
    JON 4:1-4 | He is angry
    JON 4:5-11 | The plant, the worm and God’s question`),
  L('job', 'The Story of Job', /\bJob\b|book of job/, `JOB 1:1-5 | A good man
    JOB 1:13-22 | He loses everything in one day
    JOB 2:1-10 | He loses his health
    JOB 2:11-13 | Three friends sit with him
    JOB 3:1-26 | He curses the day he was born
    JOB 13:13-19 | “Though he slay me, yet will I trust in him”
    JOB 19:23-27 | “I know that my redeemer liveth”
    JOB 38:1-11 | God answers out of the whirlwind
    JOB 42:1-6 | “Now mine eye seeth thee”
    JOB 42:7-17 | God restores him`),
  L('isaiah', 'Isaiah and His Times', /isaiah/i, `ISA 6:1-8 | “Here am I; send me”
    ISA 7:10-16 | The sign of Immanuel
    ISA 9:6-7 | “Unto us a child is born”
    ISA 11:1-9 | A branch from Jesse
    ISA 20:1-6 | Three years as a sign
    ISA 37:14-20 | Hezekiah spreads the letter before the Lord
    ISA 37:33-38 | Jerusalem is saved
    ISA 38:1-8 | Hezekiah is healed
    ISA 40:1-11 | “Comfort ye my people”
    ISA 53:1-12 | The suffering Servant
    ISA 61:1-3 | Good tidings to the meek`),
  L('jeremiah', 'The Life of Jeremiah', /jeremiah/i, `JER 1:4-19 | Called as a young man
    JER 7:1-15 | He preaches in the Temple gate
    JER 18:1-10 | The potter’s house
    JER 20:7-13 | A fire shut up in his bones
    JER 29:4-14 | A letter to the exiles
    JER 31:31-34 | A new covenant
    JER 32:6-15 | He buys a field
    JER 36:20-32 | The king burns the scroll
    JER 38:1-13 | Down in the pit, and rescued
    JER 39:1-14 | Jerusalem falls`),
  L('prophets', 'The Prophets in Order', /prophets?\b|prophec/i, `1KI 18:20-40 | Elijah
    2KI 2:9-15 | Elisha
    JON 3:1-10 | Jonah goes to Nineveh
    AMO 7:10-17 | Amos speaks to Israel
    HOS 3:1-5 | Hosea shows God’s love
    ISA 6:1-8 | Isaiah
    MIC 5:1-5 | Micah names Bethlehem
    JER 1:4-19 | Jeremiah
    HAB 2:1-4 | Habakkuk
    DAN 6:10-24 | Daniel
    EZK 37:1-14 | Ezekiel
    HAG 1:1-15 | Haggai
    ZEC 9:9-13 | Zechariah
    MAL 3:1-5 | Malachi`),
  L('kings', 'The Kings of Israel and Judah', /kings?\b|kingdom of (?:israel|judah)|divided|hezekiah|josiah|jeroboam|rehoboam/i, `1SA 10:17-27 | Saul, the first king
    2SA 5:1-12 | David
    1KI 1:28-40 | Solomon
    1KI 12:12-24 | The kingdom divides
    1KI 16:29-34 | Ahab and Jezebel
    1KI 18:20-40 | Elijah on Mount Carmel
    2KI 9:1-13 | Jehu
    2KI 11:1-12 | The boy king Joash
    2KI 17:6-18 | The northern kingdom falls
    2KI 19:14-20 | Hezekiah prays
    2KI 21:1-9 | Manasseh
    2KI 22:8-20 | Josiah and the book of the Law
    2KI 25:1-12 | Jerusalem falls`),
  L('women2', 'Mary Magdalene', /magdalene/i, `LUK 8:1-3 | Set free, she follows Jesus
    JHN 19:25-27 | She stands at the cross
    MAT 27:57-61 | She watches where He is laid
    JHN 20:1-2 | She finds the tomb empty
    JHN 20:11-18 | “Mary.” “Rabboni!”`),
  L('bible', 'The Whole Bible Story', /whole bible|bible (?:story|history|timeline)|overview|old testament|new testament|history of (?:israel|the bible)/i, `GEN 1:1-5 | God makes the world
    GEN 3:14-24 | Sin, and a promise
    GEN 12:1-9 | God calls Abraham
    EXO 14:15-31 | Israel leaves Egypt
    JOS 3:9-17 | Into the Promised Land
    2SA 7:1-17 | God’s promise to David
    1KI 12:12-24 | The kingdom divides
    2KI 25:1-12 | Jerusalem falls
    EZR 1:1-11 | The exiles go home
    LUK 2:1-20 | Jesus is born
    LUK 23:33-49 | The cross
    MAT 28:1-10 | He is risen
    ACT 2:1-13 | The Spirit comes
    REV 21:1-8 | All things new`),
];
// Whole words only: "Rahab" is not "Ahab".
for (const t of TIMELINES) t.match = new RegExp(`\\b(?:${t.match.source})`, t.match.flags);
export const timelineFor = (topic) => TIMELINES.find((t) => t.match.test(topic)) || null;
