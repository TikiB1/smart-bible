// The churches the app knows by itself, with no connection to anything: True Light Baptist Church, which is the home
// church, and the Salem Baptist District Association with its member churches, which can host a prayer breakfast.
// Everything here can be edited in the app. Edits are saved with the person's own things (see store.js), not here.
//
// Sources: truelightchurchbaptist.org (pastor, history, weekly services, mission, contact) with the pewsearch.com and
// churcheslist.com listings; salembaptistdistrict.org (members, moderator and contact pages), read December 2026.
// Full names, ZIP codes and phone numbers were compared with the churches' own websites and public listings; where they
// disagree, `verify` says so and the app shows that note until someone saves the church's details.
// The groups follow the street addresses; the association does not divide its members this way.
export const HOME_ID = 1;
export const SEALS = { 'true-light': 'img/churches/true-light.webp', 'salem-bda': 'img/churches/salem-bda.webp' };

export const TRUE_LIGHT = {
  name: 'True Light Baptist Church',
  short: 'True Light',
  tagline: 'A Christ-Centered Church',
  address: '7300 S. Maryland Ave.',
  city: 'Chicago', state: 'IL', zip: '60619',
  mailing: 'P.O. Box 19518, Chicago, IL 60619',
  phone: '(773) 994-1381',
  email: 'truelightchurchbaptist@gmail.com',
  website: 'truelightchurchbaptist.org',
  facebook: 'facebook.com/TLCBaptist',
  youtube: 'youtube.com/@TLCBChicago',
  pastor: 'Pastor LaRue F. Kidd',
  pastorShort: 'Pastor Kidd',
  founded: '1923',
  history: 'Organized in 1923 by baptized believers who first met above the Owl Theatre at 47th & State Street, True Light later worshiped on S. Dearborn and broadcast services by radio from 1950 to 1963 before moving to its home at 73rd Street & Maryland Avenue.',
  mission: 'Restoring our neighborhood into a brotherhood, with Jesus as the Light of the world.',
  themeVerse: { ref: 'John 1:9', text: 'That was the true Light, which lighteth every man that cometh into the world.' },
  homeVerse: { ref: 'Matthew 28:19-20', text: 'Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost: teaching them to observe all things whatsoever I have commanded you: and, lo, I am with you alway, even unto the end of the world. Amen.' },
  services: [
    { day: 'Sunday', time: '9:30 AM', name: 'Morning Worship' },
    { day: 'Sunday', time: '1:00 PM', name: 'Church School of the Bible' },
    { day: 'Wednesday', time: '10:00 AM', name: 'Mission Bible Study' },
    { day: 'Wednesday', time: '6:30 PM', name: 'Teachers Bible Study' },
  ],
  venue: 'Fellowship Hall',
  colors: { primary: '#4b1d7a', accent: '#c9a227', ink: '#1d1230' },
  landmark: 'Corner of 73rd Street & Maryland Avenue, near the Cottage Grove & 73rd CTA bus stop',
};

const SALEM = {
  dir: 'salem-bda', group: 'association',
  name: 'Salem Baptist District Association', short: 'Salem District',
  tagline: 'A district moving in a more excellent way',
  address: '', city: 'Chicago', state: 'IL', zip: '60619', mailing: 'P.O. Box 19518, Chicago, IL 60619',
  phone: '(773) 994-1381', email: 'sbdageneralsec@gmail.com', website: 'salembaptistdistrict.org', facebook: 'facebook.com/SalemDistrictChicago',
  pastor: 'Rev. Dr. LaRue F. Kidd', pastorShort: 'Dr. Kidd', leaderTitle: 'Moderator', founded: '1946',
  history: 'Began in the spring of 1946, when ministers from the Bethlehem Baptist District Association met at Monumental Baptist Church of Chicago.',
  mission: 'Many members, one body: working together, advancing God\'s kingdom.',
  services: [], colors: { primary: '#17223d', accent: '#93a0b9', ink: '#17223d' },
};

const phone = (p) => p.replace(/^(\d{3})-/, '($1) ');
const church = (group, city = 'Chicago') => ([dir, name, short, address, zip, tel, pastor, website = '', verify = '']) => ({
  dir, group, name, short, address, city, state: 'IL', zip, phone: phone(tel), pastor, website, ...(verify ? { verify } : {}),
  services: [], colors: { primary: '#1f2f55', accent: '#c9a227', ink: '#141b2d' },
});

const SOUTH = [
  ['antioch-south', 'Antioch Missionary Baptist Church South', 'Antioch South', '6953 S. Stewart Ave.', '60621', '773-994-5710', 'Dr. Carsie E. Barnes III'],
  ['christian-hope', 'Christian Hope Missionary Baptist Church', 'Christian Hope', '7559 S. Aberdeen St.', '60620', '773-723-0796', 'Rev. Tyrone Baity', '', 'The association lists ZIP code 60622. Another listing for this address gives 60620, which is used here.'],
  ['emmanuel', 'Emmanuel Baptist Church', 'Emmanuel', '8301 S. Damen Ave.', '60620', '773-239-6828', 'Dr. Eddie Williams III'],
  ['evening-star', 'Evening Star Missionary Baptist Church', 'Evening Star', '4235 S. Cottage Grove Ave.', '60653', '773-924-5574', 'Rev. Anthony Dumas'],
  ['first-mt-calvary', 'First Mt. Calvary Baptist Church', 'First Mt. Calvary', '6111 S. Kenwood Ave.', '60637', '773-363-6475', 'Dr. Robert Cain', '', 'The association lists only “First Mt. Calvary”. Confirm the full church name.'],
  ['first-new-bethlehem', 'First New Bethlehem Baptist Church', 'First New Bethlehem', '325-27 E. 69th St.', '60637', '773-488-6053', 'Rev. Rickey Kendrick'],
  ['first-unity', 'First Unity Missionary Baptist Church', 'First Unity', '5129 S. Indiana Ave.', '60615', '773-285-1060', 'Rev. James C. Boyd'],
  ['free-salvation', 'Free Salvation Baptist Church', 'Free Salvation', '7549 S. Phillips Ave.', '60649', '773-731-4036', 'Rev. Victor Phillips', '', 'The association lists only “Free Salvation”. Confirm the full church name.'],
  ['good-hope', 'Good Hope Baptist Church', 'Good Hope', '7101 S. Union Ave.', '60621', '773-488-4900', 'Rev. Micheal A. Bruce', '', 'The association spells the pastor\'s first name “Micheal”. Confirm the spelling.'],
  ['greater-lily', 'Greater Lily Missionary Baptist Church', 'Greater Lily', '4823 S. Princeton Ave.', '60609', '773-268-5996', 'Rev. Alonzo Batts'],
  ['greater-mt-pleasant', 'Greater Mt. Pleasant Missionary Baptist Church', 'Greater Mt. Pleasant', '2100 E. 83rd St.', '60617', '773-721-7905', 'Dr. Derrick P. Garth', 'gmpmbc.com'],
  ['greater-shiloh', 'Greater Shiloh Missionary Baptist Church', 'Greater Shiloh', '5115 S. State St.', '60609', '773-538-1917', 'Rev. Jessie Lee'],
  ['kendrick-memorial', 'Kendrick Memorial Missionary Baptist Church', 'Kendrick Memorial', '1107 W. 79th St.', '60620', '773-873-9200', 'Rev. Stanley J. Miller'],
  ['logos', 'Logos Baptist Assembly', 'Logos', '10833 S. Halsted St.', '60628', '773-779-9373', 'Dr. Donald L. Parson'],
  ['mt-pisgah', 'Mt. Pisgah Missionary Baptist Church', 'Mt. Pisgah', '4622 S. King Dr.', '60653', '773-343-0070', 'Rev. E. F. Ledbetter III'],
  ['new-covenant', 'New Covenant Missionary Baptist Church', 'New Covenant', '754 E. 77th St.', '60619', '773-846-3700', 'Rev. Stephen J. Thurston II'],
  ['prince-of-peace-2', 'Prince of Peace Baptist Church No. 2', 'Prince of Peace No. 2', '6751 S. Ashland Ave.', '60636', '773-456-3290', '', '', 'The association lists only “Prince of Peace No. 2” and no pastor. Confirm the full church name and add the pastor.'],
  ['providence', 'Providence Missionary Baptist Church', 'Providence', '8401 S. Ashland Ave.', '60620', '773-238-5831', 'Dr. William H. Foster Jr.'],
  ['restoration', 'Restoration Baptist Church', 'Restoration', '8758 S. Peoria St.', '60620', '773-783-7378', 'Dr. Michael Bonds', '', 'Another listing shows a different church at this address, with ZIP code 60620 instead of the association\'s 60636. Confirm the address.'],
  ['shiloh', 'Shiloh Baptist Church', 'Shiloh', '10540 S. Halsted St.', '60628', '773-779-4990', 'Rev. Floyd Wilkerson'],
  ['soul-reviving', 'Soul Reviving Missionary Baptist Church', 'Soul Reviving', '9537 S. Perry Ave.', '60628', '773-995-1087', 'Rev. Larry Linder'],
  ['spirit-redeemed', 'Spirit Redeemed Baptist Church of Chicago', 'Spirit Redeemed', '6615 S. Ashland Ave.', '60636', '773-737-3500', 'Bishop Daniel J. Garrett', 'spiritredeemedchicago.org', 'The association lists the phone as 773-757-3500. The church\'s own website gives 773-737-3500, which is used here.'],
  ['st-luke', 'St. Luke Baptist Church', 'St. Luke', '7262 S. Coles Ave.', '60649', '773-768-8423', 'Rev. Scott Onqué'],
  ['st-titus-one', 'St. Titus One Missionary Baptist Church', 'St. Titus One', '12257 S. Emerald Ave.', '60628', '773-785-5530', 'Rev. Michael A. Jones I', 'sttitusone.com'],
  ['travelers-rest', 'Travelers Rest Baptist Church', 'Travelers Rest', '6008 S. California Ave.', '60629', '773-863-8722', 'Rev. Cletis D. Seal', '', 'Another listing with the same phone number gives the address as 6003 S. California Ave. Confirm the address.'],
  ['true-fellowship', 'True Fellowship Baptist Church', 'True Fellowship', '9556 S. King Dr.', '60628', '773-785-9710', 'Rev. Terrence L. Brown'],
  ['union-tabernacle', 'Union Tabernacle Baptist Church', 'Union Tabernacle', '6623 S. Stewart Ave.', '60621', '773-891-4451', 'Rev. Walter Carter III'],
];

const WEST = [
  ['bethlehem-unity', 'Bethlehem Unity Missionary Baptist Church', 'Bethlehem Unity', '5655 W. Madison St.', '60644', '773-287-1393', 'Rev. Bill Evans Sr.', 'bumbc.org'],
  ['christ-disciples', 'Christ Disciples Baptist Church', 'Christ Disciples', '1321 S. Paulina St.', '60608', '312-600-9826', 'Rev. Johner T. Wilson III', 'christdiscipleschurch.org', 'This is the Worship Center address from the church\'s website. The association lists its offices at 837 S. Western Ave., Suite A.'],
  ['christ-tabernacle', 'Christ Tabernacle Missionary Baptist Church', 'Christ Tabernacle', '854 N. Central Ave.', '60651', '773-921-2554', 'Rev. Scottie Williams'],
  ['covenant-chapel', 'Covenant Chapel', 'Covenant Chapel', '4629 W. Washington Blvd.', '60644', '773-378-0566', 'Dr. Charles E. Gordon', '', 'The association lists only “Covenant Chapel”. Confirm the full church name.'],
  ['friendship', 'Friendship Baptist Church of Chicago', 'Friendship', '5200 W. Jackson Blvd.', '60644', '773-378-6600', 'Dr. Reginald E. Bachus', 'fbcchicago.org'],
  ['greater-mt-sinai', 'Greater Mt. Sinai Baptist Church', 'Greater Mt. Sinai', '1423 W. Washburne Ave.', '60608', '773-226-4790', 'Rev. Paris Cole'],
  ['greater-rock', 'Greater Rock Missionary Baptist Church', 'Greater Rock', '718 S. Independence Blvd.', '60624', '773-722-7791', 'Rev. Dr. Floyd D. James Sr.', '', 'Another listing gives the phone as 773-722-7701. Confirm the number.'],
  ['new-macedonia', 'New Macedonia Missionary Baptist Church', 'New Macedonia', '1519 S. Homan Ave.', '60623', '773-521-6723', 'Rev. George H. Bowen'],
  ['new-st-john', 'New St. John Baptist Church', 'New St. John', '1230 S. Millard Ave.', '60623', '773-910-8346', 'Rev. Tyrone Wright'],
  ['new-zion', 'New Zion Missionary Baptist Church', 'New Zion', '1252 S. Wolcott Ave.', '60608', '312-733-1262', '', '', 'The association shows no pastor for this church. Add the pastor\'s name.'],
  ['new-zion-city', 'New Zion City Missionary Baptist Church', 'New Zion City', '5105 W. Ferdinand St.', '60644', '773-261-0106', 'Rev. Willie Runnels'],
  ['st-joseph', 'St. Joseph Baptist Church', 'St. Joseph', '2901 W. Monroe St.', '60612', '773-722-2002', '', '', 'The association shows no pastor for this church. Add the pastor\'s name.'],
  ['st-michael', 'St. Michael Baptist Church', 'St. Michael', '4106 W. Monroe St.', '60624', '773-826-8554', 'Rev. Paul Sims'],
  ['trinity-community', 'Trinity Community Church', 'Trinity Community', '1210 N. Waller Ave.', '60651', '773-379-4911', 'Dr. Timothy Williams'],
  ['unity-fellowship', 'Unity Fellowship Baptist Church', 'Unity Fellowship', '211 N. Cicero Ave.', '60644', '773-287-0267', 'Rev. T. H. McFarland Jr.'],
];

const SUBURBS = [
  ['Lansing', ['flesh-becoming-word', 'Flesh Becoming Word Baptist Church', 'Flesh Becoming Word', '18423 S. Stony Island Ave.', '60438', '630-362-3209', 'Rev. William Jenkins Jr.']],
  ['Robbins', ['great-hope', 'Great Hope Baptist Church', 'Great Hope', '13617 S. Lawndale Ave.', '60472', '708-389-4191', 'Rev. Donald Cook Sr.']],
  ['Maywood', ['proviso', 'Proviso Baptist Church', 'Proviso', '1116 S. 5th Ave.', '60153', '773-331-5998', 'Rev. John Harrell']],
  ['Maywood', ['rock-of-ages', 'Rock of Ages Baptist Church', 'Rock of Ages', '1309 Madison St.', '60153', '708-344-0704', 'Rev. Dr. Marvin E. Wiley', 'rockofagesbc.org', 'The association lists 1409 Madison St. The Village of Maywood lists 1309, which is used here.']],
  ['Evergreen Park', ['truevine', 'TrueVine Missionary Baptist Church', 'TrueVine', '8859 S. Francisco Ave.', '60805', '773-488-0900', 'Rev. Texie McKinney III', 'tvmbc.org']],
];

// Each church keeps the same number forever, worked out from its short key, so saved events always find their host again.
const numberOf = (key) => { let h = 0x811c9dc5; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return 1000 + h; };
export const DIRECTORY = [SALEM, ...SOUTH.map(church('south')), ...WEST.map(church('west')), ...SUBURBS.map(([city, row]) => church('suburbs', city)(row))]
  .map((c) => ({ id: numberOf(c.dir), ...c }));

// Fields any church profile may carry (used to validate saved profiles).
export const CHURCH_FIELDS = ['name', 'short', 'tagline', 'address', 'city', 'state', 'zip', 'mailing', 'phone', 'email', 'website', 'facebook', 'youtube',
  'pastor', 'pastorShort', 'leaderTitle', 'founded', 'history', 'mission', 'venue', 'landmark'];

export function cleanChurch(input) {
  const out = {};
  for (const k of CHURCH_FIELDS) if (input[k] != null) out[k] = String(input[k]).slice(0, k === 'history' || k === 'mission' ? 900 : 160).trim();
  if (!out.name) throw Object.assign(new Error('Church name is required'), { status: 400 });
  const verse = (v) => v && typeof v === 'object' ? { ref: String(v.ref || '').slice(0, 60), text: String(v.text || '').slice(0, 900) } : undefined;
  out.themeVerse = verse(input.themeVerse);
  out.homeVerse = verse(input.homeVerse);
  out.services = Array.isArray(input.services) ? input.services.slice(0, 12).map(s => ({ day: String(s.day || '').slice(0, 20), time: String(s.time || '').slice(0, 20), name: String(s.name || '').slice(0, 60) })) : [];
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
  const c = input.colors || {};
  out.colors = { primary: hex(c.primary, '#4b1d7a'), accent: hex(c.accent, '#c9a227'), ink: hex(c.ink, '#1d1230') };
  return out;
}
