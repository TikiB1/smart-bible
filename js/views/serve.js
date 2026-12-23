// The Serve page from the bottom navigation: everything for ministry.
import { S } from '../state.js';
import { esc, icon } from '../ui.js';

const tile = (href, ic, title, sub) => `<a class="card tile" href="${href}" style="text-decoration:none;color:inherit">${icon(ic)}<b>${esc(title)}</b><div class="dim">${esc(sub)}</div></a>`;
const TILES = {
  live: ['#/live', 'live', 'Live Church', 'Hears the preacher and opens each passage'],
  prayer: ['#/prayer', 'heart', 'Prayer Wall', 'Carry each other’s requests to the Lord'],
  youth: ['#/youth', 'users', 'Youth Pastor', 'Classes, lessons, quizzes and Story Theater'],
  sermon: ['#/sermon', 'note', 'Sermon Builder', 'Write, present and share sermons'],
  events: ['#/events', 'print', 'Event Studio', 'Prayer breakfast programs, flyers, tickets and church events'],
};
const ORDER = { preacher: ['sermon', 'live', 'events', 'prayer', 'youth'], youth: ['youth', 'events', 'live', 'sermon', 'prayer'] };

export default async function serve(el, ctx) {
  ctx.title('Serve', 'Worship, prayer and ministry');
  el.innerHTML = `<div class="view-head"><h1>Serve</h1><p>Worship together, pray for one another and lead.</p></div>
    <div class="grid">${(ORDER[S.user.role] || Object.keys(TILES)).map((k) => tile(...TILES[k])).join('')}</div>`;
}
