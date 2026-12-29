// Games are built for a phone held sideways. This asks for a turn when a game starts upright, and goes full screen and sideways by itself where the browser allows it.
import { $, cfg, view, getMode, isPaused, setPaused, sfx } from './core.js';
let skip = false, held = false, el = null; const touch = () => document.body.classList.contains('touch');
const playing = () => { const m = getMode(); return m && !m.menu && !m.o?.demo; };
export async function sideways() { // called from a tap, because browsers only allow it then
  if (!touch() || !cfg.full) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { }
}
function check() {
  const want = touch() && view.tall && playing() && !skip && (!$('screen').classList.contains('on') || $('screen').classList.contains('taped')); if (want === !!el) return;
  if (want) { el = document.createElement('div'); el.id = 'turn'; el.innerHTML = '<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><g><rect x="38" y="14" width="44" height="80" rx="7" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="60" cy="84" r="3.500" fill="currentColor"/></g><path d="M96 58a38 38 0 0 1-24 46m0 0l12 3m-12-3l5-12" fill="none" stroke="var(--team)" stroke-width="5"/></svg><h2>Turn your phone sideways</h2><p>Five on five needs the whole floor. If the screen stays upright, turn off rotation lock.</p><button>Keep playing upright</button>'; el.querySelector('button').onclick = () => { skip = true; sfx.click(); check(); }; document.body.append(el); if (!isPaused()) { held = true; setPaused(true); } }
  else { el.remove(); el = null; if (held && !$('screen').classList.contains('on')) setPaused(false); held = false; }
}
addEventListener('resize', check); setInterval(check, 400); document.addEventListener('click', e => { if (playing() || e.target.closest?.('[data-a=playc],[data-a=playmatch],[data-a=goquick],[data-a=tip],[data-a=pplay],[data-a=goduel]')) sideways(); }, true);
