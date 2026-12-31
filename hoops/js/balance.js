// Every number that shapes the career expansion lives here, so it can be tuned in one place.
export const B = {
  schema: 1,
  build: -8, // a prospect starts this far below a pro rookie
  ages: { college: 18, dev: 19, sea: 19, indy: 19 }, eligible: 19, lastYear: 22, adult: 21,
  draft: { game: .30, rate: .20, strong: .15, cons: .10, pot: .10, fit: .10, work: .05 }, // what a scouting grade is made of; must add up to 1
  strongOpp: 58, // a team this good counts as strong opposition
  goalShare: { Reserve: .5, Rotation: .7, Starter: .85, Star: 1 }, // bonus targets shrink with your role. The minutes themselves come from bond.js
  trust: { good: 6, bad: -5, win: 1.5, practice: 3, skip: -4 }, roleAt: { Rotation: 34, Starter: 55, Star: 78 },
  uncertain: { college: 2, dev: 2, sea: 4, indy: 5 }, // extra spots of doubt in a projection
  seasonGames: 8, stay: { injury: .07, stall: .22, cut: .12, weak: .3 }, // risks of waiting a year, shown on the declaration screen
  life: { win: 3, loss: -3, big: 4, late: { tired: 14, morale: 6 }, fan: { morale: 2 }, team: { morale: 3 }, quiet: { tired: -18, morale: 1 }, drift: .12, moraleWin: .06 }, // moraleWin: most a shot window can move from morale
  travel: { base: 3, far: 4 }, // extra fatigue from an overseas away game, and from a long flight to another region
  injury: { base: .012, tired: .0004, max: 4 },
  social: { posts: 40, dms: 16, used: 60, perNight: 3 }, press: { memory: 12, every: .34 },
  eject: { drop: 18, // below this brand image a sponsor walks away
    talk: { brand: -6, sent: -3, media: -2, pro: -2, pop: 2, trust: -4, fans: -10 }, loved: { brand: -2, sent: 2, pro: -2, pop: 4, trust: -4, fans: 60 }, push: { brand: -8, sent: -6, media: -3, pro: -3, trust: -5, fans: -25 }, flagrant: { brand: -11, sent: -10, media: -4, pro: -5, mates: -2, trust: -6, fans: -45 } },
  legacy: { minAge: 30, force: 40, gap: 8, lean: .35, height: .5, pot: 10, members: 12 }, hof: 60,
  pool: { size: 40, cls: 18, mix: { college: .72, sea: .17, indy: .11 }, least: { college: 11, sea: 2, indy: 1 } }, history: { games: 24, moves: 24, retired: 40, why: 14 }
};
