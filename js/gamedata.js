// Built-in content for the Kids Game Center and Story Theater, so every game works offline and without AI.
// Scripture quotations are from the King James Version.
import { MORE_STORIES } from './stories.js';

export const TRIVIA = [
  { t: 'ot', q: 'Who built the ark?', choices: ['Moses', 'Noah', 'Abraham', 'David'], answer: 1, explain: 'God told Noah to build an ark to keep his family and the animals safe from the flood.', ref: 'Genesis 6:14' },
  { t: 'ot', q: 'How many days and nights did it rain during the flood?', choices: ['7', '12', '40', '100'], answer: 2, explain: 'The rain fell upon the earth forty days and forty nights.', ref: 'Genesis 7:12' },
  { t: 'ot', q: 'What did God create on the first day?', choices: ['Light', 'Animals', 'Trees', 'People'], answer: 0, explain: 'God said, "Let there be light": and there was light.', ref: 'Genesis 1:3-5' },
  { t: 'ot', q: 'Who was swallowed by a great fish?', choices: ['Peter', 'Jonah', 'Elijah', 'Samuel'], answer: 1, explain: 'God prepared a great fish to swallow Jonah, and he was inside it three days and three nights.', ref: 'Jonah 1:17' },
  { t: 'ot', q: 'Who defeated Goliath with a sling and a stone?', choices: ['Saul', 'Samson', 'David', 'Joshua'], answer: 2, explain: 'Young David trusted God and defeated the giant with one stone.', ref: '1 Samuel 17:49-50' },
  { t: 'ot', q: 'Who led the Israelites out of Egypt?', choices: ['Moses', 'Joseph', 'Aaron', 'Joshua'], answer: 0, explain: 'God sent Moses to bring His people out of slavery in Egypt.', ref: 'Exodus 3:10' },
  { t: 'ot', q: 'Which sea did God part so Israel could cross on dry ground?', choices: ['The Dead Sea', 'The Red Sea', 'The Sea of Galilee', 'The Great Sea'], answer: 1, explain: 'God made a path through the Red Sea for His people.', ref: 'Exodus 14:21-22' },
  { t: 'ot', q: 'Who was thrown into the lions\' den?', choices: ['Daniel', 'Jeremiah', 'Elisha', 'Gideon'], answer: 0, explain: 'God sent His angel and shut the lions\' mouths.', ref: 'Daniel 6:16-22' },
  { t: 'ot', q: 'Who was the first man God made?', choices: ['Noah', 'Abraham', 'Adam', 'Seth'], answer: 2, explain: 'God formed Adam from the dust of the ground.', ref: 'Genesis 2:7' },
  { t: 'ot', q: 'Who gave Joseph a coat of many colours?', choices: ['Pharaoh', 'His father Jacob', 'His brother Reuben', 'His mother'], answer: 1, explain: 'Israel (Jacob) loved Joseph and made him a coat of many colours.', ref: 'Genesis 37:3' },
  { t: 'ot', q: 'How many commandments did God give Moses on the stone tablets?', choices: ['Five', 'Seven', 'Ten', 'Twelve'], answer: 2, explain: 'God wrote the ten commandments on tables of stone.', ref: 'Exodus 34:28' },
  { t: 'ot', q: 'Which queen bravely saved her people?', choices: ['Esther', 'Jezebel', 'Sheba', 'Vashti'], answer: 0, explain: 'Esther spoke to the king, and her people were saved.', ref: 'Esther 7:3-6' },
  { t: 'ot', q: 'Whose great strength was connected to his long hair?', choices: ['Goliath', 'Samson', 'Gideon', 'Absalom'], answer: 1, explain: 'Samson was a Nazarite whose hair was never to be cut.', ref: 'Judges 16:17' },
  { t: 'ot', q: 'Who said, "Whither thou goest, I will go"?', choices: ['Naomi', 'Ruth', 'Hannah', 'Miriam'], answer: 1, explain: 'Ruth stayed loyal to her mother-in-law Naomi.', ref: 'Ruth 1:16' },
  { t: 'all', q: 'What is the first book of the Bible?', choices: ['Exodus', 'Matthew', 'Genesis', 'Psalms'], answer: 2, explain: 'Genesis means "beginning". It starts with creation.', ref: 'Genesis 1:1' },
  { t: 'all', q: 'What is the last book of the Bible?', choices: ['Jude', 'Revelation', 'Malachi', 'Acts'], answer: 1, explain: 'Revelation tells of Jesus\' victory and the new heaven and new earth.', ref: 'Revelation 21:1' },
  { t: 'ot', q: 'What did God put in the sky as a promise after the flood?', choices: ['A star', 'A rainbow', 'A cloud', 'The moon'], answer: 1, explain: 'God set His bow in the cloud as a token of His covenant.', ref: 'Genesis 9:13' },
  { t: 'ot', q: 'Which bird came back to Noah with an olive leaf?', choices: ['A raven', 'An eagle', 'A dove', 'A sparrow'], answer: 2, explain: 'The dove brought an olive leaf, so Noah knew the waters were going down.', ref: 'Genesis 8:11' },
  { t: 'ot', q: 'Whose brothers sold him into slavery?', choices: ['Joseph', 'Benjamin', 'Moses', 'Isaac'], answer: 0, explain: 'Joseph\'s brothers sold him for twenty pieces of silver, but God was with him.', ref: 'Genesis 37:28' },
  { t: 'ot', q: 'Which city\'s walls fell down after Israel marched around it?', choices: ['Babylon', 'Jericho', 'Nineveh', 'Jerusalem'], answer: 1, explain: 'The people shouted, the trumpets blew, and the wall fell down flat.', ref: 'Joshua 6:20' },
  { t: 'ot', q: 'Who was the wisest king, the son of David?', choices: ['Saul', 'Solomon', 'Hezekiah', 'Josiah'], answer: 1, explain: 'God gave Solomon a wise and an understanding heart.', ref: '1 Kings 3:12' },
  { t: 'ot', q: 'Who went up to heaven in a whirlwind with chariots of fire?', choices: ['Elijah', 'Enoch', 'Moses', 'Isaiah'], answer: 0, explain: 'Elijah went up by a whirlwind into heaven.', ref: '2 Kings 2:11' },
  { t: 'ot', q: 'Which animal spoke to Balaam?', choices: ['A lion', 'A donkey', 'A serpent', 'A camel'], answer: 1, explain: 'The LORD opened the mouth of Balaam\'s ass (donkey).', ref: 'Numbers 22:28' },
  { t: 'ot', q: 'Who is the oldest man named in the Bible?', choices: ['Adam', 'Noah', 'Methuselah', 'Abraham'], answer: 2, explain: 'Methuselah lived 969 years.', ref: 'Genesis 5:27' },
  { t: 'ot', q: 'Who explained Pharaoh\'s dreams about the cows and the corn?', choices: ['Daniel', 'Joseph', 'Moses', 'Aaron'], answer: 1, explain: 'God showed Joseph that seven good years would be followed by seven years of famine.', ref: 'Genesis 41:25-30' },
  { t: 'nt', q: 'How many disciples (apostles) did Jesus choose?', choices: ['7', '10', '12', '70'], answer: 2, explain: 'Jesus chose twelve, whom He also named apostles.', ref: 'Luke 6:13' },
  { t: 'nt', q: 'In which town was Jesus born?', choices: ['Nazareth', 'Jerusalem', 'Bethlehem', 'Capernaum'], answer: 2, explain: 'Jesus was born in Bethlehem of Judaea.', ref: 'Matthew 2:1' },
  { t: 'nt', q: 'What was Jesus\' first miracle?', choices: ['Walking on water', 'Turning water into wine', 'Feeding 5,000', 'Healing a blind man'], answer: 1, explain: 'At a wedding in Cana, Jesus turned water into wine.', ref: 'John 2:1-11' },
  { t: 'nt', q: 'Which disciple said three times that he did not know Jesus?', choices: ['John', 'Thomas', 'Peter', 'Andrew'], answer: 2, explain: 'Peter denied Jesus three times, and later Jesus forgave and restored him.', ref: 'Luke 22:54-62' },
  { t: 'nt', q: 'Which disciple walked on the water toward Jesus?', choices: ['Peter', 'James', 'Matthew', 'Philip'], answer: 0, explain: 'Peter walked on the water until he looked at the wind and began to sink.', ref: 'Matthew 14:29-31' },
  { t: 'nt', q: 'Who climbed a sycamore tree to see Jesus?', choices: ['Nicodemus', 'Zacchaeus', 'Bartimaeus', 'Lazarus'], answer: 1, explain: 'Zacchaeus was little, so he climbed a tree to see Jesus pass by.', ref: 'Luke 19:1-4' },
  { t: 'nt', q: 'What did Jesus use to feed five thousand people?', choices: ['Ten loaves', 'Five loaves and two fishes', 'Manna from heaven', 'Seven baskets of bread'], answer: 1, explain: 'A boy had five barley loaves and two small fishes, and Jesus fed everyone.', ref: 'John 6:9-13' },
  { t: 'nt', q: 'Who baptized Jesus in the Jordan River?', choices: ['Peter', 'John the Baptist', 'Andrew', 'Elijah'], answer: 1, explain: 'John baptized Jesus, and the Spirit came down like a dove.', ref: 'Matthew 3:13-16' },
  { t: 'nt', q: 'On which day did Jesus rise from the dead?', choices: ['The first day', 'The third day', 'The seventh day', 'The fortieth day'], answer: 1, explain: 'He rose again the third day according to the scriptures.', ref: '1 Corinthians 15:4' },
  { t: 'nt', q: 'Who was the mother of Jesus?', choices: ['Martha', 'Elisabeth', 'Mary', 'Anna'], answer: 2, explain: 'Mary was chosen by God to be the mother of Jesus.', ref: 'Luke 1:30-31' },
  { t: 'nt', q: 'What is the shortest verse in the King James Bible?', choices: ['"Pray without ceasing."', '"Jesus wept."', '"Rejoice evermore."', '"God is love."'], answer: 1, explain: 'John 11:35 is just two words: "Jesus wept."', ref: 'John 11:35' },
  { t: 'all', q: 'How many books are in the New Testament?', choices: ['27', '39', '66', '12'], answer: 0, explain: 'The New Testament has 27 books, from Matthew to Revelation.', ref: 'Matthew 1:1' },
  { t: 'nt', q: 'Who betrayed Jesus for thirty pieces of silver?', choices: ['Judas Iscariot', 'Pilate', 'Caiaphas', 'Barabbas'], answer: 0, explain: 'Judas agreed to betray Jesus for thirty pieces of silver.', ref: 'Matthew 26:14-15' },
  { t: 'nt', q: 'What was the apostle Paul\'s name before it was changed?', choices: ['Simon', 'Saul', 'Silas', 'Stephen'], answer: 1, explain: 'Saul, who also is called Paul.', ref: 'Acts 13:9' },
  { t: 'nt', q: 'On the road to which city did Saul see a bright light from heaven?', choices: ['Damascus', 'Rome', 'Antioch', 'Corinth'], answer: 0, explain: 'Near Damascus, a light from heaven shone round about him and Jesus spoke to him.', ref: 'Acts 9:3-5' },
  { t: 'nt', q: 'Which of these is NOT a fruit of the Spirit?', choices: ['Love', 'Joy', 'Pride', 'Peace'], answer: 2, explain: 'The fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith, meekness, temperance.', ref: 'Galatians 5:22-23' },
  { t: 'nt', q: 'What did Jesus say is the first and great commandment?', choices: ['Keep the Sabbath', 'Love the Lord thy God with all thy heart', 'Honour thy father and mother', 'Do not steal'], answer: 1, explain: 'Thou shalt love the Lord thy God with all thy heart, and with all thy soul, and with all thy mind.', ref: 'Matthew 22:37-38' },
  { t: 'nt', q: 'What animal did Jesus ride into Jerusalem?', choices: ['A horse', 'A camel', 'A young donkey', 'A chariot'], answer: 2, explain: 'Jesus rode a young ass (donkey), as the prophet Zechariah foretold.', ref: 'John 12:14-15' },
  { t: 'nt', q: 'For how many days was Jesus tempted in the wilderness?', choices: ['3', '7', '12', '40'], answer: 3, explain: 'Jesus fasted forty days and forty nights and overcame the devil with Scripture.', ref: 'Matthew 4:1-4' },
  { t: 'nt', q: 'In the parable, who stopped to help the hurt traveler?', choices: ['A priest', 'A Levite', 'A Samaritan', 'A soldier'], answer: 2, explain: 'The Samaritan showed mercy, and Jesus said, "Go, and do thou likewise."', ref: 'Luke 10:33-37' },
];

export const WORD_THEMES = [
  { id: 'creation', name: 'Creation', ref: 'Genesis 1', words: ['LIGHT', 'WATER', 'LAND', 'PLANTS', 'SUN', 'MOON', 'STARS', 'FISH', 'BIRDS', 'ANIMALS', 'MAN', 'REST'] },
  { id: 'noah', name: "Noah's Ark", ref: 'Genesis 6-9', words: ['NOAH', 'ARK', 'FLOOD', 'RAIN', 'DOVE', 'RAVEN', 'OLIVE', 'RAINBOW', 'ANIMALS', 'FORTY', 'PROMISE'] },
  { id: 'fruit', name: 'Fruit of the Spirit', ref: 'Galatians 5:22-23', words: ['LOVE', 'JOY', 'PEACE', 'PATIENCE', 'KINDNESS', 'GOODNESS', 'FAITH', 'MEEKNESS', 'GENTLENESS', 'TEMPERANCE'] },
  { id: 'disciples', name: 'The Twelve', ref: 'Matthew 10:2-4', words: ['PETER', 'ANDREW', 'JAMES', 'JOHN', 'PHILIP', 'THOMAS', 'MATTHEW', 'SIMON', 'JUDAS', 'THADDAEUS'] },
  { id: 'christmas', name: 'Jesus Is Born', ref: 'Luke 2', words: ['JESUS', 'MARY', 'JOSEPH', 'MANGER', 'ANGELS', 'SHEPHERDS', 'STAR', 'GOLD', 'MYRRH', 'BETHLEHEM'] },
  { id: 'easter', name: 'He Is Risen', ref: 'Matthew 28', words: ['CROSS', 'TOMB', 'STONE', 'RISEN', 'ANGEL', 'GARDEN', 'ALIVE', 'GLORY', 'SAVIOUR', 'MARY'] },
  { id: 'books', name: 'Books of Moses', ref: 'Genesis–Deuteronomy', words: ['GENESIS', 'EXODUS', 'LEVITICUS', 'NUMBERS', 'MOSES', 'LAW', 'TABLETS', 'SINAI'] },
];

export const MATCH_SETS = [
  { id: 'heroes', name: 'Bible Heroes', pairs: [['Noah', 'Built the ark'], ['Moses', 'Led Israel out of Egypt'], ['David', 'Defeated Goliath'], ['Daniel', 'Safe in the lions\' den'], ['Jonah', 'Swallowed by a great fish'], ['Esther', 'Brave queen who saved her people'], ['Joseph', 'Coat of many colours'], ['Peter', 'Walked on water'], ['Zacchaeus', 'Climbed a sycamore tree'], ['Ruth', 'Loyal to Naomi'], ['Samson', 'Very strong man'], ['Mary', 'Mother of Jesus']] },
  { id: 'books', name: 'Books of the Bible', pairs: [['Genesis', 'Creation and beginnings'], ['Exodus', 'Leaving Egypt'], ['Psalms', 'Songs and prayers'], ['Proverbs', 'Wise sayings'], ['Ruth', 'Loyalty and love'], ['Jonah', 'The great fish'], ['Matthew', 'The life of Jesus'], ['Acts', 'The early church'], ['Romans', 'Paul\'s letter about grace'], ['Revelation', 'Things to come']] },
  { id: 'verses', name: 'Verses & References', pairs: [['"In the beginning God created the heaven and the earth."', 'Genesis 1:1'], ['"The LORD is my shepherd; I shall not want."', 'Psalm 23:1'], ['"I can do all things through Christ which strengtheneth me."', 'Philippians 4:13'], ['"Jesus wept."', 'John 11:35'], ['"Pray without ceasing."', '1 Thessalonians 5:17'], ['"We love him, because he first loved us."', '1 John 4:19'], ['"Thy word is a lamp unto my feet, and a light unto my path."', 'Psalm 119:105'], ['"Ye are the light of the world."', 'Matthew 5:14']] },
];

export const SCRAMBLE = [
  { ref: '1 Thessalonians 5:17', text: 'Pray without ceasing.', lvl: 1 },
  { ref: '1 John 4:19', text: 'We love him, because he first loved us.', lvl: 1 },
  { ref: 'Genesis 1:1', text: 'In the beginning God created the heaven and the earth.', lvl: 1 },
  { ref: 'Psalm 23:1', text: 'The LORD is my shepherd; I shall not want.', lvl: 1 },
  { ref: 'Ephesians 6:1', text: 'Children, obey your parents in the Lord: for this is right.', lvl: 1 },
  { ref: 'Philippians 4:13', text: 'I can do all things through Christ which strengtheneth me.', lvl: 1 },
  { ref: 'Psalm 119:105', text: 'Thy word is a lamp unto my feet, and a light unto my path.', lvl: 2 },
  { ref: 'Hebrews 13:8', text: 'Jesus Christ the same yesterday, and to day, and for ever.', lvl: 2 },
  { ref: 'Proverbs 17:17', text: 'A friend loveth at all times, and a brother is born for adversity.', lvl: 2 },
  { ref: 'Psalm 118:24', text: 'This is the day which the LORD hath made; we will rejoice and be glad in it.', lvl: 2 },
  { ref: 'Matthew 5:14', text: 'Ye are the light of the world. A city that is set on an hill cannot be hid.', lvl: 2 },
  { ref: 'Proverbs 3:5', text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.', lvl: 2 },
  { ref: 'Romans 3:23', text: 'For all have sinned, and come short of the glory of God;', lvl: 2 },
  { ref: 'John 3:16', text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.', lvl: 3 },
  { ref: 'Joshua 1:9', text: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.', lvl: 3 },
];

// Story Theater stories that need no AI. Backgrounds: desert sea night palace garden city mountain temple field boat cave sky storm river.
const FIRST_STORIES = [
  {
    id: 'david', title: 'David and Goliath', ref: '1 Samuel 17', moral: 'With God\'s help, we can face giant problems with courage.',
    scenes: [
      { setting: 'The valley of Elah', background: 'mountain', characters: ['Goliath', 'King Saul'], narration: 'The Philistine army stood on one mountain and the army of Israel stood on another, with a valley between them. Every day a giant named Goliath came out and shouted at Israel.', lines: [{ who: 'Goliath', text: 'Choose a man, and let him come down to fight me!' }, { who: 'King Saul', text: 'No one is brave enough to fight that giant.' }] },
      { setting: 'Israel\'s camp', background: 'field', characters: ['David', 'King Saul'], narration: 'A young shepherd named David brought food to his brothers. He heard the giant, but he was not afraid, because he trusted God.', lines: [{ who: 'David', text: 'The LORD saved me from the lion and the bear. He will save me from this Philistine.' }, { who: 'King Saul', text: 'Go, and the LORD be with thee.' }] },
      { setting: 'By the brook', background: 'river', characters: ['David'], narration: 'David did not wear the king\'s heavy armour. He took his shepherd\'s staff and his sling, and chose five smooth stones out of the brook.', lines: [{ who: 'David', text: 'I will go in the name of the LORD.' }] },
      { setting: 'The battle', background: 'desert', characters: ['David', 'Goliath'], narration: 'Goliath laughed at the boy. But David ran toward him, put a stone in his sling and let it fly. The stone struck the giant\'s forehead, and Goliath fell down to the ground!', lines: [{ who: 'Goliath', text: 'Am I a dog, that thou comest to me with staves?' }, { who: 'David', text: 'The battle is the LORD\'s!' }] },
    ],
    quiz: [
      { q: 'What did David use to defeat Goliath?', choices: ['A sword', 'A sling and a stone', 'A bow and arrow', 'The king\'s armour'], answer: 1 },
      { q: 'Why was David not afraid?', choices: ['He was bigger than Goliath', 'He trusted God', 'He had a big army', 'Goliath was asleep'], answer: 1 },
      { q: 'How many smooth stones did David choose?', choices: ['One', 'Three', 'Five', 'Ten'], answer: 2 },
    ],
  },
  {
    id: 'noah', title: 'Noah and the Ark', ref: 'Genesis 6-9', moral: 'God keeps His promises, and obeying Him keeps us safe.',
    scenes: [
      { setting: 'Noah\'s home', background: 'field', characters: ['Noah', 'God'], narration: 'Long ago, people everywhere had turned away from God. But Noah loved God and obeyed Him. God told Noah that a great flood was coming.', lines: [{ who: 'God', text: 'Make thee an ark of gopher wood.' }, { who: 'Noah', text: 'I will do all that the LORD commands.' }] },
      { setting: 'Building the ark', background: 'field', characters: ['Noah', 'Neighbor', 'Lion', 'Sheep'], narration: 'Noah and his sons built a huge boat. Then the animals came, two by two: lions, sheep, birds and many more.', lines: [{ who: 'Neighbor', text: 'Why are you building a boat on dry land?' }, { who: 'Noah', text: 'Because God said a flood is coming. Come and listen to Him!' }] },
      { setting: 'The flood', background: 'storm', characters: ['Noah'], narration: 'God shut the door. It rained forty days and forty nights, and the ark floated safely on top of the water.', lines: [{ who: 'Noah', text: 'God is keeping us safe inside the ark.' }] },
      { setting: 'The rainbow', background: 'sky', characters: ['Noah', 'Dove', 'God'], narration: 'When the water went down, Noah sent out a dove. It came back with an olive leaf! Noah\'s family stepped out and thanked God, and God put a rainbow in the sky.', lines: [{ who: 'God', text: 'I do set my bow in the cloud, for a token of a covenant.' }, { who: 'Noah', text: 'Thank you, LORD, for keeping your promise!' }] },
    ],
    quiz: [
      { q: 'What did God tell Noah to build?', choices: ['A house', 'A tower', 'An ark', 'A temple'], answer: 2 },
      { q: 'How long did it rain?', choices: ['7 days', '40 days and 40 nights', 'One year', '3 days'], answer: 1 },
      { q: 'What did God put in the sky as a promise?', choices: ['A star', 'A rainbow', 'The moon', 'A cloud'], answer: 1 },
    ],
  },
  {
    id: 'jonah', title: 'Jonah and the Great Fish', ref: 'Jonah 1-3', moral: 'It is best to obey God the first time, and God gives second chances.',
    scenes: [
      { setting: 'The harbour', background: 'city', characters: ['God', 'Jonah'], narration: 'God told Jonah to go to the great city of Nineveh and warn the people to turn from their wickedness. But Jonah ran the other way and got on a ship.', lines: [{ who: 'God', text: 'Arise, go to Nineveh, that great city, and cry against it.' }, { who: 'Jonah', text: 'I don\'t want to go! I will sail far away.' }] },
      { setting: 'On the ship', background: 'storm', characters: ['Jonah', 'Sailor'], narration: 'A great storm came, and the sailors were afraid. Jonah knew the storm came because he ran from God.', lines: [{ who: 'Sailor', text: 'What shall we do? The ship is going to break!' }, { who: 'Jonah', text: 'Throw me into the sea, and the sea will be calm.' }] },
      { setting: 'Inside the great fish', background: 'sea', characters: ['Jonah', 'Great Fish'], narration: 'The sailors threw Jonah into the sea, and the sea became calm. God sent a great fish to swallow Jonah. For three days and three nights, Jonah prayed inside the fish.', lines: [{ who: 'Jonah', text: 'I cried by reason of mine affliction unto the LORD, and he heard me.' }] },
      { setting: 'Nineveh', background: 'city', characters: ['Jonah', 'King of Nineveh'], narration: 'The fish spat Jonah out onto dry land. This time Jonah obeyed and went to Nineveh. The people listened, turned from their sin, and God forgave them.', lines: [{ who: 'Jonah', text: 'Turn back to God!' }, { who: 'King of Nineveh', text: 'Let every one turn from his evil way.' }] },
    ],
    quiz: [
      { q: 'Where did God tell Jonah to go?', choices: ['Jerusalem', 'Nineveh', 'Egypt', 'Rome'], answer: 1 },
      { q: 'What swallowed Jonah?', choices: ['A whale-sized lion', 'A great fish', 'A sea serpent', 'A storm cloud'], answer: 1 },
      { q: 'What did Jonah do inside the fish?', choices: ['He slept', 'He prayed', 'He sang songs', 'He swam'], answer: 1 },
    ],
  },
  {
    id: 'samaritan', title: 'The Good Samaritan', ref: 'Luke 10:25-37', moral: 'A good neighbour shows kindness to everyone, even people who are different from us.',
    scenes: [
      { setting: 'Jesus teaching', background: 'desert', characters: ['Jesus', 'Lawyer'], narration: 'A man who knew the law asked Jesus a question. So Jesus told him a story.', lines: [{ who: 'Lawyer', text: 'And who is my neighbour?' }, { who: 'Jesus', text: 'A certain man went down from Jerusalem to Jericho...' }] },
      { setting: 'The road to Jericho', background: 'desert', characters: ['Traveler', 'Priest', 'Levite'], narration: 'Robbers hurt the traveler and left him by the road. A priest came by, but passed on the other side. Then a Levite came, and he passed by too.', lines: [{ who: 'Traveler', text: 'Help me, please!' }, { who: 'Priest', text: 'I am too busy today.' }] },
      { setting: 'Kindness on the road', background: 'field', characters: ['Samaritan', 'Traveler', 'Donkey'], narration: 'Then a Samaritan came by. Many people thought Samaritans and Jews were enemies. But he stopped, bandaged the man\'s wounds, and put him on his own donkey.', lines: [{ who: 'Samaritan', text: 'Do not be afraid. I will take care of you.' }] },
      { setting: 'The inn', background: 'city', characters: ['Samaritan', 'Innkeeper', 'Jesus'], narration: 'He took the man to an inn and paid the innkeeper to look after him.', lines: [{ who: 'Samaritan', text: 'Take care of him, and whatsoever thou spendest more, I will repay thee.' }, { who: 'Jesus', text: 'Go, and do thou likewise.' }] },
    ],
    quiz: [
      { q: 'Who stopped to help the hurt man?', choices: ['The priest', 'The Levite', 'The Samaritan', 'The robbers'], answer: 2 },
      { q: 'What question did the man ask Jesus?', choices: ['Where is heaven?', 'Who is my neighbour?', 'When will you come back?', 'What should I eat?'], answer: 1 },
      { q: 'What did Jesus say at the end?', choices: ['Go, and do thou likewise', 'Stay at home', 'Be afraid', 'Forget about it'], answer: 0 },
    ],
  },
];
// In the order of the Bible
const ORDER = ['creation', 'noah', 'joseph', 'moses', 'samuel', 'david', 'esther', 'daniel', 'jonah', 'nativity', 'storm', 'loaves', 'samaritan', 'lostson', 'zacchaeus', 'easter'];
export const STORIES = [...FIRST_STORIES, ...MORE_STORIES].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
