// Small 3D scenes behind the career screens: the gym, draft night and the drill floor.
import { THREE, V3, mesh, box, newScene, view, sfx, sign, clamp } from './core.js';
import { Baller } from './baller.js';
import { makeLook } from './data.js';
import { confetti } from './world.js';
export class Stage {
  constructor(kind, look, clip, team) {
    this.menu = true; this.kind = kind; this.t = 0; this.ct = 0; const s = this.scene = newScene('#0e1218', { sun: 2.4, hemi: 1.8, sunPos: [-4, 11, 9], fog: [14, 34] }); this.camera = new THREE.PerspectiveCamera(38, view.w / view.h, .1, 80); const fl = mesh(new THREE.PlaneGeometry(60, 60), kind === 'gym' || kind === 'slide' ? '#2a2f38' : '#171c25', 0, 0, 0, s); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
    this.p = new Baller({ ...look, cel: 1 }); s.add(this.p.root); this.p.place(0, 0, 0, kind === 'gym' ? .35 : 0); this.clip = clip || { gym: 'snatch', press: 'sitlaugh', draft: 'sitlaugh', slide: 'slide' }[kind]; this.crew = [];
    if (kind === 'gym') { box(9, 3.4, .2, '#1c222d', 0, 1.7, -4.4, s); box(8.4, 2, .05, '#39424f', 0, 1.8, -4.25, s); for (const x of [-3.6, 3.6]) { box(.1, 2.2, .1, '#50586a', x, 1.1, -2.6, s); box(.1, 2.2, .1, '#50586a', x + .9, 1.1, -2.6, s); box(1, .08, .08, '#50586a', x + .45, 2, -2.6, s); } box(2.6, .04, 2, '#11151c', 0, .02, 0, s); this.bar = new THREE.Group(); s.add(this.bar); const rod = mesh(new THREE.CylinderGeometry(.022, .022, 2.1, 8), '#c8cdd6', 0, 0, 0, this.bar); rod.rotation.z = Math.PI / 2; for (const x of [-.92, .92]) { const w = mesh(new THREE.CylinderGeometry(.27, .27, .09, 16), '#c23b2e', x, 0, 0, this.bar); w.rotation.z = Math.PI / 2; } this.box = box(1, .44, .8, '#7a4a22', 0, .22, 0, s); }
    if (kind === 'draft') { box(14, 5, .2, '#141a23', 0, 2.5, -4.6, s); sign('DRAFT NIGHT', '#c23b2e', '#f2efe9', 6.4, 1.1, 0, 3.5, -4.4, s); for (let i = 0; i < 4; i++) { const x = [-2.4, -1.2, 1.2, 2.4][i], b = new Baller({ ...makeLook(), cel: 1, fit: 'suit', tie: ['#c23b2e', '#2f6fd0', '#d9a441', '#3f8f5a'][i], num: null, band: 0, c1: ['#2b2a38', '#39424f', '#7a4a22', '#27496d'][i], c2: '#f2efe9' }); b.place(x, 0, -.5, x > 0 ? -.2 : .2); s.add(b.root); this.seat(x, -.5); this.crew.push(b); } this.seat(0, 0); this.conf = confetti(s); }
    sfx.music('menu'); sfx.setCrowd(kind === 'draft' ? .05 : 0);
  }
  seat(x, z) { const g = this.scene; box(.58, .07, .52, '#20262f', x, .5, z - .04, g); box(.58, .6, .06, '#20262f', x, .84, z - .32, g); box(.5, .47, .06, '#11151c', x, .24, z - .28, g); }
  play(clip, mirror) { this.clip = clip; this.mir = mirror; this.ct = 0; }
  cheer() { this.play('win1'); this.party = 2.5; sfx.cheer(.5); } // called when your name is read out
  update(dt) {
    const t = this.t += dt, k = this.clip, p = this.p; this.ct += dt; p.express(dt, 0, this.party > 0 ? 1 : k === 'sitlaugh' ? 0 : 2); this.crew.forEach(b => b.express(dt, 0, this.party > 0 ? 1 : 0)); if (this.bar) { this.bar.visible = k === 'snatch'; this.box.visible = k === 'box'; }
    p.clip(k, this.ct * (k === 'slide' ? 1.1 : 1), dt, { mirror: this.mir, snap: 14, lift: k === 'sitlaugh' || k === 'win1' ? -.02 : 0 }); if (k === 'snatch') { const a = p.toWorld(p.hp[1]), b = p.toWorld(p.hp[-1]); this.bar.position.copy(a).add(b).multiplyScalar(.5); this.bar.position.y = Math.max(.27, this.bar.position.y); this.bar.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); }
    this.crew.forEach((b, i) => b.clip(this.party > 0 ? 'sitclap' : 'sitlaugh', this.party > 0 ? t + i : 1 + Math.sin(t * .4 + i) * .4, dt, { snap: 8 })); if (this.conf) { if (this.party > 0) { this.party -= dt; this.conf.rain(5, 6, 1, 2, 2); } this.conf.update(dt); }
    const c = this.camera, R = this.kind === 'draft' ? 7.6 : 5.8; if (view.tall) { c.position.set(0, 1.9, R + 3); c.lookAt(0, -.75, 0); } else { c.position.set(-.5, 1.65, R); c.lookAt(-1.75 * R / 5.8, 1.05, 0); }
  }
}
