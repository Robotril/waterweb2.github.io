// The event bus. The match engine and the league rules announce what happened; every other system listens.
// Payloads are plain data. Listeners must never change a score or a result.
export const EV = { // names used across the game
  start: 'GAME_STARTED', end: 'GAME_ENDED', score: 'PLAYER_SCORED', miss: 'PLAYER_MISSED_SHOT', steal: 'PLAYER_RECORDED_STEAL', block: 'PLAYER_RECORDED_BLOCK', mile: 'PLAYER_RECORDED_MILESTONE',
  move: 'PLAYER_DRIBBLE_MOVE', foul: 'FOUL_CALLED', pass: 'BALL_PASSED', shot: 'SHOT_TAKEN', taunt: 'PLAYER_TAUNTED', love: 'CROWD_WON_OVER', board: 'PLAYER_REBOUND', clock: 'SHOT_CLOCK_VIOLATION', timeout: 'TIMEOUT_CALLED', game: 'LEAGUE_GAME_FINAL', pathgame: 'PROSPECT_GAME_FINAL', injury: 'PLAYER_INJURED', period: 'PERIOD_CHANGED', replay: 'REPLAY_STARTED', poss: 'POSSESSION_STARTED',
  streak: 'TEAM_WON_STREAK', rival: 'RIVALRY_MATCHUP', trade: 'PLAYER_TRADED', declare: 'PLAYER_DECLARED_FOR_DRAFT', drafted: 'PLAYER_DRAFTED', press: 'PRESS_CONFERENCE_AVAILABLE', post: 'SOCIAL_POST_CREATED',
  season: 'CAREER_SEASON_ADVANCED', award: 'AWARD_WON', champ: 'CHAMPIONSHIP_WON', coach: 'COACH_CHANGED', retire: 'PLAYER_RETIRED', legacy: 'LEGACY_PLAYER_CREATED', result: 'CAREER_GAME_RECORDED'
};
const subs = {}; export const recent = []; // a short trail for tests and debugging
export function on(type, fn) { (subs[type] ??= []).push(fn); return () => { subs[type] = subs[type].filter(f => f !== fn); }; }
export function emit(type, data = {}) {
  recent.push(type); if (recent.length > 80) recent.shift();
  for (const f of subs[type] || []) try { f(data, type); } catch (e) { console.error('listener for ' + type, e); } // one broken listener never stops a game
}
