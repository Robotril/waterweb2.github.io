// Decides who calls a game and what the booth is allowed to know about it. Every fact here is read from the save.
import { cfg, clamp, long } from './core.js';
import * as C from './league.js';
import { hud } from './hud.js';
import { Caster, CREWS } from './caster.js';
import { ovr, TEAMS } from './data.js';
const last = n => n.split(' ').pop();
export function crewFor({ kind = 'regular', a, b, home = a, heat = 0, h = 0 }) { // the big games always get the national pair; so does about one ordinary game in four, the same ones every time
  if (cfg.tv === 1) return 'national'; const conf = TEAMS[home]?.conf === 1 ? 'west' : 'east'; if (cfg.tv === 2) return conf; if (kind !== 'regular' || heat >= 45) return 'national'; return h % 4 === 0 ? 'national' : conf;
}
export function facts(ids) { // things worth remembering on air, each one true of this league right now
  const s = C.S, F = [], L = s.hist[0], best = C.table()[0], add = (c, p, t, o = {}) => F.push({ c, p, t, ...o }); if (!s) return F;
  ids.forEach((id, i) => {
    const T = s.teams[id], opp = ids[1 - i], nm = TEAMS[id].name; if (!T) return; if (T.sk === 3) { add('f_streak', 0, 'Won three straight', { team: nm }); add('f_hot', 0, 'Won three straight', { team: nm, sp: 'M' }); } if (T.sk === -3) add('f_slide', 0, 'Lost three straight', { team: nm }); if (best.id === id && s.week >= 4) add('f_best', 0, `Best record in the league, ${T.w}-${T.l}`, { team: nm, sp: 'M' }); if (L?.c === id) add('f_champ', 0, 'Defending champions', { team: nm }); if (s.elim[id]?.by === opp && s.elim[id].s === s.season - 1) { add('f_elim', 0, `Knocked out by the ${TEAMS[opp].name} last season`, { team: nm, sp: 'M' }); add('f_rematch', 0, 'Met in last season\'s playoffs', { team: nm }); }
    for (const p of C.order(id).slice(0, 5)) {
      const n = p.name, h = p.hon || {}, o = ovr(p.attr), mvp = L?.l.find(a => a[0] === 'Most Valuable Player')?.[1], me = p.me ? 2 : 1; for (let k = 0; k < me; k++) {
        if (mvp === n) add('f_mvp', n, 'Reigning MVP'); else if (h.mvp) add('f_mvp', n, `${h.mvp}-time MVP`, { sp: 'M' }); if (p.ex === opp && p.t0 !== opp) add('f_former', n, `Played for the ${TEAMS[opp].name}`); if (p.t0 === opp && opp !== id && p.ex !== undefined) add('f_first', n, `Started out with the ${TEAMS[opp].name}`, { sp: 'M' }); if (p.hh) add('f_high', n, `Career high ${p.hi.pts} last time out`);
        const a = C.avg(p, 'pts'); if (p.l3?.length === 3 && p.st.g > 4 && a > 5 * long() && p.l3.every(v => v < a * .6)) add('f_slump', n, `Under ${Math.ceil(a * .6)} points in three straight`); if (!p.yrs) { add('f_rook', n, 'Rookie', { sp: s.seed % 2 ? 'M' : 'D' }); if (p.pk > 0 && p.pk <= 5) add('f_toppick', n, `Number ${p.pk} pick`); } if (p.pk === 0) add('f_undrafted', n, 'Undrafted'); if (p.yrs < 4 && p.rt) add({ dev: 'f_dev', college: 'f_college', sea: 'f_sea' }[p.rt.k] || 'none', n, p.rt.n); if (p.par) add('f_legacy', n, `Next generation after ${p.par}`); if (p.yrs > 10) add('f_vet', n, `Year ${p.yrs + 1}`); if (p.yrs >= 2 && p.yrs <= 6 && p.o0 && o - p.o0 >= 12) add('f_break', n, `From ${p.o0} overall to ${o}`, { sp: 'M' }); if (h.as === 1 && p.aw?.some(x => x === `S${s.season} All-Star`)) add('f_as', n, 'First All-Star season', { sp: 'M' }); if (s.phase === 'playoffs' && s.po?.round === 2 && p.yrs >= 7 && !h.ch) add('f_wait', n, `${p.yrs + 1} seasons, first title chance`, { sp: 'M' });
      }
    }
  });
  return F.filter(f => f.c !== 'none');
}
export function league(ids) { // the state of the league, for the booth to talk about: only things that are true right now
  const s = C.S; if (!s) return {}; const T = C.table(), P = s.teams.flatMap(t => t.roster).filter(p => p.st?.g > 2), top = f => P.length > 20 ? [...P].sort((a, b) => f(b) - f(a))[0]?.name : undefined, L = s.hist[0], out = i => !ids.includes(i); let next; if (s.phase === 'reg') { const g = s.sched[s.week + 1]?.find(g => g.includes(ids[0])); if (g) next = g[0] === ids[0] ? g[1] : g[0]; }
  return { best: s.week >= 3 ? T[0].id : undefined, worst: s.week >= 5 ? T.at(-1).id : undefined, up: T.filter(t => t.sk === 3 && out(t.id)).map(t => t.id), down: T.filter(t => t.sk === -3 && out(t.id)).map(t => t.id), champ: L?.c, mvp: L?.l.find(a => a[0] === 'Most Valuable Player')?.[1], race: s.week >= 4 ? top(C.mvpScore) : undefined, pts: s.week >= 3 ? top(p => C.avg(p, 'pts')) : undefined, reb: s.week >= 3 ? top(p => C.avg(p, 'reb')) : undefined, ast: s.week >= 3 ? top(p => C.avg(p, 'ast')) : undefined, next, games: (s.lastw || []).filter(g => out(g[0]) && out(g[1])).map(g => [...g]) };
}
export function leagueTV(a, b, homeIs) { // a: your side (index 0), b: the other
  const s = C.S, po = s.phase === 'playoffs', heat = s.heat[b] || 0, top = [0, 1].flatMap(c => C.table(c).slice(0, 2).map(t => t.id)), kind = po ? ['playoffs', 'conf', 'final'][Math.max(0, 3 - (C.fmt().r.length - s.po.round))] : heat >= 45 ? 'rival' : s.week === 0 ? 'open' : s.week >= 4 && top.includes(a) && top.includes(b) ? 'big' : 'regular', ser = po && C.seriesOf(a), need = Math.ceil(s.bo / 2), wa = ser ? ser.w[ser.a === a ? 0 : 1] : 0, wb = ser ? ser.w[ser.a === a ? 1 : 0] : 0, ends = ser && [wa + 1 >= need, wb + 1 >= need], star = [...C.order(a).slice(0, 5), ...C.order(b).slice(0, 5)].find(p => p.ex === (C.teamOf(p) === a ? b : a) && ovr(p.attr) > 62), rec = s.season > 1 || s.week > 4 ? C.book().pts?.v : 0;
  return { kind, crew: crewFor({ kind, a, b, home: homeIs ? a : b, heat, h: C.hash(s.seed, s.season, s.week, Math.min(a, b)) }), ids: [a, b], home: homeIs ? 0 : 1, heat, met: s.met?.[b], former: star?.name, odds: 1 / (1 + Math.exp((C.strength(b) - C.strength(a)) / 5)), facts: facts([a, b]), lg: league([a, b]), rec, clinch: kind === 'final' ? ends : null, elim: po && kind !== 'final' && ends?.some(Boolean) };
}
export function onAir(m, tv) { if (!cfg.talk) return; const c = m.cast = new Caster(tv, m); c.open(); hud.tv(CREWS[tv.crew], { final: 'The Finals', conf: 'Conference finals', playoffs: 'Playoffs', rival: 'Rivalry night', star: 'All-Star week', open: 'Opening night', big: 'Game of the night' }[tv.kind]); return c; }
export { last };
