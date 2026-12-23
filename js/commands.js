// Hands-free voice commands: "open Bible", "open the Bible to John 3:16", "go home", "play music", "stop music",
// "read it to me", "next chapter", "open prayer wall", and more.
import { S, emit, setPref, local } from './state.js';
import { findRefs, parseRef, refHash, normalize } from './refparser.js';
import { toast, buzz } from './ui.js';
import * as music from './music.js';
import { stopSpeaking } from './tts.js';

const PAGES = [
  [/\b(prayer wall|prayer requests?)\b/, '#/prayer', 'Prayer Wall'], [/\b(prayer room|journal|prayer journal)\b/, '#/journal', 'Prayer Room'],
  [/\b(meditation|meditate)\b/, '#/meditation', 'Meditation Room'], [/\b(games?|kids|trivia)\b/, '#/games', 'Game Center'],
  [/\b(youth|youth pastor|lessons?)\b/, '#/youth', 'Youth Center'], [/\b(sermons?|sermon builder)\b/, '#/sermon', 'Sermon Builder'],
  [/\b(settings|preferences)\b/, '#/settings', 'Settings'], [/\b(library|books)\b/, '#/library', 'Library'], [/\b(study|ai study|assistant)\b/, '#/study', 'AI Study'],
  [/\b(audio|audio bible|listen)\b/, '#/audio', 'Audio Bible'], [/\b(visual|timeline|character map)\b/, '#/visual', 'Visual Study'],
  [/\b(live|live church|live service|captions?)\b/, '#/live', 'Live Church'], [/\b(reading plans?|plans?|devotionals?|grow)\b/, '#/grow', 'Grow'],
  [/\b(calendar|events|church news|announcements)\b/, '#/events?tab=Church%20events', 'Church Events'], [/\b(event studio|prayer breakfast|programs?)\b/, '#/events', 'Event Studio'],
  [/\b(share)\b/, '#/share', 'Share'], [/\b(serve)\b/, '#/serve', 'Serve'], [/\b(enoch)\b/, '#/canon/enoch/1', 'Book of Enoch'],
];

export const COMMAND_PHRASES = ['open bible', 'open the bible', 'open my bible', 'go home', 'play music', 'stop music', 'pause music', 'next song', 'read it to me',
  'read aloud', 'stop reading', 'keep reading', 'next chapter', 'previous chapter', 'play audio bible', 'open prayer wall', 'open journal', 'open games', 'open live church', 'open settings', 'open library',
  'open study', 'search for', 'search the bible for', 'open audio bible', 'open meditation', 'open youth', 'open sermons', 'open calendar', 'stop listening'];

function go(hash, said) {
  if (location.hash !== hash) location.hash = hash;
  if (said) toast(said, 'ok', 2200);
  buzz(40);
}

function lastSpot() { return local.get('lastBible', null); }

// Start reading once the page that was just asked for is open.
export function readSoon(r) { setTimeout(() => emit('voice', { cmd: 'read', from: r?.from || 0, to: r?.to || r?.from || 0 }), 1200); }

// While the app is reading aloud it could hear itself, so then it only reacts to these short commands.
export const isReadingCommand = (raw) => /^(please )?(stop|pause|stop reading|pause reading|stop talking|next chapter|previous chapter|stop music|stop the music)( please)?$/.test(normalize(raw).trim());

// Returns true when the text was a command and it was carried out.
export function handleCommand(raw) {
  const t = normalize(raw).trim().replace(/^(hey |ok |okay )?(smart bible|bible app)[, ]*/, '').replace(/\bplease\b/g, '').replace(/\s+/g, ' ').trim();
  if (!t || t.split(' ').length > 14) return false;

  // music
  if (/^(play|start|turn on|resume) (the )?(music|song|songs)\b/.test(t) || t === 'music on') { music.play(); toast('Playing gospel music.', 'ok', 2000); return true; }
  if (/^(stop|pause|turn off|end|mute) (the )?(music|song|songs)\b/.test(t) || t === 'music off' || t === 'quiet') { music.pause(); toast('Music stopped.', 'ok', 2000); return true; }
  if (/^(next|skip) (song|track)\b/.test(t)) { music.next(); return true; }
  if (/^(music )?(louder|turn it up)\b/.test(t)) { music.setVolume((S.prefs.musicVolume || 0.3) + 0.12); return true; }
  if (/^(music )?(softer|quieter|turn it down)\b/.test(t)) { music.setVolume((S.prefs.musicVolume || 0.3) - 0.12); return true; }

  // reading aloud
  if (/^(stop|pause)( (reading|talking|speaking|the bible|the reading))?$/.test(t)) { stopSpeaking(); emit('voice', { cmd: 'stop' }); return true; }
  if (/^(read|read it|read this|read the chapter|read this chapter)( to me| aloud| out loud)?$/.test(t) || /^(keep|continue|resume) reading$/.test(t) || t === 'read aloud') { emit('voice', { cmd: 'read' }); return true; }
  if (/^(next|go to the next) chapter$/.test(t)) { emit('voice', { cmd: 'next' }); return true; }
  if (/^(previous|go back a|last) chapter$/.test(t)) { emit('voice', { cmd: 'prev' }); return true; }

  // listening itself
  if (/^stop listening\b/.test(t)) { setPref('handsFree', false); emit('handsfree'); toast('Hands-free listening is off. Turn it on again in Settings.', '', 4000); return true; }

  // find words: "search for living water", "search the Bible for faith", "find verses about hope"
  const plain = String(raw).toLowerCase().replace(/[.,!?]+$/, '').trim();
  const look = plain.match(/^(?:please )?(?:search|look)(?: (?:in )?(?:the |my )?(?:bible|scriptures?))? for (?:the )?(?:words? |phrase |verses? (?:about|with|on) )?(.{2,80})$/) || plain.match(/^(?:please )?find (?:me )?(?:the |all )?(?:words?|phrase|verses? (?:about|with|on)) (.{2,80})$/);
  if (look && !parseRef(look[1])) { go(`#/search?q=${encodeURIComponent(look[1])}`, `Looking for “${look[1]}”`); return true; }

  // open the Bible (optionally to a passage)
  const aloud = /^(read|play|listen to|let me hear|hear)\b/.test(t);
  const opener = aloud || /^(open|show|bring up|pull up|go to|turn to|take me to|let's read|lets read|find)\b/.test(t);
  const bibleWord = /\b(bible|bibles|scripture|word)\b/.test(t);
  const refs = findRefs(t);
  if (refs.length && (opener || bibleWord || refs[0].strong)) { const r = refs[0]; go(refHash(r), `Opening ${r.label}`); if (aloud) readSoon(r); return true; }
  if (/^(play|listen to|hear) (the |my )?(audio )?bible$/.test(t)) { go('#/audio', 'Playing the Audio Bible'); readSoon(); return true; }
  if (opener && bibleWord && !/\b(wall|study|game|games|audio)\b/.test(t)) {
    const spot = lastSpot();
    go(spot ? spot.hash : '#/bible', 'Opening your Bible');
    return true;
  }
  if (/^(open|go to|show|take me to)? ?(the )?(home|home screen|main screen|start)$/.test(t) || t === 'go home') { go('#/home', 'Home'); return true; }
  if (opener) {
    for (const [re, hash, name] of PAGES) if (re.test(t)) { go(hash, `Opening ${name}`); return true; }
    const r = parseRef(t.replace(/^(open|show|go to|turn to|take me to|read|play|listen to|hear|find) (the )?(book of )?/, ''));
    if (r) { go(refHash(r), `Opening ${r.label}`); if (aloud) readSoon(r); return true; }
  }
  return false;
}
