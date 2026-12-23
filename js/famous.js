// The names people give to well-known Bible stories, and where each one stands.
import { parseCode } from './refparser.js';
const LIST = String.raw`tower of babel|babel ~ GEN 11:1-9 ~ The Tower of Babel
cain (?:and|&) abel|cain.*abel|abel.*cain ~ GEN 4:1-16 ~ Cain and Abel
noah'?s ark|the flood|great flood ~ GEN 6:9-22 ~ Noah and the Ark
hagar ~ GEN 21:8-21 ~ God Hears Hagar’s Son
sacrifice of isaac|(?:offer|sacrific)\w* (?:up )?isaac ~ GEN 22:1-14 ~ God Will Provide
isaac and rebek|wife for isaac ~ GEN 24:10-27 ~ A Wife for Isaac
jacob'?s ladder|stairway to heaven ~ GEN 28:10-22 ~ Jacob’s Ladder
jacob.*wrestl|wrestl.*(?:jacob|god|angel) ~ GEN 32:22-32 ~ Jacob Wrestles with God
esau.*(?:birthright|stew|soup)|birthright ~ GEN 25:19-34 ~ Esau Sells His Birthright
coat of many colou?rs|joseph'?s coat ~ GEN 37:1-28 ~ Joseph’s Coat and His Dreams
baby moses|moses in the (?:basket|bulrushes|river)|bulrushes ~ EXO 2:1-10 ~ Baby Moses in the Basket
burning bush ~ EXO 3:1-14 ~ Moses and the Burning Bush
(?:ten )?plagues? ~ EXO 7:14-25 ~ The First Plague on Egypt
passover ~ EXO 12:1-14 ~ The First Passover
red sea|part(?:ed|ing|s)? the sea|crossing the sea ~ EXO 14:10-31 ~ Through the Red Sea
manna|bread from heaven ~ EXO 16:11-31 ~ Manna from Heaven
water from (?:the|a) rock|struck the rock ~ EXO 17:1-7 ~ Water from the Rock
golden calf ~ EXO 32:1-14 ~ The Golden Calf
twelve spies|12 spies|spies.*(?:canaan|land)|giants in the land ~ NUM 13:17-33 ~ The Twelve Spies
bronze serpent|brass serpent|serpent on (?:a|the) pole ~ NUM 21:4-9 ~ The Bronze Serpent
balaam|talking donkey ~ NUM 22:21-35 ~ Balaam’s Donkey
cross(?:ed|ing|es)? the jordan ~ JOS 3:7-17 ~ Crossing the Jordan
sun (?:stood|stand|stands) still ~ JOS 10:6-14 ~ The Sun Stands Still
gideon'?s fleece|the fleece ~ JDG 6:36-40 ~ Gideon and the Fleece
samson and delilah|samson.*(?:hair|delilah)|delilah ~ JDG 16:4-22 ~ Samson and Delilah
boaz ~ RUT 2:1-16 ~ Ruth in the Field of Boaz
hannah ~ 1SA 1:9-20 ~ Hannah’s Prayer
david.*anoint|anoint\w* (?:of )?david|samuel anoints ~ 1SA 16:1-13 ~ David Is Anointed
david.*(?:cave|spare)|spare\w* saul ~ 1SA 24:1-15 ~ David Spares Saul
abigail ~ 1SA 25:14-35 ~ Abigail Makes Peace
mephibosheth ~ 2SA 9:1-13 ~ A Place at the King’s Table
nathan.*david|thou art the man|you are the man ~ 2SA 12:1-13 ~ Nathan Speaks the Truth to David
two mothers|cut the baby|baby in half|solomon.*baby ~ 1KI 3:16-28 ~ Solomon and the Two Mothers
queen of sheba ~ 1KI 10:1-10 ~ The Queen of Sheba
elijah.*ravens?|fed by ravens ~ 1KI 17:1-7 ~ Elijah and the Ravens
widow of zarephath|widow.*flour|flour.*widow ~ 1KI 17:8-16 ~ The Widow of Zarephath
still small voice|elijah.*(?:cave|horeb) ~ 1KI 19:9-18 ~ The Still Small Voice
naboth ~ 1KI 21:1-16 ~ Naboth’s Vineyard
chariot of fire|elijah.*(?:whirlwind|taken up) ~ 2KI 2:1-12 ~ Elijah and the Chariot of Fire
widow'?s oil|jars? of oil ~ 2KI 4:1-7 ~ The Widow’s Oil
shunammite|shunem ~ 2KI 4:18-37 ~ The Shunammite’s Son
naaman ~ 2KI 5:1-14 ~ Naaman Is Healed
floating ax|ax(?:e)? ?head ~ 2KI 6:1-7 ~ The Axe Head That Floated
josiah ~ 2KI 22:8-20 ~ Josiah and the Lost Book
dry bones ~ EZK 37:1-14 ~ The Valley of Dry Bones
here am i|isaiah'?s (?:vision|call)|seraphim ~ ISA 6:1-8 ~ Isaiah Sees the Lord
potter|clay ~ JER 18:1-6 ~ The Potter and the Clay
writing on the wall|handwriting ~ DAN 5:1-17 ~ The Writing on the Wall
fiery furnace|three hebrew (?:boys|men)|shadrach ~ DAN 3:13-28 ~ Three Friends in the Fire
lion'?s?'? den|daniel.*lions? ~ DAN 6:10-23 ~ Daniel in the Lions’ Den
jonah.*(?:whale|fish)|whale ~ JON 1:1-17 ~ Jonah and the Great Fish
annunciation|gabriel.*mary|mary.*(?:gabriel|angel) ~ LUK 1:26-38 ~ Gabriel Visits Mary
zacharias|zechariah.*(?:gabriel|angel|speechless) ~ LUK 1:5-25 ~ Zacharias and the Angel
wise men|magi|star of bethlehem|three kings ~ MAT 2:1-12 ~ The Wise Men
shepherds.*(?:angel|field|manger)|no room (?:in|at) the inn|manger|nativity|birth of jesus|jesus is born ~ LUK 2:1-20 ~ Jesus Is Born
(?:flight|flee|fled|escape).*egypt ~ MAT 2:13-23 ~ The Escape to Egypt
jesus.*(?:temple|twelve years|boy|child).*(?:temple|teachers)|boy jesus ~ LUK 2:41-52 ~ The Boy Jesus in the Temple
temptation of (?:jesus|christ)|jesus.*tempted|tempted.*(?:wilderness|desert) ~ MAT 4:1-11 ~ Jesus Is Tempted
catch of fish|full nets?|fishers of men ~ LUK 5:1-11 ~ The Great Catch of Fish
wedding (?:at|in|of) cana|water (?:in)?to wine|cana ~ JHN 2:1-11 ~ The Wedding at Cana
woman at the well|samaritan woman|living water ~ JHN 4:4-30 ~ The Woman at the Well
woman (?:caught|taken) in adultery|first stone ~ JHN 8:1-11 ~ The Woman and the First Stone
centurion ~ MAT 8:5-13 ~ The Centurion’s Faith
widow of nain|nain ~ LUK 7:11-17 ~ The Widow of Nain
jairus ~ MRK 5:21-43 ~ Jairus’ Daughter
issue of blood|hem of (?:his|the) garment|touched (?:his|the) (?:garment|robe|hem) ~ MRK 5:25-34 ~ The Woman Who Touched His Garment
legion|gadarene|swine|herd of pigs ~ MRK 5:1-20 ~ The Man Called Legion
ten lepers|10 lepers|one leper ~ LUK 17:11-19 ~ The Ten Lepers
bartim(?:a)?eus ~ MRK 10:46-52 ~ Blind Bartimaeus
born blind|mud on (?:his|the) eyes ~ JHN 9:1-12 ~ The Man Born Blind
pool of bethesda|bethesda ~ JHN 5:1-15 ~ The Pool of Bethesda
walk\w* on (?:the )?water ~ MAT 14:22-33 ~ Walking on the Water
(?:calm|still|quiet)\w* the storm|jesus.*storm ~ MRK 4:35-41 ~ Jesus Calms the Storm
five thousand|5,?000|loaves ~ JHN 6:1-14 ~ Five Loaves and Two Fish
transfigur ~ MAT 17:1-9 ~ The Transfiguration
(?:jesus|children).*(?:little )?children|suffer (?:the )?little ~ MRK 10:13-16 ~ Jesus and the Children
mary and martha|martha and mary|martha ~ LUK 10:38-42 ~ Mary and Martha
good samaritan ~ LUK 10:25-37 ~ The Good Samaritan
lost sheep|ninety.?nine|99 sheep ~ LUK 15:1-7 ~ The Lost Sheep
lost coin ~ LUK 15:8-10 ~ The Lost Coin
prodigal|lost son ~ LUK 15:11-32 ~ The Lost Son
ten virgins|10 virgins|wise and foolish virgins ~ MAT 25:1-13 ~ The Ten Virgins
parable of the talents|the talents ~ MAT 25:14-30 ~ The Talents
sheep and (?:the )?goats ~ MAT 25:31-46 ~ The Sheep and the Goats
rich fool|bigger barns ~ LUK 12:13-21 ~ The Rich Fool
rich man and lazarus ~ LUK 16:19-31 ~ The Rich Man and Lazarus
unforgiving servant|seventy times seven ~ MAT 18:21-35 ~ The Unforgiving Servant
pharisee and (?:the )?(?:publican|tax collector) ~ LUK 18:9-14 ~ The Pharisee and the Publican
widow'?s mites?|two mites|two coins ~ MRK 12:41-44 ~ The Widow’s Mite
(?:house|built) (?:up)?on (?:the|a) (?:rock|sand)|wise (?:man|builder) ~ MAT 7:24-27 ~ The House on the Rock
mustard seed ~ MAT 13:31-32 ~ The Mustard Seed
parable of the sower|four soils|the sower ~ MAT 13:1-23 ~ The Sower
rich young ruler|camel.*needle|eye of (?:a|the) needle ~ MRK 10:17-27 ~ The Rich Young Ruler
raising of lazarus|lazarus.*(?:dead|tomb|grave|rais)|rais\w* lazarus|lazarus come forth ~ JHN 11:17-44 ~ Lazarus, Come Forth
triumphal entry|palm sunday|hosanna ~ MAT 21:1-11 ~ Palm Sunday
cleans\w* (?:of )?the temple|money ?changers|turned? over the tables ~ MAT 21:12-17 ~ Jesus Cleanses the Temple
alabaster ~ MAT 26:6-13 ~ The Alabaster Box
last supper|lord'?s supper ~ LUK 22:14-23 ~ The Last Supper
wash\w* (?:the |his |their )?(?:disciples'? )?feet ~ JHN 13:1-17 ~ Jesus Washes Their Feet
gethsemane ~ MAT 26:36-46 ~ Gethsemane
peter.*den(?:y|ies|ied)|rooster|cock crow ~ LUK 22:54-62 ~ Peter Denies Jesus
judas.*(?:betray|kiss|silver)|thirty pieces ~ MAT 26:47-56 ~ Jesus Is Betrayed
crucifixion|jesus on the cross ~ LUK 23:32-49 ~ Jesus Died for Us
empty tomb|resurrection of (?:jesus|christ)|he is risen ~ JHN 20:1-18 ~ He Is Risen!
emmaus ~ LUK 24:13-35 ~ The Road to Emmaus
doubting thomas|thomas.*doubt ~ JHN 20:24-29 ~ Thomas Believes
feed my sheep|breakfast on the (?:beach|shore) ~ JHN 21:1-17 ~ Breakfast by the Sea
ascension|ascended (?:in)?to heaven ~ ACT 1:6-11 ~ Jesus Goes Up to Heaven
pentecost|tongues of fire ~ ACT 2:1-21 ~ The Holy Spirit Comes
gate beautiful|beautiful gate|silver and gold have i none ~ ACT 3:1-10 ~ The Man at the Beautiful Gate
ananias and sapphira|sapphira ~ ACT 5:1-11 ~ Ananias and Sapphira
ethiopian ~ ACT 8:26-40 ~ Philip and the Ethiopian
damascus road|road to damascus|saul.*convert|conversion of (?:paul|saul) ~ ACT 9:1-19 ~ Saul Meets Jesus
dorcas|tabitha ~ ACT 9:36-43 ~ Dorcas Is Raised
cornelius ~ ACT 10:1-23 ~ Cornelius and the Angel
peter.*prison|rhoda ~ ACT 12:1-17 ~ An Angel Frees Peter
paul and silas|philippian jailer ~ ACT 16:22-34 ~ Singing at Midnight
eutychus ~ ACT 20:7-12 ~ The Boy Who Fell Asleep
shipwreck ~ ACT 27:13-44 ~ Paul’s Shipwreck`;
export const FAMOUS = LIST.split('\n').map((l) => { const [re, code, title] = l.split(' ~ '); return { match: new RegExp(`\\b(?:${re})`, 'i'), code, title }; });
// "the woman at the well" → { book, ch, from, to, title }. Straight and curly apostrophes both work.
export function famous(text) { const t = String(text || '').replace(/[’‘]/g, "'"), x = FAMOUS.find((f) => f.match.test(t)); return x ? { ...parseCode(x.code), title: x.title } : null; }
