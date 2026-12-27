/* Lightstrike AR. ES5, canvas 2D, no libraries: made for old and low-end phones. */
var LS = (function () {
  'use strict';
  var N = window.N || null, $ = function (i) { return document.getElementById(i); };
  var cv = $('cv'), c = cv.getContext('2d'), W, H, D = 1;           // W,H are canvas pixels
  var PI = Math.PI, rnd = Math.random;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  // dmg per pellet, gap = seconds between shots, spread in radians, z = scope zoom, slide = seconds the moving part takes
  var GUNS = [
    { id: 'pistol', n: 'Quackers', dmg: 24, gap: .2, mag: 12, rel: 1.3, spr: .006, z: 1.6, kick: .7, slide: .1 },
    { id: 'smg', n: 'Buzzy Bee', dmg: 11, gap: .075, mag: 32, rel: 1.7, spr: .022, z: 1.6, kick: .4, auto: 1, slide: .07 },
    { id: 'rifle', n: 'Banana Blaster', dmg: 18, gap: .115, mag: 30, rel: 1.9, spr: .012, z: 2.2, kick: .55, auto: 1, slide: .09 },
    { id: 'shotgun', n: 'Plunger Pumper', dmg: 11, gap: .8, mag: 6, rel: 2.2, spr: .05, pel: 9, z: 1.4, kick: 1.5, slide: .5, late: .16 },
    { id: 'burst', n: 'Unicorn Burst', dmg: 21, gap: .42, mag: 24, rel: 1.8, spr: .008, burst: 3, z: 3, kick: .5, lens: 1, slide: .07 },
    { id: 'sniper', n: 'Pencil Sniper', dmg: 95, gap: 1.25, mag: 5, rel: 2.5, spr: .03, z: 5, kick: 1.8, lens: 1, slide: .55, late: .35 },
    { id: 'lmg', n: 'Popcorn Popper', dmg: 16, gap: .085, mag: 80, rel: 3.2, spr: .026, z: 1.8, kick: .6, auto: 1, slide: .08 },
    { id: 'rocket', n: 'Shark Launcher', dmg: 110, gap: 1.4, mag: 2, rel: 2.8, spr: .004, z: 1.8, kick: 2, boom: 2.6, slide: .1 },
    { id: 'carbine', n: 'Good Boy', dmg: 15, gap: .09, mag: 28, rel: 1.6, spr: .009, z: 2, kick: .35, auto: 1, slide: .08 },
    { id: 'dmr', n: 'Carrot Cannon', dmg: 46, gap: .34, mag: 12, rel: 2, spr: .02, z: 4, kick: .95, lens: 1, slide: .1 },
    { id: 'anvil', n: 'Mega Hot Dog', dmg: 150, gap: 1.9, mag: 4, rel: 3.2, spr: .045, z: 8, kick: 2.4, lens: 1, slide: .7, late: .45 },
    { id: 'rail', n: 'Disco Ray', dmg: 82, gap: 1.05, mag: 6, rel: 2.6, spr: .004, z: 2.6, kick: 1.3, pierce: 1, slide: .1 }
  ];
  // price in coins (0 = free) and shop text
  [[0, 'A rubber duck with a temper. Quack.'], [0, 'Tiny angry bee. Very fast, best up close.'], [0, 'Steady all-rounder. Rich in potassium.'], [400, 'Nine blobs at once. Unblocks anything up close.'], [600, 'Three quick sparkles per pull.'], [900, 'One careful dot from far away. Has an eraser for mistakes.'], [1000, 'Huge bucket, hard to hold still. Extra butter.'], [1400, 'Fires hungry sharks that burst over an area.'],
    [500, 'Light, quiet and accurate. He is a good boy.'], [1100, 'Quick follow-up shots. Good for your eyesight.'], [2200, 'The hardest hit in the game. Mustard included.'], [2600, 'A party beam that passes through every enemy in line.']].forEach(function (p, i) { GUNS[i].i = i; GUNS[i].cost = p[0]; GUNS[i].txt = p[1]; });
  // from = difficulty at which the drone starts to appear, n = shots per attack, w = picture width in metres
  var FOES = {
    scout: { hp: 45, r: .5, spd: 3.4, dmg: 7, gap: 3, pts: 10, w: 2.27, from: 0, n: 1 },
    swarm: { hp: 24, r: .42, spd: 3, dmg: 15, gap: 99, pts: 12, w: 1.68, from: .6, n: 0 },
    striker: { hp: 90, r: .6, spd: 2.6, dmg: 9, gap: 2.7, pts: 20, w: 2.6, from: .9, n: 2 },
    heavy: { hp: 210, r: .85, spd: 1.2, dmg: 11, gap: 3.4, pts: 35, w: 3.11, from: 1.6, n: 3 },
    shield: { hp: 120, r: .7, spd: 1.8, dmg: 11, gap: 3, pts: 30, w: 2.52, from: 2.1, n: 1 },
    marks: { hp: 80, r: .55, spd: 1.5, dmg: 24, gap: 4.6, pts: 35, w: 2.52, from: 2.7, n: 1 },
    boss: { hp: 420, r: 1.3, spd: 1.5, dmg: 11, gap: 1.9, pts: 150, w: 4.37, from: 99, n: 4, big: 1 },
    nemesis: { hp: 900, r: 1.6, spd: 2.1, dmg: 13, gap: 1.6, pts: 400, w: 5.88, from: 99, n: 5, big: 1 }
  };
  var TIERS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master', 'Grand Master'], TOP = 6, NICK = ['Certified noob', 'Slightly less noob', 'Kinda good', 'Actually good', 'Show-off', 'Very sweaty', 'Final boss'];
  // Profile pictures: name and price. The last one is the developer.
  var FACES = [['Noob', 0], ['Duck', 0], ['Banana', 0], ['Frog', 100], ['Toast', 100], ['Cool cat', 200], ['Ghost', 200], ['Alien', 300], ['Robot', 300], ['Shark', 400], ['Unicorn', 500], ['Abu Sufiyan', 1000]];
  var SKILLS = [['Big battery', '+8 energy per point'], ['Laser power', '+4% power per point'], ['Quick hands', '5% faster recharge per point'], ['Paint bombs', '+8% splash per point, extra bomb every 3']], MAXSK = 10;

  // ---------- saved progress, one profile per account ----------
  var S, acct = '';
  function fresh() { return { rp: 0, xp: 0, a: 2, b: 0, snd: 1, mus: 1, name: '', best: 0, wave: 0, sk: [0, 0, 0, 0], coins: 300, own: 7, up: GUNS.map(function () { return [0, 0, 0, 0]; }), srv: '', adv: 0, fill: 1, ai: 1, view: 0, map: -1, dif: 1, wv: [0, 0, 0, 0], id: '', pub: 0, card: '', fr: [], av: 0, avo: 7, gu: 0 }; }
  // Names are for all ages: letters only, and rude words (also when disguised with numbers) turn into an empty name.
  // Whole words only for the second list, so that real names such as Harshit, Kshitij or Nazia stay fine.
  var RUDE = /fuck|bullshit|bitch|cunt|nigg|faggot|bastard|whore|dildo|asshole|hitler|madarchod|madrchod|behenchod|bhenchod|benchod|bhosdi|bhosri|chutiya|chutia|gaandu|gandu/, RUDE2 = /(^|[^a-z])(shit|shitty|fck|fuk|ass|sex|sexy|dick|cock|cum|rape|rapist|kys|fag|nazi|slut|porn|porno|pussy|lund|gand|chut|lauda|lavda|randi|harami|tits?|boobs?)($|[^a-z])/;
  function rude(s) { var t = s.toLowerCase(), u = t.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't'), v = u.replace(/[^a-z]/g, ''); return RUDE.test(v) || RUDE.test(v.replace(/(.)\1+/g, '$1')) || RUDE2.test(u) || RUDE2.test(t); }
  function clean(s) { s = String(s || '').replace(/[^\w \-]/g, '').trim().slice(0, 14); return rude(s) ? '' : s; }
  function get(k) { try { return (N && N.load ? N.load(k) : localStorage.getItem(k)) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { if (N && N.save) N.save(k, v); else localStorage.setItem(k, v); } catch (e) { } }
  function parse(t) {
    var s = fresh(), o = null, k, i; try { o = JSON.parse(t); } catch (e) { }
    if (o) { for (k in s) if (k !== 'sk' && k !== 'up' && k !== 'wv' && k !== 'fr' && typeof o[k] === typeof s[k]) s[k] = o[k]; if (o.sk && o.sk.length === 4) for (i = 0; i < 4; i++) s.sk[i] = clamp(o.sk[i] | 0, 0, MAXSK);
      ['rp', 'xp', 'coins', 'best', 'wave'].forEach(function (k) { s[k] = isFinite(s[k]) ? clamp(Math.floor(s[k]), 0, 99999999) : 0; }); s.avo = s.avo & 4095 | 7; s.av = clamp(s.av | 0, 0, FACES.length - 1); if (!(s.avo >> s.av & 1)) s.av = 0; s.name = clean(s.name); s.card = s.card.replace(/[^\w\-]/g, '').slice(0, 14);
      s.mus = clamp(s.mus | 0, 0, 2); s.dif = clamp(s.dif | 0, 0, 3); s.map = clamp(s.map | 0, -1, 5); s.pub = s.pub && s.gu ? 1 : 0; if (o.wv && o.wv.length === 4) s.wv = s.wv.map(function (v, i) { return clamp(o.wv[i] | 0, 0, 9999); }); else s.wv[1] = s.wave;
      if (o.fr && o.fr.length) for (i = 0; i < Math.min(30, o.fr.length); i++) { var f = o.fr[i]; if (f && okId(String(f.i))) s.fr.push({ i: String(f.i), n: clean(f.n) || 'Player', r: clamp(f.r | 0, 0, 9999), l: clamp(f.l | 0, 1, 999) }); }
      if (!okId(s.id)) s.id = '';
      if (o.up && o.up.length) s.up = s.up.map(function (u, g) { return u.map(function (v, k) { return clamp((o.up[g] || [])[k] | 0, 0, 5); }); });
      if (typeof o.own !== 'number') { var l = level(s.xp); [3, 4, 5, 6, 7].forEach(function (g, n) { if (l >= [2, 3, 4, 5, 6][n]) s.own |= 1 << g; }); s.coins += l * 60; } s.own = s.own & 4095 | 7; }      // version 2 unlocked weapons by level: keep those
    return s;
  }
  function owned(i) { return !!(S.own >> i & 1); }
  function tidy() { if (!GUNS[S.a] || !owned(S.a)) S.a = 2; if (!GUNS[S.b] || !owned(S.b) || S.b === S.a) S.b = S.a ? 0 : 2; }
  function tuned(i) {                          // a copy of the weapon with its bought upgrades
    var o = {}, k, u = S.up[i]; for (k in GUNS[i]) o[k] = GUNS[i][k]; o.dmg *= 1 + u[0] * .06; o.mag = Math.ceil(o.mag * (1 + u[1] * .12)); o.rel *= 1 - u[2] * .07; o.spr *= 1 - u[3] * .12; o.kick *= 1 - u[3] * .06; return o;
  }
  function save() { if (!S.id) S.id = acct && N && N.pid && N.pid(acct) || newId(); put('p:' + acct, JSON.stringify(S)); put('last', acct); cloudSoon(); }
  function level(x) { return 1 + Math.floor((Math.sqrt(1 + 8 * (x === undefined ? S.xp : x) / 150) - 1) / 2); }   // 150, 300, 450... per level
  function xpFor(l) { return 150 * (l - 1) * l / 2; }
  function points() { return level() - 1 - S.sk[0] - S.sk[1] - S.sk[2] - S.sk[3]; }
  function tier(rp) { return Math.min(TOP, Math.floor(rp / 300)); }
  function rankName(rp) { var t = tier(rp); return TIERS[t] + (t < TOP ? ' ' + (3 - Math.floor(rp % 300 / 100)) : ''); }
  acct = get('last');
  (function () { var t = get('p:' + acct); if (!t) try { t = localStorage.getItem('ls1') || ''; } catch (e) { } S = parse(t); if (S.name === 'Player') S.name = ''; tidy(); setTimeout(function () { if (!S.id) save(); }, 0); })();   // ls1: progress from version 1.0
  function account(mail) {                     // called when the phone's account picker closes
    if (!mail) return; var t = get('p:' + mail); if (t) S = parse(t); else if (acct) S = fresh();   // the first account keeps the progress made so far
    acct = mail; socStop(); if (N && N.pid) S.id = N.pid(mail) || S.id; tidy(); save(); show('profile');       // the same Google account always gives the same player id
  }

  // ---------- sound ----------
  var MUSIC = window.MUSIC = {}, ac = null, buf = {}, SHOTVOL = { carbine: .45, smg: .5, lmg: .6, rifle: .65, burst: .7, pistol: .4, rocket: .7, anvil: .7 };
  function audio() {
    if (ac) { if (ac.resume && ac.state === 'suspended') ac.resume(); return; }
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); } catch (e) { return; }
    for (var k in SOUNDS) (function (k) { var s = atob(SOUNDS[k]), a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); SOUNDS[k] = ''; ac.decodeAudioData(a.buffer, function (b) { buf[k] = b; }, function () { }); })(k);
    tune();
  }
  function play(n, vol, rate, loop) {
    if (!ac || !S.snd || !buf[n]) return null; var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.loop = !!loop;
    s.playbackRate.value = rate || 1; g.gain.value = vol || .6; s.connect(g); g.connect(ac.destination); s.start(0); return s;
  }
  // Meme sounds, all made for this game. They follow the action, and the smiley button plays one for everybody in the match.
  var MEMES = ['bruh', 'horn', 'bass', 'wow', 'quack', 'womp', 'nooo', 'boing', 'toot', 'nope', 'tada', 'dun'], party = 0, memeT = 0, memeI = -1;
  function oof(v, r) { play('oof', v || .7, (r || 1) * (.9 + rnd() * .25)); }
  function combo(n) { if (n === 2) play('wow', .45); else if (n === 3) play('horn', .4); else if (n === 5 || n > 6 && n % 4 === 0) play('tada', .45); else if (n < 2 && rnd() < .22) play(['bruh', 'quack', 'toot', 'boing', 'squeak'][rnd() * 5 | 0], .4); }
  function meme(i, far) { if (!MEMES[i]) return; play(MEMES[i], far ? .5 : .75); if (G) G.memeT = 1.6; }
  function board1() { var t = Date.now(); if (!G || G.over || t - memeT < 1100) return; memeT = t; memeI = (memeI + 1 + (rnd() * 4 | 0)) % MEMES.length; meme(memeI); tell(G.mode === 'duel' ? 'B ' + memeI : 'b|' + memeI); }
  // Music: one track at a time is loaded and unpacked, to save memory on small phones. Tracks fade into each other.
  var LOUD = [0, .3, .62], track = '', bed = null;
  function wanted() { if (!S.snd || !S.mus) return ''; if (party) return 'prank'; return !G ? 'menu' : G.big ? 'boss' : G.mode === 'arena' || G.mode === 'duel' ? 'arena' : 'drones'; }
  function vol1() { return Math.min(.75, (LOUD[S.mus] || LOUD[1]) * (track === 'prank' ? 1.7 : 1)); }
  function hush(b, s) { var t = ac.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + s); try { b.s.stop(t + s + .05); } catch (e) { } }
  function tune() {
    var n = wanted(); if (!ac) return;
    if (n === track) { if (bed) { bed.g.gain.cancelScheduledValues(ac.currentTime); bed.g.gain.setValueAtTime(vol1(), ac.currentTime); } return; }
    track = n; if (bed) { hush(bed, .7); bed = null; } if (!n) return;
    var el = document.createElement('script'); el.src = 'music/' + n + '.js'; el.onerror = function () { document.body.removeChild(el); if (track === n) track = '?'; };
    el.onload = function () {
      document.body.removeChild(el); var d = MUSIC[n]; MUSIC[n] = ''; if (track !== n || !d) return; var s = atob(d), a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      ac.decodeAudioData(a.buffer, function (b) {
        if (track !== n || bed) return; var o = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; o.buffer = b; o.loop = true; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol1(), t + (n === 'prank' ? .05 : .5)); o.start(0); bed = { s: o, g: g, n: n };
      }, function () { });
    }; document.body.appendChild(el);
  }
  function buzz(ms) { if (N) N.vib(ms); }

  // ---------- pictures: loaded for the match, shrunk to the screen, then only copied ----------
  var weak = N ? N.weak() : false, IM = {}, glow, flashS, smoke, lens, loading = 0;
  function canvas(w, h) { var a = document.createElement('canvas'); a.width = Math.max(1, Math.round(w)); a.height = Math.max(1, Math.round(h)); return a; }
  function disc(sz, stops) {
    var a = canvas(sz, sz), x = a.getContext('2d'), g = x.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, sz, sz); return a;
  }
  function art() {
    if (glow) return;
    glow = disc(64, [[0, '#fff'], [.25, '#fff06a'], [.5, 'rgba(255,122,184,.8)'], [1, 'rgba(255,122,184,0)']]);
    smoke = disc(64, [[0, 'rgba(170,170,172,.5)'], [1, 'rgba(170,170,172,0)']]);
    flashS = [0, 1, 2].map(function (v) {       // three muzzle flashes, picked at random
      var a = canvas(192, 192), x = a.getContext('2d'), i, n = 10 + v * 2; x.translate(96, 96); x.drawImage(disc(192, [[0, '#fff'], [.18, 'rgba(255,225,120,.95)'], [.5, 'rgba(90,220,255,.35)'], [1, 'rgba(60,160,255,0)']]), -96, -96);
      ['rgba(90,200,255,.75)', '#f4fcff'].forEach(function (col, k) { x.fillStyle = col; x.beginPath(); for (i = 0; i < n; i++) { var r = i % 2 ? 15 - k * 4 : (i * (5 + v) % 7 * 7 + 48) * (1 - k * .3), t = i / n * PI * 2; x.lineTo(Math.cos(t) * r, Math.sin(t) * r); } x.fill(); }); return a;
    });
  }
  var TIPS = ['Turn slowly in the scan. The AI maps walls, sofas and tables.', 'Real furniture stops lasers. Use it.', 'A drone behind the sofa cannot hit you, but it will peek over.', 'Win any game for 50 coins. Win ranked for 100.', 'Look where you walk. The table always wins.', 'Playing for a while? Drink some water and rest your eyes.', 'Shoot the present boxes to open them.', 'Never point your phone at people who are not playing.', 'Ask before you play in someone else\'s room.', 'Tap the torch in dark rooms.', 'Hit the glowing eye for extra power.'], tip = 0;
  function want(list, done) {                  // list of [name, width, height]
    var left = 1, all = 1, one = function () { left--; $('lbar').style.width = Math.round((1 - left / all) * 100) + '%'; if (!left) done(); }; $('tip').textContent = TIPS[tip++ % TIPS.length]; $('lbar').style.width = '0';
    list.forEach(function (l) {
      if (IM[l[0]]) return; left++; all++; var i = new Image();
      i.onload = function () { var a = canvas(l[1], l[2]); a.getContext('2d').drawImage(i, 0, 0, a.width, a.height); IM[l[0]] = a; one(); }; i.onerror = one; i.src = 'art/' + l[0] + '.webp';
    }); one();
  }
  function gunList(id) {
    var m = ART[id], h = Math.min(1000, H * (weak ? .85 : 1)), L = []; ['b', 'm', 's', 'h'].forEach(function (k) { if (m[k]) L.push([id + '_' + k, m[k].w * h, m[k].h * h]); });
    m.f.forEach(function (f, i) { L.push([id + '_f' + (i + 1), f.w * h, f.h * h]); }); return L;
  }
  function foeList(id) { var L = [], s = FOES[id].big ? (weak ? 300 : 560) : (weak ? 170 : 300); for (var i = 0; i < 13; i += weak ? 2 : 1) L.push([id + '_' + i, s, s]); return L; }
  function lensArt() {
    lens = canvas(W / 2, H / 2); var x = lens.getContext('2d'), w = lens.width, h = lens.height, r = h * .46;
    x.fillStyle = '#0c0d0e'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(w / 2, h / 2, r, 0, 7); x.fill();
    x.globalCompositeOperation = 'source-over'; var g = x.createRadialGradient(w / 2, h / 2, r * .75, w / 2, h / 2, r * 1.02); g.addColorStop(0, 'rgba(11,18,54,0)'); g.addColorStop(1, 'rgba(11,18,54,.95)');
    x.fillStyle = g; x.beginPath(); x.arc(w / 2, h / 2, r * 1.02, 0, 7); x.fill();
  }

  // ---------- screen size and automatic quality ----------
  var q = weak ? .75 : 1, slowT = 0, frameAvg = 16;
  function size() {
    var cw = window.innerWidth || 640, ch = window.innerHeight || 360, dpr = Math.min(window.devicePixelRatio || 1, 2);
    D = Math.min(dpr, (weak ? 800 : 1280) / cw) * q; W = cv.width = Math.round(cw * D); H = cv.height = Math.round(ch * D); D *= Math.min(1, cw / 640); lens = null;      // very small screens shrink the texts and buttons too
  }
  // Menus are drawn for a 800 x 370 screen and scaled as a whole: tiny phones, tablets, foldables and PCs all get the same layout.
  var fitS = document.createElement('style'); document.head.appendChild(fitS);
  function fit() { var cw = window.innerWidth || 640, ch = window.innerHeight || 360, k = Math.min(cw / 740, ch / 376); if (k > 1) k = Math.max(1, Math.min(cw / 860, ch / 430, 2.2)); fitS.textContent = '.page,#boot,#inv{zoom:' + k.toFixed(3) + '}#hud{zoom:' + Math.min(1, cw / 640).toFixed(3) + '}'; }
  fit(); window.addEventListener('resize', function () { size(); fit(); });

  // ---------- looking around ----------
  // B holds the camera axes in the world: right, up, back (world z is up). Sensor, plus a drag offset.
  var B = [1, 0, 0, 0, 0, 1, 0, -1, 0], hasPose = false, offYaw = 0, yaw = 0, pit = 0, baseFov = 60, zoom = 1, zoomSent = 1, F = 500;
  function look(dt) {
    var bx = -B[6], by = -B[7], bz = -B[8]; aimAt(dt);
    if (G) {                                    // the gun hangs on springs: it trails a quick turn, swings a little past the middle and settles
      var tx = clamp((bx * B[0] + by * B[1] + bz * B[2]) / dt, -5, 5), ty = clamp((bx * B[3] + by * B[4] + bz * B[5]) / dt, -5, 5), ro = Math.atan2(B[2], B[5]), dr = clamp(Math.atan2(Math.sin(ro - G.roll0), Math.cos(ro - G.roll0)) / dt, -6, 6); if (G.t < .3) tx = ty = dr = 0; G.roll0 = ro;
      for (var n = Math.ceil(dt / .017), h = dt / n; n > 0; n--) { G.vX += (tx * 5.5 - G.lagX * 130 - G.vX * 13) * h; G.vY += (ty * 4 - G.lagY * 130 - G.vY * 14) * h; G.vR += (dr * 7 - G.lagR * 120 - G.vR * 12) * h; G.lagX = clamp(G.lagX + G.vX * h, -.12, .12); G.lagY = clamp(G.lagY + G.vY * h, -.08, .08); G.lagR = clamp(G.lagR + G.vR * h, -.3, .3); }
    }
  }
  function aimAt(dt) {
    var p = N ? N.pose() : '', t, i;
    if (p) {
      var m = p.split(','), co = Math.cos(offYaw), si = Math.sin(offYaw); t = [];
      for (i = 0; i < 3; i++) { var x = +m[i], y = +m[i + 3], z = +m[i + 6]; t.push(x * co - y * si, x * si + y * co, z); }
      if (!hasPose) B = t; hasPose = true;
      var k = 1 - Math.exp(-dt * 38);          // smooths hand shake without visible lag
      for (i = 0; i < 9; i++) B[i] += (t[i] - B[i]) * k;
      norm(0); var d = B[0] * B[3] + B[1] * B[4] + B[2] * B[5]; for (i = 0; i < 3; i++) B[3 + i] -= d * B[i]; norm(3);
      B[6] = B[1] * B[5] - B[2] * B[4]; B[7] = B[2] * B[3] - B[0] * B[5]; B[8] = B[0] * B[4] - B[1] * B[3];
    } else {
      var a = Math.cos(yaw), b = Math.sin(yaw), e = Math.cos(pit), f = Math.sin(pit);
      B = [a, -b, 0, -b * f, -a * f, e, -b * e, -a * e, -f];
    }
  }
  function norm(o) { var l = Math.sqrt(B[o] * B[o] + B[o + 1] * B[o + 1] + B[o + 2] * B[o + 2]) || 1; B[o] /= l; B[o + 1] /= l; B[o + 2] /= l; }
  var P = { x: 0, y: 0, z: 0 };
  function proj(e) {                           // world to screen; z is distance ahead
    P.z = -(e.x * B[6] + e.y * B[7] + e.z * B[8]); var z = Math.max(P.z, .05);
    P.x = W / 2 + F * (e.x * B[0] + e.y * B[1] + e.z * B[2]) / z; P.y = H / 2 - F * (e.x * B[3] + e.y * B[4] + e.z * B[5]) / z; return P;
  }
  function heading() { return Math.atan2(-B[6], -B[7]); }
  function len(e) { return Math.sqrt(e.x * e.x + e.y * e.y + e.z * e.z); }

  // ---------- room sense ----------
  // The phone's object detector (it runs on the phone, nothing is sent) names things in the camera picture. Each thing becomes a solid
  // block around the player: a = heading, e = height angle, aw/eh = half sizes as angles, d = distance guessed from the thing's usual size.
  var KIND = {}, OB = null; (function () {
    [['person', 0, 1.65, 'Person'], ['pet', [15, 16, 17], .45, 'Pet'], ['bike', [1, 3], 1.05, 'Bike'], ['car', [2, 5, 7], 1.55, 'Vehicle'], ['bench', 14, .85, 'Bench'], ['bag', [26, 32], .6, 'Bag'], ['chair', 61, .95, 'Chair'], ['couch', 62, .85, 'Sofa'], ['plant', [63, 85], .7, 'Plant'], ['bed', 64, .65, 'Bed'], ['table', 66, .75, 'Table'], ['toilet', 69, .75, 'Toilet'], ['tv', 71, .62, 'Screen'], ['laptop', 72, .25, 'Laptop'], ['box', [77, 78], .5, 'Oven'], ['sink', 80, .3, 'Sink'], ['fridge', 81, 1.7, 'Fridge']]
      .forEach(function (k) { [].concat(k[1]).forEach(function (i) { KIND[i] = { k: k[0], h: k[2], n: k[3] }; }); });
  })();
  function smart() { return !!(S.ai && G && (G.mode === 'ranked' || G.mode === 'waves' || G.mode === 'practice') && N && N.things); }
  function senseOn() { OB = { L: [], hist: [], map: new Float32Array(240 * 80), cn: new Uint8Array(240 * 80), col: {}, idD: '', id: '', poll: 0, sec: [], scan: 0, look: 0, warn: -9, live: 0 }; if (smart()) { N.sense(2); G.rest = G.spawnT = 99; OB.scan = 26; } }
  function turnTo(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function sense(dt) {
    if (!OB || !smart()) return; var now = Date.now(), i, o; OB.hist.push({ t: now, b: B.slice() }); while (OB.hist.length > 2 && now - OB.hist[0].t > 1800) OB.hist.shift();
    if ((OB.poll -= dt) <= 0) {
      OB.poll = .12; var s = N.things(); if (s === 'fail') { OB.live = -1; } else if (s) { var p = s.split('|'); if (p[0] !== OB.id && p.length > 4) { OB.id = p[0]; OB.live = 1; read(p[4], now - (+p[1] || 0) - 40, +p[2] || .56); } }
      s = N.depth ? N.depth() : 'fail'; if (s === 'fail') OB.nodepth = 1; else if (s) { p = s.split('|'); if (p[0] !== OB.idD && p.length > 4) { OB.idD = p[0]; OB.live = 1; deep(p[4].split(',').map(Number), now - (+p[1] || 0) - 40, +p[2] || .56); } }
    }
    for (i = OB.L.length - 1; i >= 0; i--) { o = OB.L[i]; o.age += dt; if (o.age > (o.k === 'person' || o.k === 'pet' ? 1.8 : o.n < 2 ? 3 : 1e9)) OB.L.splice(i, 1); }
    if (OB.scan > 0) OB.fade = 1; else if (OB.fade > 0) OB.fade -= dt * .8;
    if (OB.scan > 0) {                        // before the first wave: the player turns around once while the room is mapped
      OB.scan -= dt; if (OB.nodepth && OB.live > 0) OB.sec[Math.floor((heading() + PI * 2) / (PI * 2) * 16) % 16] = 1; var n = 0; for (i = 0; i < 16; i++) if (OB.sec[i]) n++; OB.done = n / 16;
      if (n >= 15 || OB.scan <= 0 || OB.live < 0 || !OB.live && OB.scan < 18 || trig || OB.skip || G.cam === 'off' && G.t > 2 || G.cam === 'denied') { OB.scan = 0; $('hud').className = $('hud').className.replace(' scan', ''); wipe(1); N.sense(1); if (G.rest > 50) G.rest = .8; G.spawnT = .8; n = solids().length; if (OB.live > 0) { say('Room mapped', 2, 'Walls and ' + (n ? n + ' object' + (n > 1 ? 's' : '') : 'furniture') + ' now stop lasers'); play('level', .4); } }
    }
    if (G.t - OB.warn > 6) solids().some(function (o) { if (o.d < 1.1 && o.aw > .3 && o.age < 1.5 && Math.abs(turnTo(o.a, heading())) < .4 && o.k !== 'person') { OB.warn = G.t; OB.near = o.name; buzz(60); return true; } });
  }
  // Depth: a second network says how near every part of the picture is, but without a unit. The floor gives the unit: the phone is held
  // about 1.45 m above it, so every pixel that is floor has a known distance. The result goes into a map of the whole room, GW x GH cells of 1.5 degrees.
  var GW = 240, GH = 80, EY = 1.45, STEP = PI / 120;
  function cellOf(a, e) { var x = Math.floor(a / STEP), y = Math.floor(e / STEP) + GH / 2; return y < 0 || y >= GH ? -1 : y * GW + (x % GW + GW) % GW; }
  function poseAt(when) { var b = B, i, h = OB.hist; for (i = 0; i < h.length; i++) if (h[i].t <= when) b = h[i].b; return b; }
  function deep(v, when, wide) {
    var n = Math.round(Math.sqrt(v.length)), b = poseAt(when), f = 1 / Math.tan(baseFov * PI / 360), P1 = [], i, j, k, t, best = 0, A1 = 0, B1 = 0, q; if (n < 16) return;
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var x = ((i + .5) / n - .5) * wide * 2 / f, y = (.5 - (j + .5) / n) * wide * 2 / f, l = Math.sqrt(1 + x * x + y * y), r = [(b[0] * x + b[3] * y - b[6]) / l, (b[1] * x + b[4] * y - b[7]) / l, (b[2] * x + b[5] * y - b[8]) / l];
      P1.push({ m: v[j * n + i], l: l, a: Math.atan2(r[0], r[1]), e: Math.asin(clamp(r[2], -1, 1)), fl: r[2] < -.12 ? -r[2] * l / EY : 0 });      // fl: inverse depth if this pixel were floor
    }
    var low = P1.filter(function (p) { return p.fl; }), fit = function (L, key, tol, below) {      // robust line through pairs: inverse depth = A1 * m + B1
      best = 0; for (t = 0; t < 160; t++) { var p = L[rnd() * L.length | 0], o = L[rnd() * L.length | 0]; if (Math.abs(p.m - o.m) < 12) continue; var a1 = (p[key] - o[key]) / (p.m - o.m), b1 = p[key] - a1 * p.m, sc = 0; if (a1 <= 0 || b1 < -.35 || b1 > .3) continue; for (k = 0; k < L.length; k += 3) { q = a1 * L[k].m + b1; if (Math.abs(q - L[k][key]) < tol * L[k][key] + .01) sc++; else if (below && q < L[k][key] * .8) sc -= 2; } if (sc > best) { best = sc; A1 = a1; B1 = b1; } }
      return best / (L.length / 3 + 1);
    }, ok = 0, kn;
    // The floor counts only when it runs away from the player (near and far floor both in view); the foot of a wall or a fridge does not.
    if (low.length > 200 && fit(low, 'fl', .07, 1) > .2) { t = low.filter(function (p) { return Math.abs(A1 * p.m + B1 - p.fl) < .07 * p.fl + .01; }).map(function (p) { return p.fl; }).sort(function (x, y) { return x - y; }); if (t.length > 150 && t[Math.floor(t.length * .95)] > 1.35 * t[Math.floor(t.length * .05)]) ok = 1; }
    kn = P1.filter(function (p) { var ci = cellOf(p.a, p.e); if (ci < 0 || !OB.cn[ci]) return false; p.kn = OB.map[ci] * p.l; return p.kn > .08; }); 
    if (kn.length > 500) {
      if (ok && (OB.floors || 0) > 3) { t = kn.map(function (p) { return (A1 * p.m + B1) / p.kn; }).sort(function (x, y) { return x - y; })[kn.length >> 1]; if (t < .72 || t > 1.4) ok = 0; }      // does not agree with the room so far
      if (!ok && fit(kn, 'kn', .15, 0) > .45) ok = 3;                                    // no floor in sight: line up with what is already mapped
    }
    if (!ok && OB.fit) { A1 = OB.fit[0]; B1 = OB.fit[1]; ok = 2; } OB.frames = (OB.frames || 0) + 1; if (!ok || ok === 2 && OB.floors > 3) return; if (ok === 1) { OB.floors = (OB.floors || 0) + 1; OB.fit = OB.fit ? [(OB.fit[0] + A1) / 2, (OB.fit[1] + B1) / 2] : [A1, B1]; }
    var sum = {}, cnt = {}; P1.forEach(function (p) { var ci = cellOf(p.a, p.e); if (ci < 0) return; var iv = Math.max(.03, A1 * p.m + B1) / p.l; if (p.fl) iv = Math.max(iv, p.fl / p.l); sum[ci] = (sum[ci] || 0) + iv; cnt[ci] = (cnt[ci] || 0) + 1; });
    for (k in sum) { t = sum[k] / cnt[k]; if (OB.cn[k]) OB.map[k] += (t - OB.map[k]) * (ok === 1 ? .4 : .1); else OB.map[k] = t; if (OB.cn[k] < 200) OB.cn[k]++; }
    var h = Math.atan2(-b[6], -b[7]), hw = Math.atan(wide / f); for (i = 0; i < 16; i++) if (Math.abs(turnTo((i + .5) / 16 * PI * 2, h)) < hw + .1) OB.sec[i] = 1; OB.mapped = 1; OB.col = {}; OB.top = {};
    OB.L.forEach(function (o) { var g = [], u, w; for (u = -.6; u < .7; u += .2) for (w = -.6; w < .7; w += .2) { k = cellOf(o.a + u * o.aw, o.e + w * o.eh); if (k >= 0 && OB.cn[k]) g.push(1 / OB.map[k]); } if (g.length > 12) { g.sort(function (x, y) { return x - y; }); o.d = g[Math.floor(g.length * .4)]; o.sure = 1; } });
  }
  function cellD(a, e) {                       // distance in this direction, 0 when unknown. Above the mapped part a wall is taken to go straight up.
    var k = OB && OB.mapped ? cellOf(a, e) : -1, x, y; if (k < 0) return 0; if (OB.cn[k]) return 1 / OB.map[k]; x = k % GW; y = OB.top[x];
    if (y === undefined) { for (y = GH - 1; y >= 0 && !OB.cn[y * GW + x]; y--); OB.top[x] = y; } if (y < GH / 2 - 14 || e < (y - GH / 2) * STEP) return 0; return Math.cos((y + .5 - GH / 2) * STEP) / OB.map[y * GW + x] / Math.max(.35, Math.cos(e));
  }
  function open1(a) {                          // how far a drone can go in this direction: the farthest mapped cell from just below eye level to 25 degrees up
    var i = Math.floor((a % (PI * 2) + PI * 2) / STEP / 2) % 120, m, e, d; if (!OB.mapped) return 0; if (OB.col[i] !== undefined) return OB.col[i]; for (m = 0, e = -.08; e < .45; e += STEP) { d = cellD((i * 2 + 1) * STEP, e); if (d > m) m = d; } return OB.col[i] = m;
  }
  function read(list, when, wide) {
    var b = poseAt(when), f = 1 / Math.tan(baseFov * PI / 360), seen = [];       // b: where the phone pointed when the picture was taken
    function dir(u, v) { var x = (u - .5) * wide * 2, y = (.5 - v) * wide * 2, r = [b[0] * x + b[3] * y - b[6] * f, b[1] * x + b[4] * y - b[7] * f, b[2] * x + b[5] * y - b[8] * f], l = Math.sqrt(r[0] * r[0] + r[1] * r[1] + r[2] * r[2]); return [Math.atan2(r[0], r[1]), Math.asin(r[2] / l)]; }
    (list ? list.split(';') : []).forEach(function (l) {
      var v = l.split(',').map(Number), K = KIND[v[0]]; if (!K || v.length < 6 || !(v[4] > v[2]) || !(v[5] > v[3]) || v[1] < (K.k === 'person' ? .58 : .42)) return;
      var m = dir((v[2] + v[4]) / 2, (v[3] + v[5]) / 2), x0 = dir(v[2], (v[3] + v[5]) / 2), x1 = dir(v[4], (v[3] + v[5]) / 2), y0 = dir((v[2] + v[4]) / 2, v[3]), y1 = dir((v[2] + v[4]) / 2, v[5]);
      var aw = Math.abs(turnTo(x1[0], x0[0])) / 2, eh = Math.abs(y0[1] - y1[1]) / 2, cut = v[3] < .02 || v[5] > .98 || v[2] < .02 || v[4] > .98; if (aw < .035 || eh < .03 || aw > 1.2) return;
      var d = clamp(K.h / 2 / Math.tan(eh), .5, 12), o = null, bo = 0; if (cut) d = Math.min(d, 2.2);
      OB.L.forEach(function (q) { var ox = Math.min(q.a + q.aw, q.a + turnTo(m[0], q.a) + aw) - Math.max(q.a - q.aw, q.a + turnTo(m[0], q.a) - aw), oy = Math.min(q.e + q.eh, m[1] + eh) - Math.max(q.e - q.eh, m[1] - eh); if (ox <= 0 || oy <= 0) return; var c = ox * oy, r = c / Math.min(4 * q.aw * q.eh, 4 * aw * eh), u = c / (4 * q.aw * q.eh + 4 * aw * eh - c); if ((q.k === K.k ? r > .55 : u > .5) && r > bo) { bo = r; o = q; } });
      if (o && seen.indexOf(o) >= 0) return;
      if (!o) { if (v[1] < .5 || OB.L.length > 24) return; o = { a: m[0], e: m[1], aw: aw, eh: eh, d: d, k: K.k, name: K.n, n: 0, miss: 0, born: G.t }; OB.L.push(o); }
      var w = o.n < 2 ? .6 : .3; o.a += turnTo(m[0], o.a) * w; o.e += (m[1] - o.e) * w; if (!cut || o.n < 2) { o.aw += (aw - o.aw) * w; o.eh += (eh - o.eh) * w; } o.d += (d - o.d) * (cut ? .1 : w); o.n++; o.miss = 0; o.age = 0; if (o.n === 2) { o.born = G.t; play('tap', .25, 1.5); } seen.push(o);
    });
    OB.L = OB.L.filter(function (o) { if (seen.indexOf(o) >= 0) return true; var x = turnTo(o.a, Math.atan2(-b[6], -b[7])), y = o.e - Math.asin(clamp(-b[8], -1, 1)); if (Math.abs(x) + o.aw < Math.atan(wide / f) * .9 && Math.abs(y) + o.eh < Math.atan(wide / f) * .9) o.miss++; return o.miss < (o.n < 4 ? 5 : 14); });      // looked right at it and it was gone: forget it
  }
  function solids() { return OB ? OB.L.filter(function (o) { return o.n > 1; }) : []; }
  function covers(o, a, e) { return Math.abs(turnTo(a, o.a)) < o.aw * .94 && Math.abs(e - o.e) < o.eh * .94; }
  function roomR() { if (OB.mapped) return 14; var L = solids(), m = 0; if (L.length < 2) return 14; L.forEach(function (o) { if (o.k !== 'person') m = Math.max(m, o.d); }); return clamp(m + 1.2, 4, 14); }
  function wallAt(x, y, z) {                   // unit direction: how far a shot flies before something real stops it
    if (!smart()) return { d: 1e9 }; var a = Math.atan2(x, y), e = Math.asin(clamp(z, -1, 1)), r = { d: roomR(), o: null }; if (z < -.03) { var f = -1.45 / z; if (f < r.d) r = { d: f, o: null, fl: 1 }; }
    var m = cellD(a, e), hit = null; if (m) { r = m > 14 ? { d: 1e9 } : { d: m, o: null, fl: r.fl && m > r.d - .5 }; }      // the depth map knows best
    solids().forEach(function (o) { if (!covers(o, a, e)) return; if (m) { if (Math.abs(o.d - m) < .8 + o.d * .2) hit = o; } else if (o.d < r.d) r = { d: o.d, o: o }; }); if (hit) r.o = hit; return r;
  }
  function stops(e, was) { if (!smart()) return null; var l = len(e), a = Math.atan2(e.x, e.y), h = Math.asin(clamp(e.z / Math.max(l, .01), -1, 1)), m = cellD(a, h), r = null; solids().forEach(function (o) { if ((was - (m || o.d)) * (l - (m || o.d)) <= 0 && covers(o, a, h)) r = o; }); if (!r && m && m < 13 && (was - m) * (l - m) <= 0 && Math.abs(was - m) < 2) r = { d: m, name: 'wall', wall: 1 }; return r; }
  function chip(x, y, z, d, o) {               // sparks, dust and a bullet mark that stays on the thing for a while
    burstFx({ x: x * d * .97, y: y * d * .97, z: z * d * .97 }, 5, '#ffe9a0', 2); burstFx({ x: x * d * .97, y: y * d * .97, z: z * d * .97 }, 3, '#9a958c', 1.2); if (o && (o.k === 'person' || o.k === 'pet')) return;
    if (!G.holes) G.holes = []; G.holes.push({ x: x * d, y: y * d, z: z * d, t: 0, c: RAIN[rnd() * 7 | 0] }); if (G.holes.length > (weak ? 14 : 40)) G.holes.shift();
  }
  function steer(e, dt) {                      // drones stay inside the room, rise above what blocks them and keep away from people
    if (!smart()) return; var R = roomR(), L = solids(), i, o, x; if (!e.f.big && e.k !== 'swarm') { if (e.td > R - .4) e.td = Math.max(2.6, R - .4); if (e.d > R) e.d += (R - e.d) * Math.min(1, dt * 3); }
    var far = open1(e.a), m = cellD(e.a, Math.atan2(e.h, e.d)); if (far && e.k !== 'swarm') { far = Math.max(e.f.big ? 5 : 2.6, far - .45); if (e.td > far) e.td = far; if (e.d > far) e.d += (far - e.d) * Math.min(1, dt * 4); }
    if (m && e.d > m + .15 && e.k !== 'swarm') { e.hid = (e.hid || 0) + dt; e.fire = Math.max(e.fire, .55); if (e.hid > 1.4) e.th = Math.min(2.2, Math.max(e.th, e.h + .5)); } else e.hid = 0;      // hidden: wait a moment, then peek over the top
    for (i = 0; i < L.length; i++) { o = L[i]; x = turnTo(e.a, o.a); if (o.k === 'person' || o.k === 'pet') { if (Math.abs(x) < o.aw + .3) { e.ta = o.a + (x < 0 ? -1 : 1) * (o.aw + .55); if (Math.abs(x) < o.aw + .12) e.fire = Math.max(e.fire, .7); } } else if (e.d > o.d + .2 && e.k !== 'swarm' && covers(o, e.a, Math.atan2(e.h, e.d)) && e.wait < 1.2) e.th = Math.max(e.th, Math.tan(Math.min(1, o.e + o.eh)) * e.d + .5); }
  }
  function perch(e, first) {                    // a place just above or behind a real thing
    if (!smart() || e.f.big || e.k === 'swarm') return; var L = solids().filter(function (o) { return o.k !== 'person' && o.k !== 'pet' && o.d > 1 && Math.abs(turnTo(o.a, heading())) < 1.7; }); if (!L.length || rnd() > .7) return;
    var o = L[rnd() * L.length | 0]; e.ta = o.a + (rnd() - .5) * o.aw; e.td = Math.max(2.8, o.d + .5 + rnd()); e.th = clamp(Math.tan(clamp(o.e + o.eh, -1, 1)) * e.td + .15 + rnd() * .6, -.9, 2.3); if (first) { e.a = e.ta; e.d = e.td; e.h = e.th; if (!G.hintT || G.hintT < 0) { G.hint = 'Drone by the ' + o.name.toLowerCase(); G.hintT = 2.4; } }
  }
  function hideBehind(e) {                     // leave out the part of a drone that a nearer real thing covers
    if (!smart()) return false; var h0 = Math.atan2(e.h, e.d), ra = Math.atan(e.f.w * .62 / Math.max(e.d, .6)), any = 0, x, y, x0 = Math.floor((e.a - ra) / STEP), x1 = Math.ceil((e.a + ra) / STEP), y0 = Math.floor((h0 - ra * .8) / STEP), y1 = Math.ceil((h0 + ra * .8) / STEP), cut = [];
    if (OB.mapped) for (y = y0; y < y1; y++) { var st = null; for (x = x0; x <= x1; x++) { var m = x < x1 ? cellD((x + .5) * STEP, (y + .5) * STEP) : 0, on = m && m < e.d - .2; if (on && st === null) st = x; if (!on && st !== null) { cut.push([st, y, x, y + 1]); st = null; } } }
    else solids().forEach(function (o) { if (o.d < e.d - .15 && Math.abs(turnTo(e.a, o.a)) < o.aw + ra) cut.push([(o.a - o.aw) / STEP, (o.e - o.eh) / STEP, (o.a + o.aw) / STEP, (o.e + o.eh) / STEP]); });
    if (!cut.length) return false; c.save(); c.beginPath(); c.rect(-40, -40, W + 80, H + 80);
    cut.forEach(function (q) { var p = [[q[0], q[3]], [q[0], q[1]], [q[2], q[1]], [q[2], q[3]]], z = p.map(function (k) { var a = k[0] * STEP, u = k[1] * STEP, ce = Math.cos(u); proj({ x: Math.sin(a) * ce, y: Math.cos(a) * ce, z: Math.sin(u) }); return P.z > .1 ? [P.x, P.y] : null; }); if (z.indexOf(null) >= 0) return; c.moveTo(z[0][0], z[0][1]); c.lineTo(z[1][0], z[1][1]); c.lineTo(z[2][0], z[2][1]); c.lineTo(z[3][0], z[3][1]); c.closePath(); }); c.clip('evenodd'); return true;
  }
  function box(o) { var x0, y0, x1, y1, ce = Math.cos(o.e); proj({ x: Math.sin(o.a) * ce, y: Math.cos(o.a) * ce, z: Math.sin(o.e) }); if (P.z < .2) return null; x0 = P.x - Math.tan(o.aw) * F / P.z * ce; x1 = 2 * P.x - x0; y0 = P.y - Math.tan(o.eh) * F / P.z; y1 = 2 * P.y - y0; return x1 < 0 || x0 > W || y1 < 0 || y0 > H ? null : [x0, y0, x1, y1]; }
  function cloud3() {                          // while scanning: the room map drawn over the picture, near = yellow, far = blue
    if (!OB.mapped) return; var x, y, h = heading(), n = Math.ceil(1.1 / STEP), hx = Math.round(h / STEP), s = 2.6 * D, st = weak ? 3 : 2, pu = G.t * 5 % 9, up = Math.round(Math.asin(clamp(-B[8], -1, 1)) / STEP), al = Math.min(1, OB.scan > 0 ? 1 : OB.fade); if (al <= 0) return; c.globalAlpha = .75 * al;
    for (y = Math.ceil((up - 24) / st) * st; y < up + 24; y += st) for (x = Math.ceil((hx - n) / st) * st; x < hx + n; x += st) { var a = (x + .5) * STEP, e = (y + .5) * STEP, d = cellD(a, e); if (!d) continue; var ce = Math.cos(e); proj({ x: Math.sin(a) * ce, y: Math.cos(a) * ce, z: Math.sin(e) }); if (P.z < .2 || P.x < 0 || P.x > W || P.y < 0 || P.y > H) continue; var k = d < 1.6 ? 0 : d < 2.6 ? 1 : d < 4 ? 2 : d < 7 ? 3 : 4; c.fillStyle = ['#ff4a2e', '#ffcf1a', '#8df05a', '#35e0ff', '#5b78ff'][k]; var z = s * (k < 2 ? 1.9 : 1.4) * (OB.scan > 0 && Math.abs(d - pu) < .45 ? 2 : 1); c.fillRect(P.x - z / 2, P.y - z / 2, z, z); }
    c.globalAlpha = 1;
  }
  function marks() {                           // bullet marks, then outlines of what the AI knows
    if (smart()) cloud3();
    var i, e, s; (G.holes || []).forEach(function (h) { proj(h); if (P.z < .3) return; s = F / P.z * .035; c.globalAlpha = Math.min(1, (9 - h.t) / 2); s *= 1.7; c.fillStyle = h.c || '#ffcf1a'; c.beginPath(); c.arc(P.x, P.y, s, 0, 7); c.fill(); for (i = 0; i < 6; i++) { c.beginPath(); c.arc(P.x + Math.cos(i * 1.05 + h.x) * s * 1.35, P.y + Math.sin(i * 1.05 + h.x) * s * 1.35, s * (.22 + (i % 3) * .1), 0, 7); c.fill(); } }); c.globalAlpha = 1; if (!smart()) return;
    solids().forEach(function (o) {
      var q = box(o), t = G.t - o.born, fresh = clamp(1 - (t - 1.6), 0, 1), al = OB.scan > 0 ? 1 : .8 * fresh, hot = G.t - (o.hitT || -9) < .25; if (!q) return; if (hot) al = 1; var g = (1 - ease(t / .35)) * 26 * D, l = Math.min(q[2] - q[0], q[3] - q[1]) * .22; c.globalAlpha = al; c.strokeStyle = hot ? '#ffcf1a' : o.k === 'person' ? '#7ff08a' : '#5fe9ff'; c.lineWidth = 2.5 * D; c.beginPath();
      [[q[0] - g, q[1] - g, 1, 1], [q[2] + g, q[1] - g, -1, 1], [q[0] - g, q[3] + g, 1, -1], [q[2] + g, q[3] + g, -1, -1]].forEach(function (p) { c.moveTo(p[0] + l * p[2], p[1]); c.lineTo(p[0], p[1]); c.lineTo(p[0], p[1] + l * p[3]); }); c.stroke();
      if (al > .5) { if (OB.scan > 0 || fresh > 0) { c.globalAlpha = al * .16; c.fillStyle = c.strokeStyle; c.fillRect(q[0], q[1], q[2] - q[0], (q[3] - q[1]) * ease(t / .5)); c.globalAlpha = al; } text(o.k === 'person' ? 'Person, not a target' : o.name + ' ' + o.d.toFixed(1) + ' m', (q[0] + q[2]) / 2, Math.max(20 * D, q[1] - 7 * D), 14, c.strokeStyle, 'center'); } c.globalAlpha = 1;
    });
  }
  function scanning() { return smart() && OB && OB.scan > 0 && G.cam !== 'off' && G.cam !== 'denied'; }
  function senseHud() {
    if (!smart()) return; var i, r = H * .33, cx = W / 2, cy = H / 2;
    if (scanning()) {
      var h = heading(), pc = Math.round((OB.done || 0) * 100), a, l, y; r = H * .36; c.lineCap = 'butt';
      for (i = 0; i < 16; i++) { a = (i + .5) / 16 * PI * 2 - h - PI / 2; l = OB.sec[i] ? 1 : 0; c.strokeStyle = l ? '#35e0ff' : 'rgba(255,255,255,.3)'; c.lineWidth = (l ? 9 : 4) * D; c.beginPath(); c.arc(cx, cy, r, a - PI / 16 + .03, a + PI / 16 - .03); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5 * D; c.beginPath(); for (i = 0; i < 72; i++) { a = i / 72 * PI * 2 - h; l = i % 6 ? 5 : 11; c.moveTo(cx + Math.cos(a) * (r + 10 * D), cy + Math.sin(a) * (r + 10 * D)); c.lineTo(cx + Math.cos(a) * (r + (10 + l) * D), cy + Math.sin(a) * (r + (10 + l) * D)); } c.stroke();
      c.fillStyle = '#ffcf1a'; c.beginPath(); c.moveTo(cx, cy - r + 8 * D); c.lineTo(cx - 9 * D, cy - r + 24 * D); c.lineTo(cx + 9 * D, cy - r + 24 * D); c.fill();
      text(pc + '%', cx, cy + 18 * D, 54, '#fff', 'center'); text(OB.mapped ? 'Turn around slowly' : 'Starting the AI', cx, cy + 46 * D, 19, '#35e0ff', 'center');
      y = 52 * D; text('Scanning your room', 26 * D, y, 30); var L = solids().slice().sort(function (p, q) { return q.born - p.born; }).slice(0, 6); L.forEach(function (o, k) { var t = ease((G.t - o.born) / .3); c.globalAlpha = t; text(o.name + '  ' + o.d.toFixed(1) + ' m', (26 - 30 * (1 - t)) * D, y + (30 + k * 24) * D, 18, k ? '#fff' : '#ffcf1a'); c.globalAlpha = 1; }); return;
    }
    if (G.hintT > 0 && !(G.msgT > 0)) { c.globalAlpha = Math.min(1, G.hintT * 2); text(G.hint, cx, 62 * D, 17, '#5fe9ff', 'center'); c.globalAlpha = 1; }
    if (G.t - OB.warn < 2.2) { c.fillStyle = 'rgba(232,50,31,.85)'; c.fillRect(cx - 130 * D, H * .7 - 22 * D, 260 * D, 32 * D); text('Careful: ' + OB.near.toLowerCase() + ' very close', cx, H * .7, 18, '#fff', 'center'); }
  }

  // ---------- match ----------
  var G = null, page = 'menu', gun, bobT = 0;
  function slot(i) { var g = G && G.mode === 'duel' ? GUNS[i] : tuned(i); return { g: g, ammo: g.mag }; }
  function sk(i) { return G && (G.mode === 'duel' || G.mode === 'arena') ? 0 : S.sk[i]; }        // skills never count against other players
  function start(mode, co) {
    if (loading) return; loading = 1; audio(); art(); size();
    var t = tier(S.rp), L = [['boom', weak ? 512 : 1024, weak ? 512 : 1024]], keep = {}, k, last = mode === 'ranked' ? t : 7;
    GUNS.forEach(function (g, i) { if (i === S.a || i === S.b) L = L.concat(gunList(g.id)); });
    if (mode === 'arena') (R.mode === 'solo' ? ['r'] : ['r', 'b']).forEach(function (t) { for (var f = 0; f < 10; f++) for (var y = 0; y < 12; y += f > 6 ? 3 : 1) L.push(['man_' + t + f + '_' + y, weak ? 130 : 200, weak ? 162 : 250]); });
    else if (mode !== 'duel') for (k in FOES) if (k !== 'nemesis' || last > 4) L = L.concat(foeList(k));
    L.forEach(function (l) { keep[l[0]] = 1; }); for (k in IM) if (!keep[k]) delete IM[k];      // free other weapons
    $('load').className = 'on'; want(L, function () { loading = 0; $('load').className = ''; begin(mode, t, co); });
  }
  // Chosen before a match: enemy health, damage, speed, then rank points earned. Bots use b.
  var DIF = [{ n: 'Easy', t: 'Weaker, slower enemies', hp: .8, dm: .6, sp: .85, rp: .5, b: -3 }, { n: 'Normal', t: 'A fair fight', hp: 1, dm: 1, sp: 1, rp: 1, b: 1 }, { n: 'Hard', t: 'Tougher and faster', hp: 1.15, dm: 1.15, sp: 1.1, rp: 1.4, b: 5 }, { n: 'Extreme', t: 'Good luck, bro', hp: 1.35, dm: 1.35, sp: 1.2, rp: 1.8, b: 10 }];
  function begin(mode, t, co) {
    var vs = mode === 'duel' || mode === 'arena', hp = vs ? 100 : 100 + S.sk[0] * 8, nd = 2 + (vs ? 0 : Math.floor(S.sk[3] / 3)), wv = mode === 'ranked' ? 4 + Math.floor(t / 3) : 0;
    party = 0; G = { mode: mode, t: 0, max: hp, hp: hp, hurtT: 9, foes: [], bolts: [], rockets: [], fx: [], tx: [], tr: [], sh: [], puff: [], score: 0, kills: 0, shots: 0, hits: 0, crit: 0, combo: 0, comboT: 0, tier: t, df: DIF[mode === 'ranked' || mode === 'waves' ? S.dif : 1],
      wave: 0, waves: wv, queue: [], rest: 2, lv: mode === 'ranked' ? t * .38 : 0, time: wv * 45 + 30, spawnT: 1.5, nades: nd, maxN: nd, flashes: 2, slots: [], face: null, cur: 0,
      cool: 0, relT: 0, relL: 1, relS: 0, swapT: .3, swapped: 1, rec: 0, recV: 0, side: 0, slide: 9, aim: 0, lagX: 0, lagY: 0, lagR: 0, vX: 0, vY: 0, vR: 0, roll0: 0, shake: 0, red: 0, white: 0, muz: 0, mark: 0, markC: 0, burst: 0, bT: 0, dirs: [], dp: [], box: null, boxT: 0, msg: mode === 'duel' ? '' : mode === 'arena' ? 'Fight' : 'Look around you', msgT: 2,
      co: co ? { m: {}, done: 0, t: 0, out: 0, said: 0 } : null, me: 0, foe: 0, dead: 0, dhp: 100, eye: null, over: 0, noted: 0 };
    if (co) { G.waves = 6; if (!R) { G = null; show('mp'); return; } R.p.forEach(function (p) { if (p.id !== R.id) G.co.m[p.id] = { hp: 100, score: 0, done: 0, out: 0 }; }); }
    G.slots = [slot(S.a), slot(S.b)]; gun = G.slots[0]; trig = false; setAds(false); A = null; zoom = 1; hasPose = false; offYaw = 0; yaw = pit = 0; lastT = 0; frameAvg = 16; slowT = 0;
    lamp(); if (N) N.play(mode !== 'arena' || !!S.view, mode === 'duel'); senseOn();
    $('hud').className = mode === 'arena' ? 'arena' : OB.scan > 0 ? ' scan' : ''; show('hud'); label(); tune();
    if (vs && !R || mode === 'arena' && !setArena()) { if (!R) { G = null; show('mp'); } else finish(null); }     // the other phone left while pictures loaded
  }
  function label() { $('nade').querySelector('b').textContent = G.nades; $('flash').querySelector('b').textContent = G.flashes; }
  function say(s, t, sub) { G.msgS = G.t; G.msg = s; G.msgT = t || 1.6; G.sub = sub || ''; }

  // Difficulty (G.lv) climbs with rank and with every wave.
  function nextWave() {
    var w = ++G.wave, i, n, pool = [], k, last = G.mode === 'ranked' && w === G.waves, bossK = ''; G.lv = G.mode === 'ranked' ? G.tier * .38 + (w - 1) * .33 : (w - 1) * .4;
    if (G.mode === 'ranked') bossK = last ? (G.tier >= 5 ? 'nemesis' : 'boss') : ''; else if (w % 10 === 0) bossK = 'nemesis'; else if (w % 5 === 0) bossK = 'boss';
    for (k in FOES) if (FOES[k].from <= G.lv) pool.push(k, FOES[k].from > G.lv - 2 ? k : 'scout');      // newer drones turn up more often
    n = Math.min(26, Math.round((bossK ? 2 : 4) + w * .7 + G.lv * .7)); G.queue = []; for (i = 0; i < n; i++) G.queue.push(pool[Math.floor(rnd() * pool.length)]);
    if (bossK) G.queue.splice(Math.floor(n / 2), 0, bossK);
    G.spawnT = .8; G.inWave = 1; say(last ? 'Final wave' : 'Wave ' + w, 2.4, bossK === 'nemesis' ? 'Nemesis is coming' : bossK ? 'Boss incoming' : n + ' drones'); play(bossK ? 'dun' : 'wave', .6);
  }
  function waveDone() {
    if (G.co) { G.co.done = G.wave; coTell(); if (!coNext()) { if (G.wave !== G.co.said) { G.co.said = G.wave; say('Wave ' + G.wave + ' cleared', 2, 'Waiting for your team'); } return; } }
    G.inWave = 0; G.score += 25 * G.wave; if ((G.mode === 'ranked' || G.co) && G.wave >= G.waves) { finish(true); return; }
    G.rest = 4; G.hp = Math.min(G.max, G.hp + 35); if (G.nades < G.maxN) G.nades++; if (G.wave % 2 === 0 && G.flashes < 2) G.flashes++; label(); G.slots.forEach(function (s) { if (s !== gun) s.ammo = s.g.mag; });
    say('Wave ' + G.wave + ' cleared', 2, '+' + 25 * G.wave + ' score, energy back'); play('tada', .4);
  }
  // Drone team: everybody fights drones in their own room. The next wave starts when the whole team is done; whoever is out comes back then.
  // Messages: t|wave cleared|energy|score|out
  function coTell() { if (G && G.co && T) tell(['t', G.co.done, Math.round(G.hp / G.max * 100), G.score, G.co.out ? 1 : 0].join('|')); }
  function team1() { return R ? R.p.filter(function (p) { return p.id !== R.id && !p.away; }) : []; }
  function coNext() { return team1().every(function (p) { var m = G.co.m[p.id]; return m && (m.done >= G.wave || m.out && G.co.done >= G.wave); }); }
  function coStep(dt) {
    var o = G.co; if (G.over) return; if ((o.t -= dt) <= 0) { o.t = .7; coTell(); }
    if (o.out) { var L = team1(); if (!L.length || L.every(function (p) { return o.m[p.id] && o.m[p.id].out; })) { finish(false); return; } if (L.some(function (p) { return o.m[p.id] && !o.m[p.id].out && o.m[p.id].done >= G.wave; }) && L.every(function (p) { var m = o.m[p.id]; return m && (m.done >= G.wave || m.out); })) { o.out = 0; G.dead = 0; G.hp = G.max; o.done = G.wave; G.foes.length = G.queue.length = G.bolts.length = 0; G.big = null; coTell(); say('You are back!', 2, 'Your team did it'); } }
  }
  function mates() { var y = 96 * D; R && R.p.forEach(function (p) { if (p.id === R.id) return; var m = G.co.m[p.id] || { hp: 100, score: 0 }; text(p.name + (p.away ? ', reconnecting' : m.out ? ', resting' : m.done >= G.wave ? ', done' : ''), 24 * D, y, 15, p.away || m.out ? '#c9cfe0' : '#7ff0e6'); c.fillStyle = 'rgba(11,18,54,.7)'; c.fillRect(24 * D, y + 4 * D, 96 * D, 7 * D); c.fillStyle = '#5fd26a'; c.fillRect(24 * D, y + 4 * D, 96 * D * m.hp / 100, 7 * D); y += 30 * D; }); if (G.co.out) text('Resting. Your team can bring you back!', W / 2, H * .62, 22, '#ffcf1a', 'center'); }
  function spawn(kind, from) {
    var f = FOES[kind], a = from ? from.a + (rnd() - .5) * .5 : heading() + (rnd() - .5) * (G.lv < 1 ? 2 : G.lv < 3 ? 3.6 : 6.2), d = from ? from.d : 7 + rnd() * 5 + (f.big ? 3 : 0), k = (1 + G.lv * .1) * G.df.hp;
    var e = { k: kind, f: f, hp: f.hp * k, max: f.hp * k, a: a, d: d, h: from ? from.h : -.2 + rnd() * 2.4, ta: a, td: d, th: 1, wait: 0, x: 0, y: 0, z: 0, vt: 0, vr: -1.5, vz: 0, gx: 0, gz: 0, lean: 0, lv: 0, nod: 0, nv: 0, face: 0, rot: 0, spin: 0, push: 0, st: 'patrol', dodge: 1, aimT: 0, born: 0, hit: 0, fire: 1.5 + rnd() * 2, ph: rnd() * 6, die: 0, stun: 0, vol: 0, volT: 0, call: 6 };
    if (!from) perch(e, 1); place(e); G.foes.push(e); burstFx(e, 10, '#7fe3ff', 3); G.fx.push({ x: e.x, y: e.y, z: e.z, vx: 0, vy: 0, vz: 0, t: 0, l: .35, ring: 1, s: f.w * .5 }); if (f.big) G.big = e;
  }
  function place(e) { e.x = Math.sin(e.a) * e.d; e.y = Math.cos(e.a) * e.d; e.z = e.h + (e.die ? 0 : Math.sin(G.t * 1.7 + e.ph) * .07 + Math.sin(G.t * 2.9 + e.ph * 2) * .04); }

  // ---------- drone flight ----------
  // Drones have weight: they speed up and brake within a limit, lean into the move, get pushed by small gusts and settle again.
  // vt = sideways, vr = away from the player, vz = up, all in metres per second.
  function brake(left, top, acc) { return clamp((left < 0 ? -1 : 1) * Math.sqrt(1.1 * acc * Math.abs(left)), -top, top); }      // the speed from which it can still stop in time
  function fly1(e, dt, rage) {
    var f = e.f, sp = e.stun ? .01 : f.spd * G.df.sp * (1 + G.lv * .06) * (rage ? 1.4 : 1) * (e.st === 'evade' ? 1.7 : 1), acc = sp * (f.big ? 1.3 : 2.4) + .6, n = Math.ceil(dt / .02), h = dt / n, swarm = e.k === 'swarm', gust = f.big ? 2.5 : 7;
    while (n--) {
      e.gx += ((rnd() - .5) * gust * 6 - e.gx * 2) * h; e.gz += ((rnd() - .5) * gust * 4 - e.gz * 2) * h;
      var d = Math.max(1.5, e.d), ax = clamp((brake(turnTo(e.ta, e.a) * d, sp, acc) - e.vt) * 4, -acc, acc), ar = clamp((brake(e.td - e.d, sp * (swarm ? .85 : .6), acc) - e.vr) * 4, -acc, acc), az = clamp((brake(e.th - e.h, sp * .5, acc) - e.vz) * 4, -acc, acc); if (e.stun) az -= 1.2 * Math.sin(G.t * 9);
      e.vt += (ax + e.gx * .35) * h; var ps = e.push * Math.min(1, 9 * h); e.push -= ps; e.vr += ar * h + ps; e.vz += (az + e.gz * .25) * h;
      var lean = clamp(ax * .09 + e.vt * .13, -1, 1), nod = clamp(ar * .07 + e.vr * .06, -.8, .8);
      e.lv += ((lean - e.lean) * 70 - e.lv * 11) * h; e.lean += e.lv * h; e.nv += ((nod - e.nod) * 60 - e.nv * 10) * h; e.nod += e.nv * h; e.face += (clamp(e.vt / 3.4 + e.lean * .3, -1, 1) - e.face) * Math.min(1, h * 7);
      e.a += e.vt / d * h; e.d = Math.max(.6, e.d + e.vr * h); e.h = clamp(e.h + e.vz * h, -1.2, 4.5);
    }
  }
  // What a drone wants to do: patrol, attack, flank, guard a friend, regroup, retreat or evade. They only react to what they could notice.
  function mind(e, dt, alive) {
    var lvl = DIF.indexOf(G.df), h = heading(), i, o; e.dodge -= dt; e.wait -= dt; if (e.k === 'swarm') { if (e.born > 1.5) { e.td = 0; e.th = 0; e.ta = e.a + Math.sin(e.born * 3 + e.ph) * .12; } else if (e.wait <= 0) { e.wait = 1; e.ta = e.a + (rnd() - .5) * .8; } return; }
    if (!e.f.big && !e.stun && lvl > 0) {       // the player's aim rests on it: after a reaction time it may slip aside
      var on = Math.abs(turnTo(e.a, h)) < (e.f.r + .2) / e.d && Math.abs(Math.atan2(e.z, e.d) - Math.asin(clamp(-B[8], -1, 1))) < (e.f.r + .3) / e.d; e.aimT = on ? e.aimT + dt : Math.max(0, e.aimT - dt * 2);
      if (e.aimT > [9, .8, .55, .4][lvl] && e.dodge <= 0) { e.aimT = 0; e.dodge = 2.4 + rnd(); if (rnd() < [0, .4, .6, .75][lvl]) { i = rnd() < .5 ? -1 : 1; e.st = 'evade'; e.wait = .7; e.ta = e.a + i * (1.3 + rnd()) / Math.max(2, e.d); e.th = clamp(e.h + (rnd() - .4) * 1.4, -.4, 2.6); e.vt += i * .6; return; } }
    }
    if (e.wait > 0) return; e.wait = (1 + rnd() * 2) / (1 + G.lv * .08); var far = e.k === 'marks' ? 10 + rnd() * 2 : 4.5 + rnd() * 6 + (e.f.big ? 3 : 0), pal = null, front = 0;
    G.foes.forEach(function (q) { if (q === e || q.die) return; if (!q.f.big && q.k !== 'shield' && q.k !== 'swarm' && (!pal || Math.abs(turnTo(q.a, e.a)) < Math.abs(turnTo(pal.a, e.a)))) pal = q; if (Math.abs(turnTo(q.a, h)) < .6 && q.k !== 'swarm') front++; });
    if (!e.f.big && lvl > 0 && !e.ran && e.hp < e.max * .35) { e.ran = 1; e.st = 'retreat'; e.ta = e.a + (rnd() < .5 ? -1 : 1) * .5; e.td = Math.min(12, e.d + 4); e.fire = Math.max(e.fire, 1.6); e.wait = 2; perch(e); return; }
    if (e.k === 'shield' && pal && rnd() < .75) { e.st = 'guard'; e.ta = pal.a; e.td = Math.max(3, pal.d - 1.4); e.th = pal.h; e.wait = .8; return; }      // stands in front of a friend
    if (front && !e.f.big && G.lv > .3 && rnd() < .4) { e.st = 'flank'; i = turnTo(e.a, h) < 0 ? -1 : 1; e.ta = h + i * (.75 + rnd() * .6); e.td = 4 + rnd() * 3; e.th = rnd() * 2; e.wait = 1.6; return; }      // somebody else keeps the player busy
    if (pal && alive > 3 && rnd() < .15) { e.st = 'regroup'; e.ta = pal.a + (rnd() < .5 ? -1 : 1) * 1.6 / Math.max(2, pal.d); e.td = pal.d + .4; e.th = pal.h + .3; return; }
    e.st = e.fire < 1.2 ? 'attack' : 'patrol'; e.ta = e.a + (rnd() - .5) * 1.6 - (Math.abs(turnTo(e.a, h)) > 1.7 ? turnTo(e.a, h) * .4 : 0); e.td = far; e.th = -.3 + rnd() * 2.8; perch(e);
  }
  function fall1(e) { e.die = .001; e.vz = 2.4; e.vt *= .6; e.vr = Math.max(.4, e.vr); e.spin = (rnd() < .5 ? -1 : 1) * (e.f.big ? 5 : 8 + rnd() * 5); e.lean = 0; }
  function crash(e, dt) {                       // out of the game: a hop, a dizzy tumble to the floor and a burst of confetti
    e.die += dt; e.vz -= 7.5 * dt; e.h += e.vz * dt; e.a += e.vt * dt / Math.max(1.5, e.d); e.d = Math.max(1, e.d + e.vr * dt); e.rot += e.spin * dt; place(e); e.tail = (e.tail || 0) - dt;
    if (e.tail <= 0) { e.tail = weak ? .12 : .05; G.fx.push({ x: e.x, y: e.y, z: e.z, vx: (rnd() - .5) * .4, vy: (rnd() - .5) * .4, vz: 1.2, t: 0, l: .6, puff: 1, c: RAIN[rnd() * 7 | 0], s: e.f.w * (.07 + rnd() * .06) }); }
    if (e.h > -1.25 && e.die < 1.6) return false; confetti(e, 14); boom(e, e.f.w * .4); if (!e.f.big && (G.mode === 'waves' || G.mode === 'ranked') && rnd() < .2) gift(e); return true;
  }
  // Presents: some drones drop one. Shoot it to open it.
  var GIFT = [['+40 energy', '#5fd26a'], ['+1 bomb', '#ff9d3a'], ['Turbo laser', '#5ab4ff']];
  function gift(e) { if (!G.gifts) G.gifts = []; if (G.gifts.length > 2) return; var d = clamp(e.d, 2.6, 7); G.gifts.push({ x: Math.sin(e.a) * d, y: Math.cos(e.a) * d, z: -.7, t: 0, k: rnd() * 3 | 0 }); }
  function open2(o) { G.gifts.splice(G.gifts.indexOf(o), 1); confetti(o, 16); play('coin', .6); if (o.k === 0) G.hp = Math.min(G.max, G.hp + 40); else if (o.k === 1) { G.nades++; label(); } else G.turbo = 8; say(GIFT[o.k][0], 1.3); }
  function cube(x, y, s, col, a) {              // a spinning present box with a ribbon
    var co = Math.abs(Math.cos(a)), w = s * (.75 + co * .25); c.fillStyle = 'rgba(11,18,54,.9)'; c.fillRect(x - w - 3 * D, y - s - 3 * D, w * 2 + 6 * D, s * 2 + 6 * D); c.fillStyle = col; c.fillRect(x - w, y - s, w * 2, s * 2); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x - w, y - s, w * 2, s * .5); c.fillStyle = '#fff'; c.fillRect(x - s * .17 + Math.sin(a) * w * .5, y - s, s * .34, s * 2); c.fillRect(x - w, y - s * .17, w * 2, s * .34);
    c.strokeStyle = '#fff'; c.lineWidth = s * .2; c.beginPath(); c.arc(x - s * .28, y - s * 1.2, s * .26, 0, 7); c.moveTo(x + s * .54, y - s * 1.2); c.arc(x + s * .28, y - s * 1.2, s * .26, 0, 7); c.stroke();
  }
  // The nearest drone hums: louder when close, higher when it comes nearer, from the side where it is.
  var humN = null; function hum() {
    if (!ac || !ac.createBiquadFilter) return; var e = null, on = G && !G.over && !A && S.snd; if (on) G.foes.forEach(function (o) { if (!o.die && (!e || o.d < e.d)) e = o; }); if (!humN) { if (!e) return; var o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; o.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.value = 420; g.gain.value = 0; o.connect(l); l.connect(g); if (p) { g.connect(p); p.connect(ac.destination); } else g.connect(ac.destination); o.start(0); humN = { o: o, g: g, p: p }; }
    var t = ac.currentTime; humN.g.gain.setTargetAtTime(e ? clamp(.16 / Math.max(1.5, e.d), 0, .07) : 0, t, .08); if (!e) return; humN.o.frequency.setTargetAtTime((e.f.big ? 58 : 96) * (1 - e.vr * .035) * (1 + Math.abs(e.lean) * .18), t, .06); if (humN.p) humN.p.pan.setTargetAtTime(clamp(Math.sin(turnTo(e.a, heading())), -1, 1) * .8, t, .06);
  }

  function burstFx(e, n, col, sp) {
    if (G.fx.length > (weak ? 50 : 150)) return; if (weak) n = Math.ceil(n / 2);
    for (var i = 0; i < n; i++) G.fx.push({ x: e.x, y: e.y, z: e.z, vx: (rnd() - .5) * sp * 2, vy: (rnd() - .5) * sp * 2, vz: (rnd() - .3) * sp * 2, t: 0, l: .35 + rnd() * .5, c: col, s: .04 + rnd() * .07 });
  }
  function boom(e, r) {
    burstFx(e, 14, '#ffcf1a', 5); burstFx(e, 8, '#5ab4ff', 4);
    G.fx.push({ x: e.x, y: e.y, z: e.z, vx: 0, vy: 0, vz: .5, t: 0, l: .75, sheet: 1, s: r * 1.5, r: rnd() * 6 }); G.fx.push({ x: e.x, y: e.y, z: e.z, vx: 0, vy: 0, vz: 0, t: 0, l: .4, ring: 1, s: r * 1.2 });
    G.shake = Math.max(G.shake, .6); play('boom', clamp(3.5 / Math.max(3, len(e)), .2, .9), .85 + rnd() * .3);
  }
  function guarded(e) { return e.k === 'shield' && !e.stun && e.fire > .7; }      // its plate drops just before it fires
  function hurt(e, dmg, crit, blast) {
    if (e.die) return; dmg *= 1 + sk(1) * .04; var g = guarded(e) && !blast; if (g) { dmg *= .2; crit = 0; e.ping = .15; play('shield', .3); }
    e.hp -= dmg; e.hit = .1; e.push = Math.min(2.4, e.push + dmg / 40 * (e.f.big ? .3 : 1)); e.lv += (rnd() - .5) * 7; G.mark = .16; G.markC = crit; if (crit) G.crit++; if (e.k === 'marks' && e.fire < 1.1) e.fire = 2;      // breaks its aim
    proj(e); if (G.tx.length < 14) G.tx.push({ x: P.x + (rnd() - .5) * 40 * D, y: P.y - 20 * D, t: 0, s: Math.max(1, Math.round(dmg)), c: crit, g: g }); if (!g) play(crit ? 'crit' : 'hit', .35);
    if (e.hp <= 0) {
      fall1(e); if (G.big === e) G.big = null; G.kills++; G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 4; if (e.f.big) play('nooo', .7); else { oof(.6); combo(G.combo); }
      G.score += Math.round(e.f.pts * (1 + Math.min(8, G.combo - 1) * .25)); confetti(e, 10); play('boing', .35); buzz(40);
      if (e.f.big) say(e.k === 'nemesis' ? 'Nemesis has left the chat' : 'Boss got bonked', 2); else if (G.combo > 1 && G.msgT < .4) say(['', '', 'Double bonk', 'Triple bonk', 'Mega bonk'][G.combo] || G.combo + ' in a row, bro', 1);
    }
  }
  function splash(p, r, dmg) {
    boom(p, r * .7); dmg *= 1 + sk(3) * .08; var near = len(p);
    G.foes.slice().forEach(function (e) { var w = smart() ? cellD(Math.atan2(e.x, e.y), Math.asin(clamp(e.z / Math.max(len(e), .1), -1, 1))) : 0; if (w && near < w + .2 && len(e) > w + .5) return;      // safe behind something real
      var dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - e.f.r; if (d < r) hurt(e, dmg * (1 - .6 * Math.max(0, d) / r), 0, 1); });
  }

  // ---------- shooting ----------
  var trig = false, ads = false;
  function pull(on) {
    if (!G || G.over) return; if (on && !trig) { trig = true; if (!gun.g.auto) G.want = .25; } else if (!on) trig = false;
  }
  function setAds(v) { if (v !== ads) play('scope', .5); ads = v; $('ads').keep = v; $('ads').className = v ? 'dn' : ''; }
  function reload() { if (G && !G.dead && !G.over && G.relT <= 0 && G.swapT <= 0 && gun.ammo < gun.g.mag) { G.relT = G.relL = gun.g.rel * (1 - sk(2) * .05); G.relS = 0; G.burst = 0; } }
  function swap() { if (!G || G.dead || G.swapT > 0) return; G.swapT = .5; G.relT = 0; G.burst = 0; G.swapped = 0; play('swap', .5); }
  function shoot() {
    var g = gun.g, i, n = g.pel || 1, sp = g.spr * (ads ? (g.lens ? .02 : .4) : 1) + (g.auto ? Math.min(G.heat || 0, 1) * .012 * (ads ? .5 : 1) : 0);
    gun.ammo--; G.shots++; G.heat = Math.min(1, (G.heat || 0) + .12); G.muz = .06; G.recV += g.kick * (ads ? 5 : 8); G.side = (rnd() - .5) * g.kick; G.slide = 0; G.shake = Math.max(G.shake, g.kick * .16);
    play(g.id, SHOTVOL[g.id] || .8, .95 + rnd() * .1); G.fv = rnd() * 3 | 0; if (G.puff.length < (weak ? 4 : 10)) G.puff.push({ t: 0, r: rnd() * 6, s: .5 + g.kick * .4, vx: (rnd() - .5) * .1 }); buzz(g.kick > 1 ? 45 : 14);
    if (A && G.t - (G.told || 0) > .06) { G.told = G.t; tell('s|' + A.me.id + '|' + g.i); }
    if (g.id !== 'rocket' && !g.pierce && G.sh.length < 12) G.sh.push({ x: 0, y: 0, vx: 260 + rnd() * 160, vy: -320 - rnd() * 120, r: 0, t: 0, c: RAIN[rnd() * 7 | 0] });
    if (g.boom && G.mode !== 'duel') { var v = 22; G.rockets.push({ x: -B[6] * .6, y: -B[7] * .6, z: -B[8] * .6, vx: -B[6] * v, vy: -B[7] * v, vz: -B[8] * v, t: 0, r: g.boom, d: g.dmg, gi: g.i }); return; }
    if (G.mode === 'duel') { G.tr.push({ x: W / 2, y: H / 2, t: 0 }); duelShot(g); return; }
    var any = 0, dl = [];
    for (i = 0; i < n; i++) {
      var an = rnd() * PI * 2, ra = Math.sqrt(rnd()) * sp, u = Math.cos(an) * ra, w = Math.sin(an) * ra, best = null, bd = 1e9, bc = 0;
      var x = -B[6] + B[0] * u + B[3] * w, y = -B[7] + B[1] * u + B[4] * w, z = -B[8] + B[2] * u + B[5] * w, l = Math.sqrt(x * x + y * y + z * z); x /= l; y /= l; z /= l;
      if (G.tr.length < 14) G.tr.push({ x: W / 2 + u * F, y: H / 2 - w * F, t: 0, b: g.pierce });
      if (A) { var ah = arenaHit(x, y, z), aq = null; if (ah) { any = 1; dl.forEach(function (o) { if (o.e === ah.e) aq = o; }); if (!aq) dl.push(aq = { e: ah.e, d: 0, c: 0 }); aq.d += g.dmg * .8 * (ah.c ? 1.75 : 1) * (g.pel ? clamp(6 / ah.d, .2, 1) : 1); if (ah.c) aq.c = 1; } else if (A.ray < 60) burstFx({ x: x * A.ray * .98, y: y * A.ray * .98, z: z * A.ray * .98 }, 2, '#ffe9a0', 1.4); if (ah) burstFx({ x: x * ah.d * .97, y: y * ah.d * .97, z: z * ah.d * .97 }, 3, '#ff8a7a', 1.6); continue; }
      var wa = wallAt(x, y, z), wd = wa.d; if (wa.o) wa.o.hitT = G.t;      // real objects, walls and the floor stop bullets
      if (g.pierce) { G.foes.forEach(function (e) { var al = e.x * x + e.y * y + e.z * z, off = Math.sqrt(Math.max(0, e.x * e.x + e.y * e.y + e.z * e.z - al * al)); if (!e.die && al > 0 && al < wd + .3 && off < e.f.r * 1.12 + al * .006) { any = 1; dl.push({ e: e, d: g.dmg * (off < e.f.r * .4 ? 1.75 : 1), c: off < e.f.r * .4 ? 1 : 0 }); } }); if (wd < 99) chip(x, y, z, wd, wa.o); continue; }
      G.foes.forEach(function (e) {
        if (e.die) return; var al = e.x * x + e.y * y + e.z * z; if (al < 0 || al > bd || al > wd + .3) return;
        var off = Math.sqrt(Math.max(0, e.x * e.x + e.y * e.y + e.z * e.z - al * al)), r = e.f.r * 1.12 + al * (wd < 1e8 ? .014 : .006); if (off < r) { best = e; bd = al; bc = off < r * .36 ? 1 : 0; }
      });
      (G.gifts || []).slice().forEach(function (o) { var a3 = o.x * x + o.y * y + o.z * z; if (a3 > 0 && a3 < bd && o.x * o.x + o.y * o.y + o.z * o.z - a3 * a3 < .2) { any = 1; open2(o); } });
      for (var b = G.bolts.length - 1; b >= 0; b--) { var o = G.bolts[b], a2 = o.x * x + o.y * y + o.z * z, f2 = o.x * o.x + o.y * o.y + o.z * o.z - a2 * a2; if (a2 > 0 && a2 < bd && a2 < wd && f2 < .1) { burstFx(o, 6, '#ff6a1f', 2); G.bolts.splice(b, 1); G.score += 2; break; } }
      if (best === null && wd < 99) chip(x, y, z, wd, wa.o);
      if (best !== null) { any = 1; var q0 = null; dl.forEach(function (o) { if (o.e === best) q0 = o; }); if (!q0) dl.push(q0 = { e: best, d: 0, c: 0 }); q0.d += g.dmg * (bc ? 1.75 : 1) * (g.pel ? Math.max(.35, Math.min(1, 8 / bd)) : 1); if (bc) q0.c = 1; burstFx({ x: x * bd * .94, y: y * bd * .94, z: z * bd * .94 }, 2, '#fff', 1.6); }
    }
    if (any) G.hits++;
    dl.forEach(function (o) { if (A) strike(A.me, o.e, g.i, o.d, o.c); else hurt(o.e, o.d, o.c); });
  }
  function throwIt(kind) {
    if (!G || G.dead || G.over || !G[kind] || !armed() || G.runT > 0) return; G[kind]--; label(); buzz(20); play('slip', .3);
    var v = 11; G.rockets.push({ x: -B[6], y: -B[7], z: -B[8] - .2, vx: -B[6] * v, vy: -B[7] * v, vz: -B[8] * v + 2, g: 9, t: 0, fuse: G.mode === 'duel' && seesFoe() ? clamp((foeFar(G.eye) - 1) / v, .12, .75) : .75, r: 3.4, d: 140, kind: kind });
  }
  function pop(r) {
    if (A) { arenaBlast(r); return; }
    if (r.kind === 'flashes') {
      G.white = .5; play('boom', .5, 1.8); G.foes.forEach(function (e) { e.fire = Math.max(e.fire, 3.5); e.stun = 3.5; });
      if (G.mode === 'duel' && bombNear(r)) tell('F');
    } else if (G.mode === 'duel') { boom(r, r.r * .5); if (bombNear(r)) { tell('G'); G.mark = .16; } }
    else splash(r, r.r, r.d);
  }
  function damage(d, e) {
    if (G.dead || G.over) return; if (G.hp >= 30 && G.hp - d < 30 && G.hp - d > 0) play('nope', .5); G.hp -= d; G.hurtT = 0; for (var i9 = 0; i9 < 3; i9++) { var sd1 = rnd() * 4 | 0, al = rnd(); if (!G.spl) G.spl = []; if (G.spl.length < 14) G.spl.push({ x: sd1 < 2 ? al : sd1 - 2, y: sd1 < 2 ? sd1 : al, s: .06 + rnd() * .07, a: rnd() * 6, c: RAIN[rnd() * 7 | 0], t: 0 }); } G.shake = Math.max(G.shake, .3); buzz(60); play('hurt', .7);
    if (e) G.dirs.push({ x: e.x, y: e.y, z: e.z, t: 1.2 });
    if (G.hp <= 0 && G.co && !G.co.out) { G.hp = 0; G.co.out = 1; G.dead = 9999; trig = false; setAds(false); oof(.9); G.bolts.length = 0; coTell(); return; }
    if (G.hp <= 0) { G.hp = 0; if (G.mode === 'ranked' || G.mode === 'waves') finish(false); else if (G.mode === 'practice') { G.hp = G.max; oof(.9); say('Oof! Energy restored', 2); } }
  }

  // ---------- two-phone duel ----------
  // Messages: Y ready / H gun head / G bomb / F bubbles / S energy / K (I am out)
  // Only the friend you chose can be hit. Before the match each phone looks at the friend for a moment and remembers the colours of their
  // clothes as 16 numbers (12 colours, 4 greys). Nothing else is kept: no picture, no face. Everybody whose clothes do not match is ignored.
  var foeName = '', foeRp = 0, FRESH = 380;
  function alike(a, b) { for (var i = 0, t = 0; i < 16; i++) t += Math.min(a[i], b[i]); return t / 100; }
  function tan2(e) { return 2 * e.wide / e.crop * Math.tan(baseFov * PI / 360); }      // picture width as a tangent
  function aimIn(e) {                           // where the crosshair points now, inside the picture the phone took a moment ago
    var b = e.b, x = -B[6], y = -B[7], z = -B[8], w = -(x * b[6] + y * b[7] + z * b[8]), t = tan2(e); if (w < .2) return [9, 9]; return [.5 + (x * b[0] + y * b[1] + z * b[2]) / w / t, .5 - (x * b[3] + y * b[4] + z * b[5]) / w / t];
  }
  function foeFar(e) { return clamp(1.4 / Math.max(.02, (e.y1 - e.y0) * tan2(e)), .5, 15); }
  function seesFoe() { return !!(G.eye && G.eye.on && Date.now() - G.eye.at < 700); }
  function held() { return !!(G && (G.lost || R && R.p.some(function (p) { return p.away; }))); }
  function readEye() {
    var now = Date.now(), s = N ? N.eye() : '', i, L = []; OB.hist.push({ t: now, b: B.slice() }); while (OB.hist.length > 2 && now - OB.hist[0].t > 1800) OB.hist.shift();
    if (s === 'fail') { if (!G.noted) { G.noted = 1; say('Person detection cannot run on this phone', 5); } return; } if (!s) return;
    var a = s.split('|'), age = +a[4]; if (a.length < 6 || a[5] === G.eyeId) return; G.eyeId = a[5];      // the same picture as last time
    (a[0] ? a[0].split(';') : []).forEach(function (l) { var v = l.split(','), h = (v[5] || '').split('.').map(Number); if (h.length === 16 && +v[2] > +v[0]) L.push({ x0: +v[0], y0: +v[1], x1: +v[2], y1: +v[3], h: h }); });
    var base = { on: false, crop: +a[1], wide: +a[2], at: now - age, b: poseAt(now - age - 40) }; if (!G.sig) { learn(L, base); return; }
    var best = null, second = 0; L.forEach(function (p) { p.s = alike(p.h, G.sig); if (!best || p.s > best.s) { second = best ? best.s : 0; best = p; } else second = Math.max(second, p.s); }); G.crowd = L.length;
    if (best && best.s >= G.thr && second >= G.thr && best.s - second < .07) { G.mix = G.t; best = null; }                // two people look the same: never guess
    if (best && best.s >= G.thr) { for (i in best) base[i] = best[i]; base.on = true; G.eye = base; if (best.s > G.thr + .1) for (i = 0; i < 16; i++) G.sig[i] += (best.h[i] - G.sig[i]) * .02; }
    else if (!G.eye || now - G.eye.at > 700) G.eye = base;
  }
  function learn(L, base) {
    var c = null; L.forEach(function (p) { if (p.x0 < .5 && p.x1 > .5 && p.y0 < .6 && p.y1 > .4 && p.y1 - p.y0 > .35 && (!c || p.y1 - p.y0 > c.y1 - c.y0)) c = p; }); base.on = false; G.eye = base;
    if (!c) { G.seen1 = Math.max(0, (G.seen1 || 0) - 1); return; } if (!G.pics) G.pics = []; if (G.pics.length && alike(G.pics[G.pics.length - 1], c.h) < .5) G.pics = []; G.pics.push(c.h); G.box1 = c; play('tap', .2, 1 + G.pics.length * .08); if (G.pics.length < 8) return;
    var m = [], i, low = 1; for (i = 0; i < 16; i++) m[i] = G.pics.reduce(function (t, h) { return t + h[i]; }, 0) / G.pics.length; G.pics.forEach(function (h) { low = Math.min(low, alike(h, m)); }); G.thr = clamp(low - .16, .5, .62); G.sig = m; play('level', .4); buzz(60); tell('Y'); say('Got it', 1.4, G.foeOk ? '' : 'Waiting for ' + foeName); ready2();
  }
  function ready2() { if (G.sig && G.foeOk && !G.go) { G.go = 1; G.goAt = G.t + 3; G.safe = G.t + 3.5; say('Get ready', 2.6, 'Only ' + foeName + ' can be hit'); } }
  function armed() { return G.mode !== 'duel' || !!(G.go && G.t > G.goAt && !held()); }
  function duelShot(g) {
    var e = G.eye; if (!e || !e.on || Date.now() - e.at > FRESH || G.foeDown > 0) return; var u = aimIn(e), m = .015, head = u[1] < e.y0 + (e.y1 - e.y0) * .2; if (u[0] < e.x0 - m || u[0] > e.x1 + m || u[1] < e.y0 - m || u[1] > e.y1 + m) return;
    if (!ads && g.lens && rnd() < .6) return;                  // unscoped sniping stays unreliable
    G.hits++; G.mark = .16; G.markC = head; if (head) G.crit++; play(head ? 'crit' : 'hit', .4); puffOn(head ? 1.2 : .8, RAIN[rnd() * 7 | 0]); tell('H ' + GUNS.indexOf(g) + ' ' + (head ? 1 : 0));
  }
  function bombNear(r) {                        // a bomb counts only when the friend was seen a moment ago and it burst close to them
    if (!seesFoe()) return false; var e = G.eye, x = ((e.x0 + e.x1) / 2 - .5) * tan2(e), y = (.5 - (e.y0 + e.y1) / 2) * tan2(e), b = e.b, v = [b[0] * x + b[3] * y - b[6], b[1] * x + b[4] * y - b[7], b[2] * x + b[5] * y - b[8]], l = Math.sqrt(1 + x * x + y * y), d = foeFar(e); return Math.sqrt(Math.pow(v[0] / l * d - r.x, 2) + Math.pow(v[1] / l * d - r.y, 2) + Math.pow(v[2] / l * d - r.z, 2)) < 2.2;
  }
  // The phone that is hit is its own referee: it refuses hits that come faster than that blaster can fire.
  function fair(who, key, gap) { var q = who.ref || (who.ref = {}), t = Date.now() / 1000, o = q[key] || (q[key] = { c: gap * 3, t: t }); o.c = Math.min(gap * 3 + .3, o.c + (t - o.t)); o.t = t; if (o.c < gap) return false; o.c -= gap; return true; }
  function duelMsg(a) {
    if (a[0] === 'Y') { G.foeOk = 1; ready2(); return; }
    if (a[0] === 'B') { heardMeme(a[1]); return; } if (!G.go) return;
    if (a[0] === 'K') { G.me++; G.kills++; G.dhp = 0; G.foeDown = 3; puffOn(2, '#ffcf1a'); puffOn(1.6, '#ff7ab8'); G.score += 100; say('Bonk!', 2, foeName); oof(.8); play('level', .4); if (G.me >= 5) finish(true); return; }
    if (a[0] === 'S') { G.dhp = Math.max(0, Math.min(100, parseInt(a[1], 10) || 0)); return; }
    if (G.dead || held()) return;
    if (a[0] === 'F') { if (fair(G, 'F', .8)) G.white = 2; return; }
    var g = GUNS[parseInt(a[1], 10)], d = a[0] === 'G' ? 60 : a[0] === 'H' && g ? g.dmg * (g.pel ? 5 : 1) * (a[2] === '1' ? 1.5 : 1) * .8 : 0;
    if (!d || G.t < (G.safe || 0) || !fair(G, a[0] === 'G' ? 'G' : g.id, a[0] === 'G' ? .7 : g.burst ? .1 : g.gap * .7)) return; damage(d);
    if (G.hp <= 0) { G.foe++; G.dead = 3; trig = false; say('Oof! You got bonked', 3); oof(.9); tell('K'); if (G.foe >= 5) finish(false); } else tell('S ' + Math.round(G.hp));
  }

  // ---------- rooms: online server, Wi-Fi host or bots, all speaking the protocol in server/server.js ----------
  var T = null, R = null, SIZE = { duel: 2, coop: 4, solo: 6, '2v2': 4, '3v3': 6 }, MODES = { coop: ['Drone team', '2 to 4 friends against the drones. Each in their own room, one team. Beat 6 waves!'], solo: ['Solo', 'Everyone for themselves, up to 6 players. First to 15.'], '2v2': ['2v2', 'Two teams of two. First to 20.'], '3v3': ['3v3', 'Two teams of three. First to 30.'], duel: ['Duel', 'Real life: 2 friends in the same room or garden. Wear different coloured clothes.'] };
  var mpMode = 'solo', way = 'wOn', LIMIT = { solo: 15, '2v2': 20, '3v3': 30 };
  function stat(t) { $('stat').textContent = t; }
  function nm() { return S.name || 'Player'; }
  function tell(m) { if (T) T.send('M|' + m); }
  function drop() { var t = T; T = null; R = null; if (t) t.close(); }
  function viaBots() { drop(); var q0 = ['I|1|-|' + mpMode, 'A|1|' + nm() + '|' + S.rp, 'H|1']; T = { kind: 'bots', send: function (l) { if (l.slice(0, 2) === 'O|') q0.push(l); }, poll: function () { return q0.shift() || ''; }, close: function () { } }; }
  function viaLan() { drop(); T = { kind: 'lan', send: function (l) { N.send(l); }, poll: function () { return N.poll(); }, close: function () { N.leave(); } }; }
  function viaServer(code) {
    var a = $('srv').value.trim().replace(/^https:\/\//, 'wss://').replace(/\/+$/, ''); if (!a) { stat('Type your server address, or use the free relay'); return; }
    if (!/^wss?:\/\//.test(a)) a = 'wss://' + a; if (!/^wss?:\/\/[\w.\-]+(:\d+)?(\/[\w.\-\/]*)?$/.test(a)) { stat('That server address does not look right'); return; }
    S.srv = $('srv').value.trim(); save(); drop(); var q0 = [], ws, t, done = 0; try { ws = new WebSocket(a); } catch (e) { stat('Could not open that address'); return; }
    var token = rid(16), mine2 = null, lost = 0, end = 0, ping, heardAt = 0, first = 1;
    function dial2() {
      var w = ws, up = 0; t = setTimeout(function () { if (w.readyState === 0) w.close(); }, first ? 75000 : 6000);
      w.onopen = function () { clearTimeout(t); done = up = 1; heardAt = Date.now(); w.send('J|' + (mine2 ? mine2[2] : code) + '|' + (mine2 ? mine2[3] : mpMode) + '|' + nm() + '|' + S.rp + '|' + token); };
      w.onmessage = function (e) {
        if (typeof e.data !== 'string' || w !== ws) return; heardAt = Date.now(); var a = e.data.split('|'); if (a[0] === 'P') return;
        if (a[0] === 'I') { mine2 = a; first = 0; } if (a[0] === 'Y') { lost = 0; q0.push('Q|' + mine2[1] + '|0'); q0.push('H|' + a[1]); return; } if (a[0] === 'E' && lost) { end = 1; w.onclose = null; w.close(); q0.push('X|'); return; } q0.push(e.data);
      };
      w.onclose = function () {
        clearTimeout(t); if (end || w !== ws) return; if (!mine2) { q0.push(done ? 'X|' : 'E|Could not reach the server'); return; }
        if (!lost) { lost = Date.now(); q0.push('Q|' + mine2[1] + '|1'); } if (Date.now() - lost > 58000) { end = 1; q0.push('X|'); return; } setTimeout(function () { if (end) return; try { ws = new WebSocket(a); } catch (e) { end = 1; q0.push('X|'); return; } dial2(); }, 900);
      };
    }
    stat('Connecting. A sleeping server can take a minute…'); dial2(); ping = setInterval(function () { if (ws.readyState !== 1) return; if (mine2 && Date.now() - heardAt > 9000) { ws.onclose && ws.onclose(); ws.onclose = null; ws.close(); return; } ws.send('P'); }, 2500);
    T = { kind: 'online', send: function (l) { if (ws.readyState === 1 && !lost) ws.send(l); }, poll: function () { return q0.shift() || ''; }, close: function () { end = 1; clearInterval(ping); clearTimeout(t); if (ws.readyState === 1) ws.send('B'); ws.onclose = null; ws.close(); }, cut: function () { ws.close(); } };
  }
  // ---------- internet rooms with no server of our own ----------
  // Players meet on a public message relay (MQTT over WebSocket). The first letter of the room code says which one.
  // The room's owner keeps the player list; if the owner leaves, the longest-present player takes over.
  // Packet: sender id, '|', then lines: J|name|rank  W|mode|busy|owner|next|cid,id,name,rank;...  N|cid|reason  M|data  B (left)  P (alive)
  var RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'], ROOT = 'lightstrike-ar/7/', LET = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  // Room messages are scrambled with a key made from the room code (XTEA), and the room's address does not show the code. That keeps
  // passers-by on the public relay from reading names. It is not bank-grade: somebody who has the code can read everything.
  function mix(t, n) { var h = 2166136261 ^ n, i, k; for (k = 0; k < 400; k++) for (i = 0; i < t.length; i++) { h ^= t.charCodeAt(i) + k; h = Math.imul ? Math.imul(h, 16777619) : ((h & 65535) * 16777619 + ((h >>> 16) * 16777619 << 16)) | 0; } return h >>> 0; }
  function sealer(code) {
    var K = [1, 2, 3, 4].map(function (n) { return mix('room:' + code, n * 7919); }), place = [5, 6].map(function (n) { return mix('place:' + code, n * 104729).toString(36); }).join('');
    function block(a, b) { var s = 0, i; for (i = 0; i < 32; i++) { a = (a + (((b << 4 ^ b >>> 5) + b | 0) ^ (s + K[s & 3] | 0))) | 0; s = (s + 2654435769) | 0; b = (b + (((a << 4 ^ a >>> 5) + a | 0) ^ (s + K[s >>> 11 & 3] | 0))) | 0; } return [a, b]; }
    function run(t, a, b) { var o = '', i, k; for (i = 0; i < t.length; i++) { if (i % 8 === 0) k = block(a, (b + (i >> 3)) | 0); o += String.fromCharCode(t.charCodeAt(i) ^ k[i >> 2 & 1] >>> (i & 3) * 8 & 255); } return o; }
    function sum(t) { var h = K[0], i; for (i = 0; i < t.length; i++) h = (h ^ t.charCodeAt(i)) * 33 | 0; return (h >>> 0).toString(36); }
    return { topic: ROOT + 'r/' + place, on: function (s) { var a = rnd() * 4294967296 | 0, b = rnd() * 4294967296 | 0; s = unescape(encodeURIComponent(s)); return a.toString(36) + '.' + b.toString(36) + '.' + sum(s) + '.' + btoa(run(s, a, b)); }, off: function (m) { var v = m.split('.'), s; if (v.length !== 4) return ''; try { s = run(atob(v[3]), parseInt(v[0], 36) | 0, parseInt(v[1], 36) | 0); return sum(s) === v[2] ? decodeURIComponent(escape(s)) : ''; } catch (e) { return ''; } } };
  }
  function rid(n) { var s = ''; while (n--) s += LET.charAt(rnd() * 23 | 0); return s; }
  function mqtt(url, cid, will, ev) {          // just enough MQTT 3.1.1: connect, subscribe, publish, ping
    var ws, buf = [], up = 0, over = 0, tick, wait = setTimeout(function () { fail(); }, 7000);
    function str(s) { s = unescape(encodeURIComponent(s)); var o = [s.length >> 8, s.length & 255], i; for (i = 0; i < s.length; i++) o.push(s.charCodeAt(i)); return o; }
    function raw(s) { return str(s).slice(2); }
    function put(h, b) { var n = b.length, l = []; do { var d = n % 128; n = n >> 7; l.push(n ? d | 128 : d); } while (n); if (ws.readyState === 1) ws.send(new Uint8Array([h].concat(l, b)).buffer); }
    function fail() { if (over) return; over = 1; clearTimeout(wait); clearInterval(tick); try { ws.close(); } catch (e) { } ev.down(up); }
    try { ws = new WebSocket(url, 'mqtt'); } catch (e) { setTimeout(fail, 0); return { pub: function () { }, sub: function () { }, end: fail }; } ws.binaryType = 'arraybuffer';
    ws.onopen = function () { put(16, str('MQTT').concat([4, will ? 6 : 2, 0, 20], str('lsar' + cid + rid(4)), will ? str(will[0]).concat(str(will[1])) : [])); };
    ws.onclose = ws.onerror = fail;
    ws.onmessage = function (e) {
      if (typeof e.data === 'string') return; var a = new Uint8Array(e.data), i, n, m, p, t, s; for (i = 0; i < a.length; i++) buf.push(a[i]);
      while (buf.length > 1) {
        n = 0; m = 1; p = 1; do { if (p >= buf.length) return; t = buf[p++]; n += (t & 127) * m; m *= 128; } while (t & 128); if (n > 65536) { fail(); return; } if (buf.length < p + n) return;
        t = buf[0] >> 4; a = buf.slice(p, p + n); buf = buf.slice(p + n);
        if (t === 2) { if (a[1]) { fail(); return; } up = 1; clearTimeout(wait); tick = setInterval(function () { put(192, []); }, 9000); ev.up(); }
        else if (t === 9) ev.ready && ev.ready();
        else if (t === 3) { n = a[0] * 256 + a[1]; s = ''; for (i = 2 + n; i < a.length; i++) s += String.fromCharCode(a[i]); try { s = decodeURIComponent(escape(s)); } catch (x) { } ev.msg(String.fromCharCode.apply(null, a.slice(2, 2 + n)), s); }
      }
    };
    return { sub: function (t) { put(130, [0, 1].concat(str(t), [0])); }, pub: function (t, s, keep) { put(keep ? 49 : 48, str(t).concat(raw(s))); }, end: function () { if (over) return; over = 1; clearTimeout(wait); clearInterval(tick); try { put(224, []); ws.close(); } catch (e) { } } };
  }
  function viaRelay(want) {                    // want: '+' new room, '*' quick match, or a code
    drop(); var cid = rid(10), q0 = [], out = [], P = [], me = null, own = '', next = 2, code = '', mode = mpMode, busy = 0, open = want === '*', c0 = null, ri = 0, dead = 0, asked = 0, last = 0, beacon = 0, stage = 0, t0 = Date.now(), found = null, turns = 0, lost = 0, lastIn = 0, again = 0, box = null, told = 0;
    if (want.length === 6) { ri = LET.indexOf(want.charAt(0)) % RELAYS.length; code = want; }
    stat('Connecting…'); var timer = setInterval(beat, 100);
    function say1(s) { q0.push(s); } function stop(s) { if (dead) return; dead = 1; clearInterval(timer); if (c0) c0.end(); q0.push(s); }
    function by(id) { for (var i = 0; i < P.length; i++) if (P[i].c === id) return P[i]; return null; }
    function named1(s) { return clean(s) || 'Player'; }
    function roster() { return ['W', mode, busy, own, next, P.map(function (p) { return [p.c, p.id, p.n, p.r].join(','); }).join(';')].join('|'); }
    function dial() {
      box = code ? sealer(code) : null; c0 = mqtt(RELAYS[ri], cid, code ? [box.topic, box.on(cid + '|Z')] : null, {
        up: function () { c0.sub(code ? box.topic : ROOT + 'open/' + mode); }, ready: function () { if (stage) return; if (me) { stage = 2; lost = 0; again = lastIn = last = Date.now(); P.forEach(function (p) { p.t = Date.now(); }); if (P.length > 1) own = ''; c0.pub(box.topic, box.on(cid + '|J|' + me.n + '|' + me.r)); say1('Q|' + me.id + '|0'); return; } if (code) { stage = 2; if (want === '+' || own) begin(); else { asked = 0; t0 = Date.now(); } } else { stage = 1; t0 = Date.now(); } },
        down: function (was) { if (dead) return; if (me) { if (!lost) { lost = Date.now(); say1('Q|' + me.id + '|1'); } if (Date.now() - lost > 58000) { stop('X|'); return; } stage = 0; setTimeout(function () { if (!dead) dial(); }, 900); return; } if (want.length === 6 || ++turns >= RELAYS.length) { stop('E|Could not connect. Check your internet and try again'); return; } ri = (ri + 1) % RELAYS.length; if (code) code = named(); stage = 0; dial(); },
        msg: function (t, s) { if (stage === 1) { var a = s.split('|'); if (/^[A-Z]{6}$/.test(a[0])) found = a[0]; } else { lastIn = Date.now(); heard(box.off(s)); } }
      });
    }
    function named() { var c; do { c = rid(6); } while (LET.indexOf(c.charAt(0)) % RELAYS.length !== ri); return c; }
    function begin() { own = cid; me = { c: cid, id: 1, n: nm(), r: S.rp, t: Date.now() }; P = [me]; say1('I|1|' + code + '|' + mode); say1('A|1|' + me.n + '|' + me.r); say1('H|1'); }
    function switchTo(c, make) { c0.end(); code = c; own = make ? cid : ''; stage = 0; t0 = Date.now(); dial(); }
    function gone1(p) { P = P.filter(function (o) { return o !== p; }); say1('D|' + p.id); if (p.c === own) { own = P.filter(function (o) { return !o.aw; })[0].c; say1('H|' + by(own).id); } if (own === cid) out.push(roster()); }
    function sleeps(p) { if (p.aw) return; p.aw = 1; say1('Q|' + p.id + '|1'); if (p.c === own) { own = P.filter(function (o) { return !o.aw; })[0].c; say1('H|' + by(own).id); if (own === cid) out.push(roster()); } }
    function heard(s) {
      var i = s.indexOf('|'), from = s.slice(0, i), p; if (from === cid || i < 1) return; p = by(from); if (p) { p.t = Date.now(); if (p.aw && !/\|Z$/.test(s)) { p.aw = 0; say1('Q|' + p.id + '|0'); if (own === cid) out.push(roster()); } }
      s.slice(i + 1).split('\n').forEach(function (l) {
        var a = l.split('|'); p = by(from);
        if (a[0] === 'M') { if (p && me) say1('M|' + p.id + '|' + l.slice(2)); }
        else if (a[0] === 'J' && own === cid && me) {
          if (!p) { if (busy) { out.push('N|' + from + '|That match has already started'); return; } if (P.length >= SIZE[mode]) { out.push('N|' + from + '|That room is full'); return; } p = { c: from, id: next++, n: named1(a[1]), r: clamp(parseInt(a[2], 10) || 0, 0, 9999), t: Date.now() }; P.push(p); say1('A|' + p.id + '|' + p.n + '|' + p.r); }
          out.push(roster());
        } else if (a[0] === 'N' && !me && a[1] === cid) stop('E|' + (/full/.test(a[2]) ? 'That room is full' : 'That match has already started'));
        else if (a[0] === 'Z') { if (p && me) sleeps(p); } else if (a[0] === 'B') { if (p && me) gone1(p); else if (!me && from === own) own = ''; }
        else if (a[0] === 'W' && a.length >= 6 && SIZE[a[1]] && (!own || from === own || p && (!by(own) || by(own).aw))) take(from, a);
      });
    }
    function take(from, a) {
      var L = a[5].split(';').map(function (l) { var v = l.split(','); return { c: v[0], id: parseInt(v[1], 10) || 0, n: named1(v[2]), r: clamp(parseInt(v[3], 10) || 0, 0, 9999), t: Date.now() }; }).slice(0, 6), mine0 = L.filter(function (p) { return p.c === cid; })[0], old = P, had = own;
      if (!mine0) { if (me) stop('X|'); return; } busy = a[2] === '1' ? 1 : 0; next = parseInt(a[4], 10) || 99; if (!L.some(function (p) { return p.c === a[3]; })) return;
      if (!me) { mode = a[1]; say1('I|' + mine0.id + '|' + code + '|' + mode); }
      else { old.forEach(function (o) { if (!L.some(function (p) { return p.c === o.c; })) say1('D|' + o.id); }); if (mode !== a[1]) { mode = a[1]; say1('O|' + mode); } }
      L.forEach(function (p) { var o = by(p.c); if (o) { p.t = o.t; p.aw = o.aw; } else say1('A|' + p.id + '|' + p.n + '|' + p.r); }); P = L; me = mine0; own = a[3]; if (own !== had) say1('H|' + by(own).id);
    }
    function beat() {
      if (dead) return; var now = Date.now();
      if (stage === 1) { if (found) { want = found; switchTo(found, 0); } else if (now - t0 > 2600) { want = '+'; switchTo(named(), 1); } return; }
      if (stage !== 2) return;
      if (lost) return; if (!me) { if (now - asked > 1000) { asked = now; c0.pub(box.topic, box.on(cid + '|J|' + nm() + '|' + S.rp)); } if (now - t0 > 9000) { if (open) { want = '+'; open = 2; switchTo(named(), 1); } else stop('E|No room has that code. Check it with your friend'); } return; }
      if (now - lastIn > 8500 && lastIn) { lastIn = 0; c0.end(); if (!lost) { lost = now; say1('Q|' + me.id + '|1'); } stage = 0; dial(); return; }      // our own messages come back from the relay: silence means the line is dead
      if (!own) { if (now - again > 3000) { own = cid; say1('H|' + me.id); out.push(roster()); } } else if (own === cid && P.length > 1 && now - told > 4000) { told = now; out.push(roster()); }
      if (out.length || now - last > 2000) { last = now; c0.pub(box.topic, box.on(cid + '|' + (out.length ? out.join('\n') : 'P'))); out = []; }
      if (open && own === cid && !busy && P.length < SIZE[mode] && now - beacon > 1000) { beacon = now; c0.pub(ROOT + 'open/' + mode, code); }
      P.slice().forEach(function (p) { if (p === me) return; if (now - p.t > 6000) sleeps(p); if (now - p.t > (busy ? 60000 : 20000)) gone1(p); });
    }
    if (want === '+') { ri = 0; code = named(); } dial();
    T = { kind: 'relay', poll: function () { return q0.shift() || ''; }, close: function () { if (dead) return; if (me && c0 && !lost) c0.pub(box.topic, box.on(cid + '|B')); dead = 1; clearInterval(timer); if (c0) c0.end(); },
      send: function (l) { if (dead || !me) return; if (l.charAt(0) === 'M') { if (!lost) out.push(l); } else if (own === cid && l.charAt(0) === 'L') { busy = l === 'L|1' ? 1 : 0; out.push(roster()); } else if (own === cid && l.charAt(0) === 'O' && SIZE[l.slice(2)] && P.length <= SIZE[l.slice(2)]) { mode = l.slice(2); say1('O|' + mode); out.push(roster()); } } };
  }
  // ---------- players: search, friends and invitations ----------
  // Only for people who turn search on. A small public card (id, name, rank, level) stays on the relays; the Google address never leaves the phone.
  // Topics: p/id/ID and p/name/NAME/ID hold cards. p/in/ID is a mailbox: ?|from   !|id,name,rank,level   I|from|name|code|mode
  var AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', soc = [], seen = {}, online1 = {}, hits1 = [], asked1 = 0, wish = '', invites = {};
  function newId() { var s = '', i; for (i = 0; i < 8; i++) s += AB.charAt(rnd() * AB.length | 0); return s; }
  function okId(s) { return /^[A-HJKMNP-Z2-9]{8}$/.test(s); }
  function showId(s) { return s.slice(0, 4) + '-' + s.slice(4); }
  function slug(n) { return n.toLowerCase().replace(/[^\w\-]/g, '_'); }
  function cardOf() { return [S.id, nm(), S.rp, level()].join('|'); }
  function readCard(s) { var a = s.split('|'); return okId(a[0]) ? { i: a[0], n: clean(a[1]) || 'Player', r: clamp(parseInt(a[2], 10) || 0, 0, 9999), l: clamp(parseInt(a[3], 10) || 1, 1, 999) } : null; }
  function each(f) { soc.forEach(function (o) { if (o && o.up) f(o.m); }); }
  function cards(m) { if (S.card && S.card !== slug(nm())) m.pub(ROOT + 'p/name/' + S.card + '/' + S.id, '', 1); m.pub(ROOT + 'p/id/' + S.id, cardOf(), 1); m.pub(ROOT + 'p/name/' + slug(nm()) + '/' + S.id, cardOf(), 1); }
  function socStart() {
    if (!S.pub || G || loading) return; RELAYS.forEach(function (u, i) {
      if (soc[i]) return; var o = soc[i] = { up: 0 }; o.m = mqtt(u, rid(8), null, { up: function () { o.m.sub(ROOT + 'p/in/' + S.id); }, ready: function () { if (o.up) return; o.up = 1; cards(o.m); if (page === 'players') { lookup(o.m); S.fr.forEach(function (f) { o.m.pub(ROOT + 'p/in/' + f.i, '?|' + S.id); }); players(); } }, down: function () { o.up = 0; if (soc[i] === o) setTimeout(function () { if (soc[i] === o) soc[i] = null; }, 15000); if (page === 'players') players(); }, msg: mail });
    });
  }
  function socStop() { soc.forEach(function (o) { if (o) { o.up = 0; o.m.end(); } }); soc = []; }
  setInterval(function () { if (S.pub && !G) { if (!document.hidden) socStart(); } else if (soc.length) socStop(); }, 4000);
  function mail(t, s) {
    var a = s.split('|'), p, top = ROOT + 'p/'; if (t.indexOf(top + 'in/') === 0) {
      if (a[0] === '?' && okId(a[1])) each(function (m) { m.pub(ROOT + 'p/in/' + a[1], '!|' + cardOf()); });
      else if (a[0] === '!') { p = readCard(a.slice(1).join('|')); if (p) { online1[p.i] = Date.now(); hit(p); } }
      else if (a[0] === 'I' && okId(a[1]) && /^[A-Z]{6}$/.test(a[3]) && SIZE[a[4]]) invited(a);
    } else { p = readCard(s); if (p && t.slice(-8) === p.i) hit(p); }
  }
  function hit(p) { var f = 0; hits1.forEach(function (r) { if (r.i === p.i) { r.n = p.n; r.r = p.r; r.l = p.l; f = 1; } }); S.fr.forEach(function (r) { if (r.i === p.i) { r.n = p.n; r.r = p.r; r.l = p.l; } }); if (!f && wish && p.i !== S.id && hits1.length < 20 && (wish === p.i || wish === slug(p.n))) { hits1.push(p); each(function (m) { m.pub(ROOT + 'p/in/' + p.i, '?|' + S.id); }); } if (page === 'players') players(); }
  function lookup(m) { if (!wish) return; if (okId(wish)) { m.sub(ROOT + 'p/id/' + wish); m.pub(ROOT + 'p/in/' + wish, '?|' + S.id); } else m.sub(ROOT + 'p/name/' + wish + '/+'); }
  function search() {
    var v = $('q').value.trim(), id = v.toUpperCase().replace(/[^A-Z0-9]/g, ''); $('q').blur(); if (!v) return; wish = okId(id) && !/^[a-z]+$/.test(v) ? id : slug(v.replace(/[^\w \-]/g, '')); hits1 = []; asked1 = Date.now(); if (wish === S.id) { wish = ''; $('ps').textContent = 'That is your own ID'; return; }
    each(lookup); players(); setTimeout(players, 4200);
  }
  function invite(p) {
    if (R && T && T.kind === 'relay') { each(function (m) { m.pub(ROOT + 'p/in/' + p.i, ['I', S.id, nm(), R.code, R.mode].join('|')); }); invites[p.i] = Date.now(); players(); }
    else { pendingInvite = p; if (mpMode === 'duel') mpMode = 'solo'; show('mp'); viaRelay('+'); }
  }
  var pendingInvite = null, invT = 0, invCode = '';
  function invited(a) { var k = a[1] + a[3]; if (seen[k] || Date.now() - (seen[a[1]] || 0) < 20000 || G || loading || R && R.code === a[3]) return; seen[k] = seen[a[1]] = Date.now(); invCode = a[3]; $('invT').textContent = (clean(a[2]) || 'Player') + ' invites you to ' + MODES[a[4]][0]; $('inv').style.display = 'block'; play('level', .5); buzz(80); clearTimeout(invT); invT = setTimeout(noInv, 25000); }
  function noInv() { $('inv').style.display = 'none'; clearTimeout(invT); }
  function row(p) {
    var d = document.createElement('div'), t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), on = Date.now() - (online1[p.i] || 0) < 90000, fr = S.fr.some(function (f) { return f.i === p.i; }); d.className = 'sk'; b.textContent = p.n; s.textContent = rankName(p.r || 0) + ', level ' + (p.l || 1) + (on ? ', online now' : ', offline'); if (on) s.style.color = '#7ff0e6'; t.appendChild(b); t.appendChild(document.createElement('br')); t.appendChild(s); d.appendChild(t);
    function add(x, c, f) { var e = document.createElement('button'); e.textContent = x; e.className = 'sm ' + c; e.onclick = function () { audio(); play('tap', .3); f(); }; d.appendChild(e); return e; }
    if (on) add(Date.now() - (invites[p.i] || 0) < 20000 ? 'Invited' : 'Invite', 'y', function () { invite(p); }).disabled = Date.now() - (invites[p.i] || 0) < 20000;
    add(fr ? 'Remove' : 'Add friend', fr ? 'd' : '', function () { if (fr) S.fr = S.fr.filter(function (f) { return f.i !== p.i; }); else if (S.fr.length < 30) S.fr.push({ i: p.i, n: p.n, r: p.r, l: p.l }); save(); players(); }); return d;
  }
  function players() {
    if (page !== 'players') return; var up = 0, L = $('found'), M = $('friends'); each(function () { up = 1; }); $('pid').textContent = showId(S.id); $('pubB').textContent = S.pub ? 'Player search: on' : 'Turn on player search'; $('pubB').className = S.pub ? 'd' : 'r'; $('finder').style.display = S.pub ? '' : 'none'; $('pubT').style.display = S.pub ? 'none' : ''; $('pidS').style.display = N && N.share ? '' : 'none';
    $('ps').textContent = !S.pub ? '' : !up ? 'Connecting…' : !wish ? 'Type a full name or a player ID.' : hits1.length ? '' : Date.now() - asked1 < 4000 ? 'Searching…' : 'Nobody found. They need player search turned on, and the full name must match.';
    L.innerHTML = ''; hits1.forEach(function (p) { L.appendChild(row(p)); }); M.innerHTML = ''; S.fr.forEach(function (p) { M.appendChild(row(p)); }); $('frT').textContent = S.fr.length ? 'Friends' : 'Friends you add will show here';
  }
  function openPlayers() { show('players'); socStart(); each(function (m) { cards(m); S.fr.forEach(function (f) { m.pub(ROOT + 'p/in/' + f.i, '?|' + S.id); }); }); }
  function setPub(v) { S.pub = v; S.gu = v; if (!v) { each(function (m) { m.pub(ROOT + 'p/id/' + S.id, '', 1); m.pub(ROOT + 'p/name/' + slug(nm()) + '/' + S.id, '', 1); }); setTimeout(socStop, 400); hits1 = []; wish = ''; S.card = ''; } else { S.card = slug(nm()); socStart(); } save(); players(); }

  // ---------- account: a lasting player id, and a save file in the player's own Google Drive ----------
  var cloudT = 0, cloudS = '', back1 = null;
  function cloudOn() { return !!(N && N.cloudOn && N.cloudOn(acct)); }
  function cloudJson() { return JSON.stringify({ app: 'lightstrike', v: 1, save: S }); }
  function cloudSoon() { if (!N || !N.cloudSave || cloudT) return; cloudT = setTimeout(function () { cloudT = 0; if (cloudOn()) N.cloudSave(acct, cloudJson()); }, 3000); }
  function cloud(s) { cloudS = s === 'ok' ? 'Saved. It now updates by itself after every match.' : s === 'auto' ? 'Save file is up to date.' : 'Could not write the save file. Tap Save to Drive to choose it again.'; if (page === 'profile') profile(); }
  function restored(t) {                       // text of a file the player picked: untrusted, so parse() cleans every field
    var o = null; try { o = JSON.parse(t); } catch (e) { } if (!o || o.app !== 'lightstrike' || !o.save) { cloudS = 'That is not a Lightstrike save file.'; back1 = null; } else { back1 = parse(JSON.stringify(o.save)); cloudS = ''; } if (page !== 'profile') show('profile'); else profile();
  }
  function online(what) { if ($('srv').value.trim()) viaServer(what); else viaRelay(what); }
  function net() {
    var m, i = 0; if (!T || loading) return;           // messages wait in line while pictures load
    while (T && !loading && i++ < 60 && (m = T.poll())) handle(m);
  }
  function who(id) { var r = null; if (R) R.p.forEach(function (p) { if (p.id === id) r = p; }); return r; }
  function handle(m) {
    var a = m.split('|'), t = a[0], i;
    if (t === 'I') { R = { id: a[1], code: a[2], mode: SIZE[a[3]] ? a[3] : 'solo', host: '', p: [], addr: R && R.addr || T.addr || '', busy: 0, map: S.map, dif: S.dif }; stat(''); if (pendingInvite && T.kind === 'relay') { var pi = pendingInvite; pendingInvite = null; setTimeout(function () { if (R) { invite(pi); show('lobby'); } }, 300); } show('lobby'); }
    else if (t === 'R') { T.addr = a[1]; if (R) { R.addr = a[1]; lobby(); } }
    else if (t === 'F') roomBtn(a);
    else if (t === 'S') { if (page === 'mp') stat(a[1] === '0' ? 'No rooms found. Put both phones on the same Wi-Fi or hotspot, or type the address shown on the host phone.' : 'Tap a room to join.'); }
    else if (t === 'E') { if (R) return; drop(); stat(a[1] || 'Something went wrong'); }
    else if (t === 'X') { var was = R; drop(); if (G && (G.mode === 'arena' || G.mode === 'duel' || G.co)) { if (!G.over) finish(null); } else if (was || page === 'lobby') { show('mp'); stat('Connection lost'); } else stat('Connection lost'); }
    else if (!R) return;
    else if (t === 'A') { if (!who(a[1])) R.p.push({ id: a[1], name: clean(a[2]) || 'Player', av: 0, rank: parseInt(a[3], 10) || 0 }); if (mine() && a[1] !== R.id) settings(); clearTimeout(tellFace.t); tellFace.t = setTimeout(tellFace, 250); lobby(); }
    else if (t === 'H') { R.host = a[1]; lobby(); }
    else if (t === 'Q') { var off = a[2] === '1'; if (a[1] === R.id) { if (G) { G.lost = off; if (!off && G.mode === 'duel' && G.go) tell('S ' + Math.round(G.hp)); if (!off && G.mode === 'duel' && G.sig) tell('Y'); } else stat(off ? 'Connection lost. Joining again…' : ''); return; } var pq = who(a[1]); if (pq) pq.away = off; if (A && pid(a[1])) pid(a[1]).away = off; if (!off && G && G.mode === 'duel' && G.sig) tell('Y'); if (G && !off && pq) say(pq.name + ' is back', 1.5); lobby(); }
    else if (t === 'O') { if (SIZE[a[1]]) R.mode = a[1]; lobby(); }
    else if (t === 'D') { R.p = R.p.filter(function (p) { return p.id !== a[1]; }); if (A) gone(a[1]); if (G && G.mode === 'duel' && !G.over) finish(null); lobby(); }
    else if (t === 'M') {
      if (a[2] === 'set') { if (a[1] === R.host) { R.map = clamp(parseInt(a[3], 10) || 0, -1, 5); R.dif = clamp(parseInt(a[4], 10) || 0, 0, 3); lobby(); } return; }
      if (a[2] === 'av') { var fp = who(a[1]); if (fp) { fp.av = clamp(parseInt(a[3], 10) || 0, 0, FACES.length - 1); lobby(); } return; }
      if (a[2] === 'go') { if (a[1] === R.host && !G) launch(a); }
      else if (G && !G.over && G.mode === 'duel') duelMsg(a.slice(2).join('|').split(' '));
      else if (G && G.co && !G.over) { if (a[2] === 't') G.co.m[a[1]] = { done: num(a[3], 0, 99) | 0, hp: num(a[4], 0, 100), score: num(a[5], 0, 999999) | 0, out: a[6] === '1' ? 1 : 0 }; else if (a[2] === 'b') heardMeme(a[3]); }
      else if (A && G && !G.over) arenaMsg(a[1], a.slice(2));
    }
  }
  function tellFace() { var p = R && who(R.id); if (!p) return; p.av = S.av; tell('av|' + S.av); lobby(); }
  function mine() { return !!R && R.host === R.id; }
  function roomBtn(a) { var b = document.createElement('button'), ip = a[1]; b.textContent = 'Join ' + a[2] + ', ' + (MODES[a[3]] || MODES.solo)[0] + ', ' + (parseInt(a[4], 10) || 1) + ' in'; b.onclick = function () { joinIp(ip); }; $('rooms').appendChild(b); }
  function joinIp(ip) { audio(); $('rooms').innerHTML = ''; viaLan(); stat('Joining…'); N.join(ip, nm(), '' + S.rp); }
  function lobby() {
    if (page !== 'lobby' || !R) return; var n = SIZE[R.mode], team = R.mode === '2v2' || R.mode === '3v3', own = mine(), duel = R.mode === 'duel' || R.mode === 'coop', L = $('slots'), i, p, d, e; L.innerHTML = '';
    for (i = 0; i < n; i++) { p = R.p[i]; d = document.createElement('div'); d.className = 'slot' + (team ? ' t' + i % 2 : ''); e = document.createElement('div'); if (!p) e.style.lineHeight = '42px'; e.textContent = p ? p.name + (p.away ? ' (away)' : p.id === R.id ? ' (you)' : '') : duel || !S.fill && own ? 'Waiting…' : 'Open, or a bot'; if (p) { var s = document.createElement('small'); s.textContent = (p.id === R.host ? 'Host, ' : '') + rankName(p.rank); e.appendChild(s); e.insertBefore(face(p.av), e.firstChild); } d.appendChild(e); L.appendChild(d); }
    $('lt').textContent = MODES[R.mode][0] + ', ' + R.p.length + ' of ' + n + ' players'; $('lc').textContent = R.code !== '-' ? 'Room code ' + R.code : T.kind === 'lan' && own ? 'Room open' : MODES[R.mode][0];
    $('li').textContent = T.kind === 'lan' && own ? (R.addr ? 'Friends tap Find rooms, or type ' + R.addr : 'This phone is on no Wi-Fi. Join Wi-Fi or turn on your hotspot, then create the room again.') : R.code !== '-' ? 'Friends tap Multiplayer, Online, and type this code to join.' : MODES[R.mode][1];
    $('invite').style.display = R.code !== '-' && N && N.share ? '' : 'none'; $('fill').style.display = own && !duel && T.kind !== 'bots' ? '' : 'none'; $('fill').textContent = 'Bots: ' + (S.fill ? 'on' : 'off'); $('view').style.display = duel ? 'none' : ''; $('view').textContent = S.view ? 'View: camera' : 'View: map';
    $('opts').style.display = R.mode === 'duel' ? 'none' : ''; $('mapB').style.display = R.mode === 'coop' ? 'none' : ''; $('mapN').textContent = R.map < 0 ? 'Random map' : MAPS[R.map].n; $('mapB').disabled = $('difB').disabled = !own; if (R.map >= 0) mapArt($('mapC'), R.map); $('mapC').style.display = R.map < 0 ? 'none' : ''; $('difB').textContent = 'Difficulty: ' + DIF[R.dif].n;
    $('lgo').textContent = own ? 'Start match' : 'Waiting for host'; $('lgo').disabled = !own || R.p.length < 2 && (duel || !S.fill && T.kind !== 'bots');
  }
  function settings() { if (mine()) tell('set|' + R.map + '|' + R.dif); }
  function startRoom() {
    if (!mine() || G || loading) return; T.send('L|1'); var bots = R.mode !== 'duel' && R.mode !== 'coop' && (S.fill || T.kind === 'bots') ? 1 : 0, l = ['M', R.id, 'go', bots, R.dif, R.p.map(function (p) { return p.id; }).join('.'), R.map < 0 ? rnd() * MAPS.length | 0 : R.map]; tell(l.slice(2).join('|')); launch(l);
  }
  function launch(a) { if (R.mode === 'duel') { foeName = 'Opponent'; foeRp = 0; R.p.forEach(function (p) { if (p.id !== R.id) { foeName = p.name; foeRp = clamp(p.rank, 0, 9999); } }); start('duel'); return; } if (R.mode === 'coop') { S.dif = clamp(parseInt(a[4], 10) || 0, 0, 3); start('waves', 1); return; } plan = { bots: String(a[3]) === '1', dif: clamp(parseInt(a[4], 10) || 0, 0, 3), map: clamp(parseInt(a[6], 10) || 0, 0, 5), ids: (a[5] || '').split('.') }; start('arena'); }

  // ---------- arena: up to six soldiers in a shared virtual space ----------
  // World is metres, x east, y north. Each phone owns its player; the host also owns the bots and the clock.
  // Messages: q|id,x,y,yaw,gun,moving,hp;...  s|id|gun  h|target|gun|damage|crit|source  k|victim|killer|gun  r|id|x|y  x|x|y|z|r  f|x|y  c|seconds|id,k,d;...  e
  var A = null, plan = null, EYE = 1.5, jx = 0, jy = 0, BOTS = ['Rook', 'Vega', 'Onyx', 'Blitz', 'Nova', 'Echo'];
  // ---------- maps ----------  boxes: x, y, width, depth, height, colour (index into c). Every map looks the same from both ends.
  function twin(L) { var o = []; L.forEach(function (b) { o.push(b); if (b[0] || b[1]) o.push([-b[0], -b[1]].concat(b.slice(2))); }); return o; }
  var MAPS = [
    { n: 'Depot', half: 13, sky: ['#8fabb0', '#c3d2d1'], far: 'city', fc: ['#88a0a3', '#7c9396'], land: '#6f7d74', floor: '#3c4449', line: 'rgba(255,255,255,.3)', edge: 'rgba(255,207,26,.55)', c: ['#8d979d', '#8d979d'], t: ['#ffcf1a', '#ff6a1f'],
      b: twin([[0, 0, 3.4, 1.2, 2.3, 1], [-6, -4.5, 1.2, 3.6, 1.25, 0], [6, -4.5, 2.6, 1.2, 2.1, 1], [0, -7.5, 3, 1, 1.25, 0], [-10.1, 0, 1.2, 2.6, 2, 0]]) },
    { n: 'Sandstone', half: 15, sky: ['#5fa8d8', '#f6dfae'], sun: '#fff6d8', far: 'dunes', fc: ['#dba95f', '#c8924b'], land: '#d9ad6a', floor: '#cf9f5d', line: 'rgba(110,66,20,.28)', edge: 'rgba(150,78,32,.65)', c: ['#dcae6c', '#b9743d'], t: ['#8f4f26', '#1f8f8a'],
      b: twin([[0, 0, 3.6, 3.6, 1.1, 0], [-4.7, -4.7, 1.2, 1.2, 3.3, 1], [4.7, -4.7, 1.2, 1.2, 3.3, 1], [-9, 0, 1.2, 4.6, 2.2, 0], [0, -8.4, 4.6, 1, 1.25, 0], [8, -8.4, 3, 1.2, 2.1, 1], [-8.4, -8, 1.2, 2.8, 1.2, 0]]) },
    { n: 'Frostbite', half: 16, sky: ['#7fa9cf', '#eef6fb'], far: 'peaks', fc: ['#c4d9e8', '#a3bfd6'], land: '#e4eef4', floor: '#dbe8ef', line: 'rgba(60,110,150,.25)', edge: 'rgba(40,120,190,.55)', c: ['#a9d3ea', '#5f7f98'], t: ['#ffffff', '#f0f8fc'],
      b: twin([[0, -3.4, 4.6, 1.2, 2.2, 0], [-5.4, 0, 1.4, 3, 1.25, 0], [-10.4, 5, 3, 2.8, 2.5, 1], [-10.4, -5, 1.2, 4, 1.25, 0], [-4.4, -9.6, 3, 1.2, 1.25, 0], [5, -8.6, 1.5, 1.5, 2.3, 1]]) },
    { n: 'Neon city', half: 14, sky: ['#120a26', '#51205f'], sun: '#ff7ad1', far: 'neon', fc: ['#20123c', '#2b174b'], land: '#150d22', floor: '#1d1730', line: 'rgba(70,235,255,.4)', edge: 'rgba(255,60,170,.75)', c: ['#3b3260', '#4a2a5e'], t: ['#35e6ff', '#ff3fa8'],
      b: twin([[0, 0, 1.5, 4.6, 2.6, 1], [-4.8, 3.4, 3.2, 1, 1.25, 0], [-5, -5, 1.5, 1.5, 3.1, 1], [-10, 1, 1.2, 4.4, 2.2, 0], [0, -7.8, 3.6, 1, 1.25, 0], [8.4, -8, 1.4, 2.6, 1.3, 1]]) },
    { n: 'Harbour', half: 16, sky: ['#e08a5a', '#ffd9a0'], sun: '#fff0c0', far: 'cranes', fc: ['#5b4a55', '#6d5660'], land: '#2f5f73', floor: '#5a5f63', line: 'rgba(255,255,255,.28)', edge: 'rgba(255,207,26,.7)', c: ['#c8402c', '#2476a3', '#e0a51e'], t: ['#7d2216', '#144a69', '#8f6508'],
      b: twin([[0, 0, 2.4, 4.6, 2.6, 2], [-7, -5.6, 5, 2.4, 2.6, 0], [-7.4, 3.2, 2.4, 5, 2.6, 1], [2.6, -8.6, 2.6, 1.2, 1.25, 2], [-12.2, -1.6, 1.4, 1.4, 1.3, 2], [9.2, -8.8, 1.6, 1.6, 1.4, 0]]) },
    { n: 'Lost temple', half: 14, sky: ['#6fb7a8', '#d8edc4'], far: 'trees', fc: ['#2f6b43', '#255638'], land: '#3f7a45', floor: '#55794a', line: 'rgba(20,50,24,.28)', edge: 'rgba(60,44,26,.7)', c: ['#8f937b', '#6b4d33'], t: ['#4f8a4a', '#54402b'],
      b: twin([[0, 0, 4.2, 1.4, 2.4, 0], [0, -3.3, 1, 1, 4.6, 1], [-5.2, -3, 1.2, 3.4, 1.25, 0], [-8.6, 3.2, 3, 1.2, 2.1, 0], [-9.6, -6, 1, 1, 4.6, 1], [4.8, -7.4, 3.4, 1.1, 1.25, 0], [-3.6, -7.8, 1, 1, 4.6, 1]]) }
  ], MAP = MAPS[0], HALF = 13, COVER = [];
  function tint(h, k) { var o = '#', i, v; for (i = 1; i < 7; i += 2) { v = Math.round(clamp(parseInt(h.substr(i, 2), 16) * k, 0, 255)); o += (v < 16 ? '0' : '') + v.toString(16); } return o; }
  function setMap(i) { MAP = MAPS[i] || MAPS[0]; HALF = MAP.half; COVER = MAP.b.map(function (c) { var h = MAP.c[c[5]]; return { cov: 1, x0: c[0] - c[2] / 2, x1: c[0] + c[2] / 2, y0: c[1] - c[3] / 2, y1: c[1] + c[3] / 2, h: c[4], f: [.87, .73, .63, 1, 1.2].map(function (k) { return tint(h, k); }), t: MAP.t[c[5]], d: tint(h, .3) }; }); }
  setMap(0);
  function mapArt(cv, i) {                     // the map from above, for the lobby
    var m = MAPS[i], w = cv.width, x = cv.getContext('2d'), s = w / m.half / 2; x.fillStyle = m.floor; x.fillRect(0, 0, w, w); m.b.forEach(function (b) { x.fillStyle = tint(m.c[b[5]], .55); x.fillRect(w / 2 + (b[0] - b[2] / 2) * s, w / 2 - (b[1] + b[3] / 2) * s + 1.5, b[2] * s, b[3] * s + 1); x.fillStyle = tint(m.c[b[5]], 1.1); x.fillRect(w / 2 + (b[0] - b[2] / 2) * s, w / 2 - (b[1] + b[3] / 2) * s, b[2] * s, b[3] * s); });
  }
  function backdrop() {        // only when there is no camera picture
    var m = A ? MAP : MAPS[0], hz = H / 2 + F * Math.tan(Math.asin(clamp(-B[8], -1, 1))), i, a, h, s, g = c.createLinearGradient(0, hz - H * .9, 0, hz); g.addColorStop(0, m.sky[0]); g.addColorStop(1, m.sky[1]); c.fillStyle = m.sky[1]; c.fillRect(0, 0, W, clamp(hz + 1, 0, H)); if (!weak && q > .8) { c.fillStyle = g; c.fillRect(0, 0, W, clamp(hz + 1, 0, H)); }
    if (m.sun) { proj({ x: 22, y: 38, z: 15 }); if (P.z > 5) { s = F / P.z; c.fillStyle = m.sun; c.beginPath(); c.arc(P.x, P.y, 4 * s, 0, 7); c.fill(); } }
    c.fillStyle = m.land; if (hz < H) c.fillRect(0, Math.max(0, hz), W, H);
    for (i = 0; i < 24; i++) {
      a = i / 24 * PI * 2; h = 3 + (i * 7 % 5) * 1.6; proj({ x: Math.sin(a) * 40, y: Math.cos(a) * 40, z: 0 }); if (P.z < 5) continue; s = F / P.z; c.fillStyle = m.fc[i % 2]; var X = P.x, Y = P.y + 2;
      if (m.far === 'peaks' || m.far === 'dunes') { var w = m.far === 'peaks' ? 9 : 13, t = m.far === 'peaks' ? h * 1.5 + 2 : h * .42 + .6; c.beginPath(); c.moveTo(X - w * s, Y); if (m.far === 'dunes') c.quadraticCurveTo(X, Y - t * 2.1 * s, X + w * s, Y); else { c.lineTo(X - s, Y - t * s); c.lineTo(X + w * s, Y); } c.fill(); if (m.far === 'peaks') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X - 3.1 * s, Y - t * .74 * s); c.lineTo(X - s, Y - t * s); c.lineTo(X + 1.7 * s, Y - t * .73 * s); c.lineTo(X - .4 * s, Y - t * .8 * s); c.fill(); } }
      else if (m.far === 'trees') { c.fillRect(X - 5.4 * s, Y - h * .7 * s, 10.8 * s, h * .7 * s); c.beginPath(); c.arc(X - 2.4 * s, Y - h * .75 * s, 3.4 * s, 0, 7); c.arc(X + 2.6 * s, Y - h * .6 * s, 3 * s, 0, 7); c.fill(); }
      else if (m.far === 'cranes') { if (i % 3) c.fillRect(X - 5 * s, Y - h * .35 * s, 10 * s, h * .35 * s); else { c.fillRect(X - .5 * s, Y - 12 * s, s, 12 * s); c.fillRect(X - 3 * s, Y - 12 * s, 11 * s, .8 * s); c.fillRect(X + 6 * s, Y - 12 * s, .25 * s, 6 * s); } }
      else { if (m.far === 'neon') h = h * 1.6 + 2; c.fillRect(X - 4.2 * s, Y - h * s, 8.4 * s, h * s); if (m.far === 'neon') { c.fillStyle = i % 2 ? '#35e6ff' : '#ff3fa8'; c.fillRect(X - 3 * s, Y - h * s * .9, 6 * s, .35 * s); c.fillStyle = 'rgba(255,214,120,.55)'; for (var k = 0; k < 6; k++) c.fillRect(X + (k % 3 * 2.2 - 2.6) * s, Y - h * s * (.7 - (k / 3 | 0) * .25), .8 * s, .8 * s); } }
    }
  }
  function setArena() {
    setMap(plan.map); var n = SIZE[R.mode], i, id, p; A = { mode: R.mode, team: R.mode !== 'solo', pl: [], t: 300, sent: 0, clock: 0, feed: [], lag: {}, loot: [], lootT: 6, lootN: 0, limit: LIMIT[R.mode], tier: DIF[plan.dif].b, dif: plan.dif, humans: 0 };
    for (i = 0; i < n; i++) {
      id = plan.ids[i]; p = id ? who(id) : null; if (id && !p || !id && !plan.bots) continue; if (p) A.humans++;
      A.pl.push({ id: id || 'b' + i, av: p ? p.av || 0 : (i * 3 + 2) % 11, name: p ? p.name : BOTS[i], rank: p ? p.rank : 0, bot: !p, slot: i, team: A.team ? i % 2 : i, wx: 0, wy: 0, tx: 0, ty: 0, yaw: 0, tyaw: 0, hp: 100, dead: 0, k: 0, d: 0, gun: 2, mv: 0, ph: 0, x: 0, y: 0, z: -.55, muz: 0, prot: 2, seen: 0, think: 0, way: null, lx: 0, ly: 0, go: 0, fallT: 0, shots: 0, wait: 1, stun: 0, hurtT: 9 });
    }
    A.pl.forEach(function (p) { var s = spot(p, 1); at(p, s[0], s[1]); }); A.me = pid(R.id); if (!A.me) return false; faceIn(); return true;
  }
  function pid(id) { for (var i = 0; A && i < A.pl.length; i++) if (A.pl[i].id === id) return A.pl[i]; return null; }
  function at(p, x, y) { p.wx = p.tx = x; p.wy = p.ty = y; p.yaw = p.tyaw = Math.atan2(-x, -y); }
  function faceIn() { G.face = Math.atan2(-A.me.wx, -A.me.wy); }
  function foes(a, b) { return a !== b && a.team !== b.team; }
  function spot(p, first) {                    // solo: the free corner furthest from everyone; teams: own end
    var L = [], i, best = null, bd = -1; if (A.team) { for (i = -1; i <= 1; i++) L.push([i * 4.5, p.team ? HALF - 1.5 : 1.5 - HALF]); } else for (i = 0; i < 6; i++) L.push([Math.sin(i * PI / 3 + .5) * (HALF - 1.7), Math.cos(i * PI / 3 + .5) * (HALF - 1.7)]);
    if (first) return L[A.team ? p.slot >> 1 : p.slot];
    L.forEach(function (s) { var d = 99; A.pl.forEach(function (o) { if (o !== p && !o.dead && foes(o, p)) d = Math.min(d, Math.abs(o.wx - s[0]) + Math.abs(o.wy - s[1])); }); d += rnd() * 3; if (d > bd) { bd = d; best = s; } }); return best;
  }
  function solid(p, x, y, r) {                 // slide along cover and walls; true when something was touched
    var L = HALF - r, hit = 0; if (Math.abs(x) > L) { x = clamp(x, -L, L); hit = 1; } if (Math.abs(y) > L) { y = clamp(y, -L, L); hit = 1; }
    COVER.forEach(function (c) { var a = x - (c.x0 - r), b = c.x1 + r - x, d = y - (c.y0 - r), e = c.y1 + r - y; if (a > 0 && b > 0 && d > 0 && e > 0) { var m = Math.min(a, b, d, e); if (m === a) x -= a; else if (m === b) x += b; else if (m === d) y -= d; else y += e; hit = 1; } });
    p.wx = x; p.wy = y; return hit;
  }
  function wall(ox, oy, oz, dx, dy, dz, max) { // distance along a ray to the first cover or the floor
    var t = max; COVER.forEach(function (c) {
      var lo = 0, hi = t, s = [[ox, dx, c.x0, c.x1], [oy, dy, c.y0, c.y1], [oz, dz, 0, c.h]]; for (var i = 0; i < 3; i++) { var o = s[i][0], d = s[i][1]; if (Math.abs(d) < 1e-6) { if (o < s[i][2] || o > s[i][3]) return; continue; } var a = (s[i][2] - o) / d, b = (s[i][3] - o) / d; if (a > b) { var q0 = a; a = b; b = q0; } lo = Math.max(lo, a); hi = Math.min(hi, b); if (lo > hi) return; } t = lo;
    }); return t;
  }
  function sees(a, b) { var x = b.wx - a.wx, y = b.wy - a.wy, d = Math.sqrt(x * x + y * y) || .01; return wall(a.wx, a.wy, 1.45, x / d, y / d, -.1 / d, d) >= d - .01; }
  function shift(x, y) { [G.fx, G.rockets, G.dirs].forEach(function (L) { L.forEach(function (o) { o.x -= x; o.y -= y; }); }); }
  function owns(p) { return p === A.me || p.bot && mine(); }

  function arenaHit(x, y, z, sp) {             // first enemy along a ray from the player's eye
    var m = A.me, best = null, bd = wall(m.wx, m.wy, EYE, x, y, z, 60), bc = 0, l2 = x * x + y * y; A.ray = bd;
    A.pl.forEach(function (p) {
      if (p.dead || !foes(p, m)) return; var t = (p.x * x + p.y * y) / l2; if (t < 0 || t > bd || p.away) return; var off = Math.abs(p.x * y - p.y * x) / Math.sqrt(l2), h = EYE + z * t, r = .36 + t * .006;
      if (off < r && h > 0 && h < 1.84 + t * .004) { best = p; bd = t; bc = h > 1.48 && off < .2 + t * .003 ? 1 : 0; }
    }); return best ? { e: best, d: bd, c: bc } : null;
  }
  function strike(src, p, g, dmg, crit) {      // src hit p: tell whoever owns p
    dmg = Math.round(dmg * 10) / 10; if (src === A.me) { G.mark = .16; G.markC = crit; if (crit) G.crit++; play(crit ? 'crit' : 'hit', .35); proj(p); if (G.tx.length < 14) G.tx.push({ x: P.x, y: P.y - 30 * D, t: 0, s: Math.round(dmg), c: crit }); }
    if (owns(p)) wound(p, src, g, dmg); else tell(['h', p.id, g, dmg, crit, src.id].join('|'));
  }
  function wound(p, src, g, dmg) {
    if (p.dead || p.prot > 0 || G.over || !foes(p, src)) return;
    if (p === A.me) { damage(dmg, { x: src.x, y: src.y, z: 0 }); p.hp = G.hp; } else { p.hp -= dmg; p.hurtT = 0; if (!p.seen) p.tyaw = Math.atan2(src.wx - p.wx, src.wy - p.wy); }
    if (p.hp <= 0) { tell(['k', p.id, src.id, g].join('|')); fell(p, src, g); }
  }
  function fell(p, src, g) {
    if (p.dead) return; p.dead = 3; p.hp = 0; p.d++; p.fallT = 0; if (src && src !== p) src.k++; if (p !== A.me) { burstFx({ x: p.x, y: p.y, z: -.3 }, 10, foes(p, A.me) ? '#ff6a1f' : '#17a39b', 2.6); burstFx({ x: p.x, y: p.y, z: -.4 }, 6, '#26282c', 2); oof(clamp(4 / (len(p) + 2), .15, .7)); } A.feed.unshift({ a: src ? src.name : '', b: p.name, g: g === 'g' ? 'Paint bomb' : (GUNS[g] || GUNS[2]).n, t: 5, me: src === A.me || p === A.me }); if (A.feed.length > 4) A.feed.pop();
    if (src === A.me) { G.kills++; G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 6; G.score += 100 + 25 * Math.min(4, G.combo - 1); say(G.combo > 1 ? ['', '', 'Double bonk', 'Triple bonk', 'Mega bonk'][G.combo] || 'Unstoppable' : 'Bonk!', 1.4, p.name); combo(G.combo); play('level', .35); buzz(60); }
    if (p === A.me) { G.dead = 3; G.hp = 0; trig = false; setAds(false); oof(.95); say('Oof! You got bonked', 2.8, src ? 'by ' + src.name : ''); }
    if (mine()) { var w = lead(); if (w.k >= A.limit) over(); }
  }
  function tally(t) { var n = 0; A.pl.forEach(function (p) { if (p.team === t) n += p.k; }); return n; }
  function lead() { var b = { k: -1, team: -1 }; A.pl.forEach(function (p) { var k = A.team ? tally(p.team) : p.k; if (k > b.k) b = { k: k, team: p.team }; }); return b; }
  function board() { return A.pl.map(function (p) { return p.id + ',' + p.k + ',' + p.d; }).join(';'); }
  function over() { tell('c|0|' + board()); tell('e'); ended(); }
  function ended() {
    var m = A.me, my = A.team ? tally(m.team) : m.k, top = 0, i; A.pl.forEach(function (p) { if (p.team !== m.team) top = Math.max(top, A.team ? tally(p.team) : p.k); }); A.place = 1; if (!A.team) A.pl.forEach(function (p) { if (p.k > m.k) A.place++; });
    A.draw = my === top; finish(A.team ? my > top : A.place === 1);
  }
  function gone(id) { if (!A) return; A.pl = A.pl.filter(function (p) { return p.id !== id; }); if (!A.pl.some(function (p) { return foes(p, A.me); }) && !G.over) finish(true); }
  function rise(p, x, y) { p.dead = 0; p.hp = 100; p.prot = 2; if (p === A.me) shift(x - p.wx, y - p.wy); p.sn = null; at(p, x, y); }

  function num(v, a, b) { v = parseFloat(v); return v === v ? clamp(v, a, b) : a; }
  function arenaMsg(from, a) {
    var t = a[0], h = from === R.host, own = function (p) { return p && (p.id === from || p.bot && h); }, p, s;
    if (t === 'q') { var now = Date.now(), st0 = parseFloat(a[2]), lg = A.lag[from] || (A.lag[from] = { o: 1e15, j: 30 }), off = now - st0; if (st0 !== st0) return; if (off < lg.o || off > lg.o + 5000) lg.o = off; else lg.o += .3; lg.j += (Math.min(400, off - lg.o) - lg.j) * .08; a[1].split(';').forEach(function (l) {
      var v = l.split(','); p = pid(v[0]); if (!own(p) || p === A.me) return; p.tx = num(v[1], -HALF, HALF); p.ty = num(v[2], -HALF, HALF); p.tyaw = num(v[3], -4, 4); p.gun = num(v[4], 0, GUNS.length - 1) | 0; p.mv = v[5] === '1'; if (!p.dead) p.hp = num(v[6], 0, 100);
      p.lg = lg; if (!p.sn) p.sn = []; if (p.sn.length && st0 <= p.sn[p.sn.length - 1].t) return; p.sn.push({ t: st0, x: p.tx, y: p.ty, w: p.tyaw }); if (p.sn.length > 12) p.sn.shift();
    }); }
    else if (t === 's') { p = pid(a[1]); if (own(p)) fired(p, num(a[2], 0, GUNS.length - 1) | 0); }
    else if (t === 'h') { p = pid(a[1]); s = pid(a[5]); if (p && own(s) && owns(p)) { var gb = a[2] === 'g', gi = gb ? 0 : num(a[2], 0, GUNS.length - 1) | 0, gg = GUNS[gi], top1 = gb ? 95 : gg.dmg * 1.3 * (gg.boom ? .85 : 1.4 * (gg.pel || 1)) + 1; if (!s.dead && !s.away && !p.away && fair(s, (gb ? 'g' : gg.id) + p.id, gb ? .6 : gg.burst ? .1 : gg.gap * .5)) wound(p, s, gb ? 'g' : gi, Math.min(top1, num(a[3], 0, 220))); } }
    else if (t === 'k') { p = pid(a[1]); if (own(p)) fell(p, pid(a[2]), a[3] === 'g' ? 'g' : num(a[3], 0, GUNS.length - 1) | 0); }
    else if (t === 'r') { p = pid(a[1]); if (own(p) && p !== A.me) rise(p, num(a[2], -HALF, HALF), num(a[3], -HALF, HALF)); }
    else if (t === 'x') boom({ x: num(a[1], -HALF, HALF) - A.me.wx, y: num(a[2], -HALF, HALF) - A.me.wy, z: num(a[3], -2, 9) }, num(a[4], .5, 3));
    else if (t === 'f') blind(num(a[1], -HALF, HALF), num(a[2], -HALF, HALF), pid(from));
    else if (t === 'c' && h) { A.t = num(a[1], 0, 600); (a[2] || '').split(';').forEach(function (l) { var v = l.split(','); p = pid(v[0]); if (p) { p.k = num(v[1], 0, 999); p.d = num(v[2], 0, 999); } }); if (a.length > 3) { var ids = a[3].split(';').filter(Boolean).map(function (l) { putLoot(l.split(',')); return parseInt(l, 10); }); A.loot = A.loot.filter(function (o) { return ids.indexOf(o.id) >= 0; }); } }
    else if (t === 'l' && h) putLoot((a[1] || '').split(','));
    else if (t === 'lt' && mine()) took(parseInt(a[1], 10), from, 1);
    else if (t === 'lg' && h) took(parseInt(a[1], 10), a[2]);
    else if (t === 'b') heardMeme(a[1]);
    else if (t === 'e' && h) ended();
  }
  function heardMeme(i) { var t = Date.now(); if (t - (heardMeme.t || 0) < 700) return; heardMeme.t = t; meme(parseInt(i, 10), 1); }
  function fired(p, g) { p.gun = g; p.muz = .07; p.seen = 1.5; var d = len(p); play(GUNS[g].id, (SHOTVOL[GUNS[g].id] || .8) * clamp(4 / (d + 3), .08, .7), .9 + rnd() * .15); }
  function blind(x, y, src) { boom({ x: x - A.me.wx, y: y - A.me.wy, z: -.4 }, .7); A.pl.forEach(function (p) { if (!owns(p) || p.dead || src && !foes(p, src)) return; var b = { wx: x, wy: y }, dx = p.wx - x, dy = p.wy - y; if (dx * dx + dy * dy > 90 || !sees(p, b)) return; if (p === A.me) G.white = 2; else p.stun = 2.5; }); }
  function arenaBlast(r) {                     // grenades, flashes and rockets that this player threw
    var m = A.me, x = clamp(r.x + m.wx, -HALF, HALF), y = clamp(r.y + m.wy, -HALF, HALF), c0 = { wx: x, wy: y };
    if (r.kind === 'flashes') { tell('f|' + x.toFixed(1) + '|' + y.toFixed(1)); blind(x, y, m); return; }
    boom(r, 1.7); tell(['x', x.toFixed(1), y.toFixed(1), r.z.toFixed(1), 1.7].join('|')); var rad = r.kind ? 3.6 : r.r + .4, any = 0;
    A.pl.forEach(function (p) { if (p.dead || p.away || !foes(p, m)) return; var dx = p.wx - x, dy = p.wy - y, d = Math.sqrt(dx * dx + dy * dy + Math.pow(r.z + .55, 2)); if (d < rad && (d < .9 || sees(p, c0))) { any = 1; strike(m, p, r.kind ? 'g' : r.gi, (r.kind ? 95 : r.d * .85) * (1 - .55 * d / rad), 0); } }); if (any && !r.kind) G.hits++;
  }

  function arenaStep(dt) {
    var m = A.me, h = heading(), i, a;
    if (G.face !== null) { if (hasPose) { offYaw += h - G.face; hasPose = false; } else if (!N || !N.pose()) yaw = G.face; G.face = null; aimAt(dt); h = heading(); }
    if (!G.dead) {
      if (G.over && party) jx = jy = 0; var l = Math.sqrt(jx * jx + jy * jy), sp = 4.3 * (ads ? .5 : 1) * dt / Math.max(1, l), ox = m.wx, oy = m.wy; solid(m, ox + (Math.sin(h) * jy + Math.cos(h) * jx) * sp, oy + (Math.cos(h) * jy - Math.sin(h) * jx) * sp, .4); shift(m.wx - ox, m.wy - oy); m.mv = l > .15; G.gait = (G.gait || 0) + (m.mv ? l * dt * 8.7 : 0); G.pace = (G.pace || 0) + ((m.mv ? Math.min(1, l) : 0) - (G.pace || 0)) * Math.min(1, dt * 8); G.strafe = (G.strafe || 0) + (jx - (G.strafe || 0)) * Math.min(1, dt * 7);
      if (m.mv) { G.step = (G.step || 0) + l * dt; if (G.step > .36) { G.step = 0; play('step', .16, .9 + rnd() * .2); } }
    }
    m.yaw = h; m.hp = G.hp; m.gun = gun.g.i; m.prot = Math.max(0, m.prot - dt);
    if (m.dead) { m.dead -= dt; if (m.dead <= 0) { a = spot(m); rise(m, a[0], a[1]); faceIn(); G.dead = 0; G.hp = 100; G.nades = G.maxN; G.flashes = 2; label(); G.slots.forEach(function (s) { s.ammo = s.g.mag; }); tell('r|' + m.id + '|' + m.wx.toFixed(2) + '|' + m.wy.toFixed(2)); say('Fight', 1); } else G.dead = m.dead; }
    A.pl.forEach(function (p) {
      if (p.doom && (p.doom -= dt) <= 0) { p.doom = 0; floor1(p); }
      if (p === m) return; p.muz -= dt; p.seen = Math.max(0, p.seen - dt); p.prot = Math.max(0, p.prot - dt);
      if (G.over && party) { if (!p.dead) p.tyaw += dt * 7; } else if (p.bot && mine()) bot(p, dt); else glide(p, dt);
      p.yaw += Math.atan2(Math.sin(p.tyaw - p.yaw), Math.cos(p.tyaw - p.yaw)) * (1 - Math.exp(-dt * 12)); var gx = p.wx - p.lx, gy = p.wy - p.ly, gl = Math.sqrt(gx * gx + gy * gy); p.lx = p.wx; p.ly = p.wy; if (gl < 1) { p.go += (gl / dt - p.go) * Math.min(1, dt * 10); p.ph += gl / 1.7 * (gx * Math.sin(p.yaw) + gy * Math.cos(p.yaw) < -.3 * gl ? -1 : 1); } if (p.dead) p.fallT += dt; p.x = p.wx - m.wx; p.y = p.wy - m.wy;
    });
    for (i = A.feed.length - 1; i >= 0; i--) if ((A.feed[i].t -= dt) <= 0) A.feed.splice(i, 1);
    loot(dt); if (G.over) return; A.t -= dt; A.sent -= dt; A.clock -= dt;
    if (A.sent <= 0) { A.sent = .1; tell('q|' + A.pl.filter(owns).map(function (p) { return [p.id, p.wx.toFixed(2), p.wy.toFixed(2), Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)).toFixed(2), p.gun, p.mv ? 1 : 0, Math.round(p.hp)].join(','); }).join(';') + '|' + Date.now()); }
    if (mine()) { if (A.clock <= 0) { A.clock = 3; tell('c|' + Math.max(0, A.t).toFixed(0) + '|' + board() + '|' + A.loot.map(function (o) { return [o.id, o.k, o.wx.toFixed(1), o.wy.toFixed(1)].join(','); }).join(';')); } if (A.t <= 0) over(); } else if (A.t < -8) ended();     // the host went silent
  }
  // Other players are shown a blink in the past (120 to 300 ms, more on a shaky connection), so there are always two known places to move between.
  function glide(p, dt) {
    var L = p.sn, i, a, b, k, t; if (!L || !L.length || !p.lg) { k = 1 - Math.exp(-dt * 10); p.wx += (p.tx - p.wx) * k; p.wy += (p.ty - p.wy) * k; return; }
    t = Date.now() - p.lg.o - clamp(115 + p.lg.j * 2, 120, 300); for (i = L.length - 1; i > 0 && L[i - 1].t > t; i--); b = L[i]; a = L[Math.max(0, i - 1)]; if (t > L[L.length - 1].t) { a = L[Math.max(0, L.length - 2)]; b = L[L.length - 1]; }
    k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1 + 120 / (b.t - a.t)) : 1; if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 5) k = k < 1 ? 0 : 1; var x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, m = Math.abs(x - p.wx) + Math.abs(y - p.wy) > 3 ? 1 : 1 - Math.exp(-dt * 30); solid(p, p.wx + (x - p.wx) * m, p.wy + (y - p.wy) * m, .3); p.tyaw = a.w + Math.atan2(Math.sin(b.w - a.w), Math.cos(b.w - a.w)) * Math.min(1, k);
  }
  // Presents: the host puts them down, the host decides who got one, so nobody can take the same one twice.
  function loot(dt) {
    var m = A.me, i, x, y, ok; if (mine() && !G.over && (A.lootT -= dt) <= 0) {
      A.lootT = 11; if (A.loot.length < 3) { for (i = 0; i < 40; i++) { x = (rnd() - .5) * (2 * HALF - 4); y = (rnd() - .5) * (2 * HALF - 4); ok = !COVER.some(function (k) { return x > k.x0 - .9 && x < k.x1 + .9 && y > k.y0 - .9 && y < k.y1 + .9; }) && !A.pl.some(function (p) { return Math.abs(p.wx - x) + Math.abs(p.wy - y) < 4; }) && !A.loot.some(function (o) { return Math.abs(o.wx - x) + Math.abs(o.wy - y) < 6; }); if (ok) break; } if (ok) { var o = [++A.lootN, rnd() * 3 | 0, x.toFixed(1), y.toFixed(1)]; putLoot(o); tell('l|' + o.join(',')); } }
    }
    A.loot.forEach(function (o) { o.x = o.wx - m.wx; o.y = o.wy - m.wy; if (!m.dead && !o.asked && o.x * o.x + o.y * o.y < 1) { o.asked = 1; setTimeout(function () { o.asked = 0; }, 1500); if (mine()) took(o.id, m.id, 1); else tell('lt|' + o.id); } });
  }
  function putLoot(v) { var id = parseInt(v[0], 10); if (!(id > 0) || A.loot.length > 5 || A.loot.some(function (o) { return o.id === id; })) return; A.lootN = Math.max(A.lootN, id); A.loot.push({ id: id, gift: 1, k: num(v[1], 0, 2) | 0, wx: num(v[2], -HALF, HALF), wy: num(v[3], -HALF, HALF), x: 0, y: 0 }); }
  function took(id, who1, shout) { var o = A.loot.filter(function (q) { return q.id === id; })[0]; if (!o) return; A.loot.splice(A.loot.indexOf(o), 1); if (shout) tell('lg|' + id + '|' + who1); if (who1 !== A.me.id) return; confetti({ x: o.x, y: o.y, z: -.8 }, 14); play('coin', .6); if (o.k === 0) G.hp = Math.min(G.max, G.hp + 40); else if (o.k === 1) { G.nades++; label(); } else G.turbo = 8; say(GIFT[o.k][0], 1.3); }
  function bot(p, dt) {
    if (p.dead) { p.dead -= dt; p.mv = 0; if (p.dead <= 0) { var s = spot(p); rise(p, s[0], s[1]); p.shots = 0; tell('r|' + p.id + '|' + p.wx.toFixed(2) + '|' + p.wy.toFixed(2)); } return; }
    p.hurtT += dt; if (p.hurtT > 5) p.hp = Math.min(100, p.hp + dt * 10); p.stun -= dt; if (p.stun > 0) { p.mv = 0; p.tyaw += dt * 3; return; }
    p.think -= dt; if (p.think <= 0) {          // pick whom to fight a few times a second
      p.think = .25; var best = null, bd = 1e9; A.pl.forEach(function (o) { if (o.dead || o.away || !foes(o, p)) return; var d = Math.abs(o.wx - p.wx) + Math.abs(o.wy - p.wy) + (sees(p, o) ? 0 : 14); if (d < bd) { bd = d; best = o; } });
      if (best !== p.aim) p.wait = .75 - A.tier * .06; p.aim = best; p.los = best && sees(p, best); if (rnd() < .3) p.dir = (rnd() * 3 | 0) - 1;
    }
    var o = p.aim, sp = 3 * dt, d = 9, vx = 0, vy = 0; if (o && o.dead) o = null;
    if (o) { var dx = o.wx - p.wx, dy = o.wy - p.wy; d = Math.sqrt(dx * dx + dy * dy) || .1; if (p.los) { p.tyaw = Math.atan2(dx, dy); var f = d > 9 ? .8 : d < 4 ? -.7 : 0, side = p.dir || 0; vx = dx / d * f + dy / d * side * .8; vy = dy / d * f - dx / d * side * .8; p.way = null; } }
    if (!vx && !vy && !(o && p.los)) { if (!p.way || Math.abs(p.way[0] - p.wx) + Math.abs(p.way[1] - p.wy) < 1) p.way = o && rnd() < .7 ? [clamp(o.wx + (rnd() - .5) * 8, 1 - HALF, HALF - 1), clamp(o.wy + (rnd() - .5) * 8, 1 - HALF, HALF - 1)] : [(rnd() - .5) * (2 * HALF - 3), (rnd() - .5) * (2 * HALF - 3)]; vx = p.way[0] - p.wx; vy = p.way[1] - p.wy; p.tyaw = Math.atan2(vx, vy); }
    var l = Math.sqrt(vx * vx + vy * vy); p.mv = l > .1; if (p.mv && solid(p, p.wx + vx / Math.max(1, l) * sp, p.wy + vy / Math.max(1, l) * sp, .4)) { p.dir = -(p.dir || 1); if (rnd() < .06) p.way = null; }
    p.wait -= dt; if (!o || !p.los || p.wait > 0 || d > 20) return; p.shots++; p.wait = p.shots % 24 === 0 ? 1.8 : p.shots % 4 === 0 ? .55 : .14; p.gun = p.slot % 2 ? 2 : 8; fired(p, p.gun); tell('s|' + p.id + '|' + p.gun);
    if (rnd() < clamp(.42 + A.tier * .035 - d * .018 - (o.mv ? .1 : 0), .08, .7)) strike(p, o, p.gun, 9 + A.tier * .5, 0);
  }

  // ---- drawing the arena ----
  function cam(x, y, z) { return [x * B[0] + y * B[1] + z * B[2], x * B[3] + y * B[4] + z * B[5], -(x * B[6] + y * B[7] + z * B[8])]; }
  function poly(L, fill, line) {               // world corners relative to the eye, cut at the lens
    var V = L.map(function (p) { return cam(p[0], p[1], p[2]); }), O = [], i, n = V.length; for (i = 0; i < n; i++) { var a = V[i], b = V[(i + 1) % n]; if (a[2] > .15) O.push(a); if (a[2] > .15 !== b[2] > .15 && (n > 2 || !i)) { var t = (.15 - a[2]) / (b[2] - a[2]); O.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .15]); } }
    if (O.length < 2) return; c.beginPath(); for (i = 0; i < O.length; i++) c[i ? 'lineTo' : 'moveTo'](W / 2 + F * O[i][0] / O[i][2], H / 2 - F * O[i][1] / O[i][2]); if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.stroke(); }
  }
  function ground() {
    var x = A.me.wx, y = A.me.wy, i, z = -EYE, L = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]]; if (!S.view) poly([[-HALF - x, -HALF - y, z], [HALF - x, -HALF - y, z], [HALF - x, HALF - y, z], [-HALF - x, HALF - y, z]], MAP.floor);
    c.lineWidth = 1.2 * D; for (i = -HALF + 3.25; i < HALF; i += 3.25) { poly([[i - x, -HALF - y, z], [i - x, HALF - y, z]], 0, MAP.line); poly([[-HALF - x, i - y, z], [HALF - x, i - y, z]], 0, MAP.line); }
    for (i = 0; i < 4; i++) { var a = L[i], b = L[(i + 1) % 4]; poly([[a[0] - x, a[1] - y, z], [b[0] - x, b[1] - y, z], [b[0] - x, b[1] - y, z + .5], [a[0] - x, a[1] - y, z + .5]], MAP.edge); }
  }
  function cover(k) {
    var x = A.me.wx, y = A.me.wy, a = k.x0 - x, b = k.x1 - x, d = k.y0 - y, e = k.y1 - y, z = -EYE, t = k.h - EYE; c.lineWidth = D;
    var side = function (p, q0, r, s, col, tr) { poly([[p, q0, z], [r, s, z], [r, s, t], [p, q0, t]], col, col); poly([[p, q0, t - .34], [r, s, t - .34], [r, s, t - .14], [p, q0, t - .14]], tr); poly([[p, q0, z], [r, s, z], [r, s, z + .12], [p, q0, z + .12]], k.d); }, tr = k.t;
    if (d > 0) side(a, d, b, d, k.f[0], tr); if (e < 0) side(a, e, b, e, k.f[1], tr); if (a > 0) side(a, d, a, e, k.f[2], tr); if (b < 0) side(b, d, b, e, k.f[3], tr); if (t < 0) poly([[a, d, t], [b, d, t], [b, e, t], [a, e, t]], k.f[4]);
  }
  function nearest(k) { return Math.sqrt(Math.pow(clamp(A.me.wx, k.x0, k.x1) - A.me.wx, 2) + Math.pow(clamp(A.me.wy, k.y0, k.y1) - A.me.wy, 2)); }
  function man(p) {
    if (p.dead && p.fallT > 2.4 && !party) return; proj(p); if (P.z < .3) return; var s = F / P.z, x = P.x, y = P.y - (party && !p.dead ? Math.abs(Math.sin(G.t * 9)) * .28 * s : 0), h = 2.2 * s, w = 1.76 * s; if (x < -w || x > W + w) return; var foe = foes(p, A.me), n = Math.round((p.yaw - Math.atan2(p.x, p.y)) / (2 * PI) * 12); n = (n % 12 + 12) % 12;
    var im = IM['man_' + (foe ? 'r' : 'b') + (p.dead ? p.fallT < .13 ? 7 : p.fallT < .27 ? 8 : 9 : p.go > .5 ? 1 + (Math.floor(p.ph * 6) % 6 + 6) % 6 : 0) + '_' + (p.dead ? Math.round(n / 3) % 4 * 3 : n)]; if (!im) return; c.save(); c.translate(x, y); c.rotate(-Math.atan2(B[2], B[5])); if (p.prot > 0) c.globalAlpha = .55; if (p.away) c.globalAlpha = .3; if (p.dead) c.globalAlpha = party ? 1 : clamp((2.4 - p.fallT) / .6, 0, 1); else if (p.muz > 0) { c.translate(0, h * .5); c.rotate((n > 0 && n < 6 ? -1 : n > 6 ? 1 : 0) * .035); c.translate(0, -h * .5); } c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
    if (p.dead) return; if (p.muz > 0) { proj({ x: p.x + Math.sin(p.yaw) * .85, y: p.y + Math.cos(p.yaw) * .85, z: -.24 }); if (P.z > .3) { var r = .42 * F / P.z; c.drawImage(flashS[rnd() * 3 | 0], P.x - r, P.y - r, r * 2, r * 2); } }
    var ty = y - h * .46, bw = clamp(.7 * s, 30 * D, 90 * D); text(p.away ? p.name + ' is reconnecting' : p.name, x, ty - 8 * D, 14, foe ? '#ff8a7a' : '#7ff0e6', 'center'); c.fillStyle = 'rgba(11,18,54,.7)'; c.fillRect(x - bw / 2, ty - 4 * D, bw, 5 * D); c.fillStyle = foe ? '#ff6a1f' : '#17a39b'; c.fillRect(x - bw / 2, ty - 4 * D, bw * p.hp / 100, 5 * D);
  }
  function arenaDraw() {
    ground(); var L = COVER.map(function (k) { return [nearest(k), k]; }).concat(A.pl.filter(function (p) { return p !== A.me; }).map(function (p) { return [Math.sqrt(p.x * p.x + p.y * p.y), p]; })); A.loot.forEach(function (o) { L.push([Math.sqrt(o.x * o.x + o.y * o.y), o]); }); L.sort(function (a, b) { return b[0] - a[0]; }); L.forEach(function (o) { if (o[1].gift) { proj({ x: o[1].x, y: o[1].y, z: -EYE + .45 }); if (P.z > .3) { var z = .26 * F / P.z; cube(P.x, P.y + Math.sin(G.t * 3) * z * .3, z, GIFT[o[1].k][1], G.t * 2); } } else if (o[1].cov) cover(o[1]); else man(o[1]); });
  }
  function arenaHud() {
    var cx = W / 2, s = Math.max(0, Math.ceil(A.t)), t = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2), m = A.me, i, r = 44 * D, X = 24 * D + r, Y = 18 * D + r, h = heading();
    if (G.over) { }                               // the banner needs the room
    else if (A.team) { text(tally(m.team), cx - 54 * D, 40 * D, 34, '#7ff0e6', 'right'); text(tally(1 - m.team), cx + 54 * D, 40 * D, 34, '#ff8a7a'); text(t, cx, 34 * D, 24, '#fff', 'center'); text('First to ' + A.limit, cx, 54 * D, 14, '#fff', 'center'); }
    else { var pl = 1, top = 0; A.pl.forEach(function (p) { if (p.k > m.k) pl++; if (p !== m) top = Math.max(top, p.k); }); text(t, cx, 34 * D, 24, '#fff', 'center'); text('You ' + m.k + ', best rival ' + top + ', first to ' + A.limit, cx, 55 * D, 15, '#fff', 'center'); }
    // radar: teammates always, enemies while they shoot
    c.fillStyle = 'rgba(11,18,54,.55)'; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5 * D; c.stroke(); var k = r / 17, co = Math.cos(h), si = Math.sin(h);
    A.pl.forEach(function (p) { if (p.dead || p === m || foes(p, m) && p.seen <= 0) return; var dx = p.x * co - p.y * si, dy = p.x * si + p.y * co, l = Math.sqrt(dx * dx + dy * dy), q0 = Math.min(1, 15 / (l || 1)); c.fillStyle = foes(p, m) ? '#ff5a45' : '#3fe0d4'; c.beginPath(); c.arc(X + dx * q0 * k, Y - dy * q0 * k, 4 * D, 0, 7); c.fill(); });
    A.loot.forEach(function (o) { var dx = o.x * co - o.y * si, dy = o.x * si + o.y * co, l = Math.sqrt(dx * dx + dy * dy), q0 = Math.min(1, 15 / (l || 1)); c.fillStyle = GIFT[o.k][1]; c.fillRect(X + dx * q0 * k - 3.5 * D, Y - dy * q0 * k - 3.5 * D, 7 * D, 7 * D); });
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X, Y - 6 * D); c.lineTo(X + 4.5 * D, Y + 5 * D); c.lineTo(X - 4.5 * D, Y + 5 * D); c.fill();
    if (!G.over) for (i = 0; i < A.feed.length; i++) text(A.feed[i].a + '  ›  ' + A.feed[i].b + ' (' + A.feed[i].g + ')', W - (S.view ? 198 : 138) * D, (30 + i * 19) * D, 14, A.feed[i].me ? '#ffcf1a' : '#fff', 'right');
    if (m.prot > 0 && !G.dead) text('Protected', cx, H * .74, 16, '#7ff0e6', 'center');
  }

  // ---------- one step ----------
  function step(dt) {
    var g = gun.g, i, e; G.t += dt; bobT += dt; look(dt);
    var up = ads && G.relT <= 0 && G.swapT <= 0 && !G.dead && !G.over; G.aim = clamp(G.aim + (up ? dt / .2 : -dt / .16), 0, 1); zoom = 1 + (g.z - 1) * ease(g.lens ? (G.aim - .5) * 2 : G.aim);
    if (N && Math.abs(zoom - zoomSent) > .004) { N.zoom(zoom); zoomSent = zoom; }
    if (N && G.t - (G.fovT || -9) > 1) { baseFov = N.fov() || 60; G.fovT = G.t; G.cam = N.camera(); lamp(); }
    F = W / 2 / Math.tan(baseFov * PI / 360) * zoom;
    if (G.mode === 'duel') readEye(); sense(dt); G.hintT = (G.hintT || 0) - dt; if (G.holes) age(G.holes, dt, function () { return 9; }); if (A) { arenaStep(dt); if (!A) return; }

    var mv = N && N.move && (G.mode !== 'arena' || S.view) && G.cam === 'on' ? N.move() : 0; if (mv > 8.5 && G.t > 1) { if (!(G.runT > 0)) buzz(120); G.runT = 1.2; } else if (G.runT > 0) G.runT -= dt;      // running with a phone is not allowed: the blaster sleeps
    if (held() && G.mode === 'duel') trig = false;
    // the gun
    G.cool -= dt; G.want = (G.want || 0) - dt; G.heat = Math.max(0, (G.heat || 0) - dt * 1.4); G.muz -= dt; G.mark -= dt;
    if (G.relT > 0) {
      G.relT -= dt; var rp = 1 - G.relT / G.relL; if (G.relS < 1 && rp > .18) { G.relS = 1; play('magout', .6); } if (G.relS < 2 && rp > .62) { G.relS = 2; play('magin', .7); } if (G.relS < 3 && rp > .86) { G.relS = 3; play('bolt', .6); }
      if (G.relT <= 0) gun.ammo = g.mag;
    }
    G.slide += dt; G.side *= Math.exp(-dt * 10);
    if (G.swapT > 0) { G.swapT -= dt; if (G.swapT < .25 && !G.swapped) { G.swapped = 1; G.cur ^= 1; gun = G.slots[G.cur]; } }
    if (G.co && !G.over) { coStep(dt); if (!G || G.over) return; } if (G.dead > 0 && !A && !G.co) { G.dead -= dt; if (G.dead <= 0) { G.dead = 0; G.hp = 100; G.safe = G.t + 1; G.slots.forEach(function (s) { s.ammo = s.g.mag; }); say('Fight', 1); tell('S 100'); } }
    if (G.foeDown > 0) { G.foeDown -= dt; }
    if (!G.dead && !G.over && G.relT <= 0 && G.swapT <= 0 && armed() && !(G.runT > 0)) {
      if (G.burst > 0) { G.bT -= dt; if (G.bT <= 0) { if (gun.ammo > 0) shoot(); G.burst = gun.ammo > 0 ? G.burst - 1 : 0; G.bT = .07; } }
      else if (G.cool <= 0 && (g.auto ? trig : G.want > 0)) {
        if (gun.ammo > 0) { shoot(); G.want = 0; G.cool += g.gap * (G.turbo > 0 ? .6 : 1); if (G.cool < 0) G.cool = g.gap; if (g.burst) { G.burst = g.burst - 1; G.bT = .07; } } else reload();
      } else if (gun.ammo <= 0 && G.cool < 0) reload();
    }
    if (G.cool < -.05) G.cool = -.05;
    G.recV += -G.rec * 420 * dt; G.recV *= Math.exp(-dt * 24); G.rec += G.recV * dt * 6; G.shake *= Math.exp(-dt * 8); G.red *= Math.exp(-dt * 2.5); G.white = Math.max(0, G.white - dt);
    G.msgT -= dt; G.comboT -= dt; G.hurtT += dt; if (!G.dead && !G.over && G.hurtT > 4 && G.hp < G.max) G.hp = Math.min(G.max, G.hp + dt * (G.mode === 'duel' || A ? 10 : Math.max(5, 14 - G.lv)));

    // enemies
    var cap = Math.min(weak ? 5 : 7, 3 + Math.floor(G.lv / 2)), alive = G.foes.length;
    if (G.mode !== 'duel' && !A && !G.over) {
      G.spawnT -= dt;
      if (G.mode === 'practice') { if (G.spawnT <= 0 && alive < 3) { spawn(['scout', 'scout', 'striker', 'swarm', 'heavy'][rnd() * 5 | 0]); G.spawnT = 1.5; } }
      else if (!G.inWave) { G.rest -= dt; if (G.rest <= 0) nextWave(); }
      else if (G.co && G.co.out) { }
      else if (G.queue.length) { if (G.spawnT <= 0 && alive < cap) { spawn(G.queue.shift()); G.spawnT = Math.max(.45, 1.3 - G.lv * .1); } }
      else if (!alive) waveDone();
      if (G.mode === 'ranked' && G.inWave && !G.over) { G.time -= dt; if (G.time <= 0) { G.time = 0; finish(false); } }
    }
    var busy = 0; G.foes.forEach(function (o) { if (!o.die && (o.vol > 0 || o.fire <= .5 && o.k !== 'swarm')) busy++; });
    for (i = G.foes.length - 1; i >= 0; i--) {
      e = G.foes[i]; if (e.doom && !e.die && (e.doom -= dt) <= 0) { fall1(e); confetti(e, 20); oof(.8); } if (e.die) { if (crash(e, dt)) G.foes.splice(i, 1); continue; }
      e.born += dt; e.hit -= dt; e.ping = (e.ping || 0) - dt; e.stun = Math.max(0, e.stun - dt); var f = e.f, rage = f.big && e.hp < e.max / 2;
      mind(e, dt, alive); steer(e, dt); fly1(e, dt, rage); place(e);
      if (e.k === 'swarm') { if (e.d < 1.1) { G.foes.splice(i, 1); boom(e, 1); damage(f.dmg * (G.mode === 'practice' ? .5 : 1) * (1 + G.lv * .05) * G.df.dm, e); } continue; }
      if (G.over || e.stun || e.doom || G.dead) continue;
      var next = e.fire - dt, begins = e.fire > .5 && next <= .5; if (!begins || busy < 2 + Math.floor(G.lv / 2.5)) { if (begins) busy++; e.fire = next; }      // only a few may attack at once
      if (e.k === 'marks' && e.fire < 1.1 && !e.charged) { e.charged = 1; play('charge', .35, .5); }
      if (e.fire <= 0) { e.charged = 0; e.vol = f.n + (rage ? 2 : 0); e.volT = 0; e.fire = f.gap / G.df.sp * Math.max(.45, 1 - G.lv * .05) * (rage ? .7 : 1) * (.8 + rnd() * .5) + e.vol * .14; }
      if (e.vol > 0 && (e.volT -= dt) <= 0) { e.vol--; e.volT = .14; bolt(e, f); }
      if (f.big && (e.call -= dt) <= 0) {                                               // bosses call for help, Nemesis also jumps
        e.call = rage ? 6 : 9; if (G.foes.length < cap + 2) { spawn('swarm', e); spawn('swarm', e); }
        if (e.k === 'nemesis') { burstFx(e, 16, '#ff6a1f', 5); e.a += (rnd() < .5 ? -1 : 1) * (1 + rnd()); e.ta = e.a; e.vt = 0; place(e); burstFx(e, 16, '#ff6a1f', 5); play('warn', .35, 1.4); }
      }
    }
    for (i = G.bolts.length - 1; i >= 0; i--) { e = G.bolts[i]; var l0 = len(e); e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; var so = stops(e, l0); if (so) { so.hitT = G.t; var l1 = Math.max(len(e), .1); chip(e.x / l1, e.y / l1, e.z / l1, so.d, so); G.saved = (G.saved || 0) + 1; G.bolts.splice(i, 1); if (G.saved === 1) { G.hint = 'The ' + so.name.toLowerCase() + ' blocked that shot'; G.hintT = 2.4; } continue; } if (len(e) < .5) { G.bolts.splice(i, 1); damage(e.d, { x: -e.vx, y: -e.vy, z: -e.vz }); } }
    for (i = G.rockets.length - 1; i >= 0; i--) {
      e = G.rockets[i]; e.t += dt; var r0 = len(e); if (e.g) e.vz -= e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; var near = e.fuse ? e.t > e.fuse : e.t > 1.2;
      var rs = near ? null : stops(e, r0); if (rs) { rs.hitT = G.t; if (e.fuse) { e.vx *= -.35; e.vy *= -.35; e.vz *= .5; e.x += e.vx * dt * 3; e.y += e.vy * dt * 3; } else { near = true; var bk = Math.min(1, Math.max(.2, rs.d - .1) / Math.max(len(e), .1)); e.x *= bk; e.y *= bk; e.z *= bk; } }      // it bursts on the surface, not inside the furniture
      if (!near) near = G.foes.some(function (o) { var x = o.x - e.x, y = o.y - e.y, z = o.z - e.z; return !o.die && x * x + y * y + z * z < Math.pow(o.f.r + .35, 2); });
      if (A && !near) { var rx = e.x + A.me.wx, ry = e.y + A.me.wy, rz = e.z + EYE; if (rz < .05) { if (e.fuse) { e.z = .05 - EYE; e.vz = Math.abs(e.vz) * .4; e.vx *= .6; e.vy *= .6; } else near = true; } if (Math.abs(rx) > HALF || Math.abs(ry) > HALF) near = !e.fuse || near; COVER.forEach(function (k) { if (rx > k.x0 && rx < k.x1 && ry > k.y0 && ry < k.y1 && rz < k.h) { if (e.fuse) { e.vx *= -.3; e.vy *= -.3; e.x += e.vx * dt * 3; e.y += e.vy * dt * 3; } else near = true; } }); if (!near && !e.fuse) near = A.pl.some(function (p) { return !p.dead && foes(p, A.me) && Math.pow(p.x - e.x, 2) + Math.pow(p.y - e.y, 2) < .5 && e.z < .5; }); }
      if (!e.fuse && rnd() < .7) burstFx(e, 1, '#ffb36b', .5);
      if (near) { G.rockets.splice(i, 1); if (e.kind || A) pop(e); else { var k = G.kills, s0 = G.mark; G.mark = 0; splash(e, e.r, e.d); if (G.mark > 0 || G.kills > k) G.hits++; else G.mark = s0; } }
    }
    age(G.fx, dt, function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (!p.sheet && !p.ring && !p.puff) p.vz -= 6 * dt; return p.l; });
    if (G.turbo > 0) G.turbo -= dt; if (G.gifts) age(G.gifts, dt, function () { return 14; }); hum();
    age(G.tx, dt, function (p) { p.y -= 60 * D * dt; return .7; }); age(G.tr, dt, function () { return .13; });
    if (G.spl) age(G.spl, dt, function () { return 1.5; });
    age(G.puff, dt, function () { return .55; }); age(G.sh, dt, function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 1500 * dt; p.r += dt * 14; return .7; });
    for (i = G.dirs.length - 1; i >= 0; i--) if ((G.dirs[i].t -= dt) <= 0) G.dirs.splice(i, 1);
    if (G.over) { G.over -= dt; if (party && (G.conf = (G.conf || 0) - dt) <= 0) { G.conf = .16; i = heading() + (rnd() - .5) * 1.6; confetti({ x: Math.sin(i) * 3, y: Math.cos(i) * 3, z: 1.4 }, 7); } if (G.over <= 0) results(); }
  }
  function age(L, dt, f) { for (var i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t > f(L[i])) L.splice(i, 1); } }

  function bolt(e, f) {
    var l = len(e), v = e.k === 'marks' ? 24 : 6 + G.lv * .7, s = f.n > 1 ? .5 : 0, x = e.x + (rnd() - .5) * f.w * s, y = e.y + (rnd() - .5) * f.w * s, z = e.z; l = Math.sqrt(x * x + y * y + z * z);
    e.push += e.f.big ? .4 : 1.1; e.nv += 2.5; G.bolts.push({ x: x, y: y, z: z, vx: -x / l * v, vy: -y / l * v, vz: -z / l * v, d: f.dmg * (G.mode === 'practice' ? .5 : 1) * (1 + G.lv * .05) * G.df.dm }); play('laser', .3, e.k === 'marks' ? .6 : .9 + rnd() * .3);
  }

  // ---------- drawing ----------
  function text(s, x, y, px, col, al) { c.font = '700 ' + Math.round(px * D) + 'px LS,"Roboto Condensed",sans-serif-condensed,sans-serif'; c.textAlign = al || 'left'; c.lineWidth = 4 * D; c.lineJoin = 'round'; if (col !== '#0b1236') { c.strokeStyle = 'rgba(11,18,54,.75)'; c.strokeText(s, x, y); } c.fillStyle = col || '#fff'; c.fillText(s, x, y); }
  function render() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); if (!G) return;
    var sx = 0, sy = 0, i, e, s; if (G.shake > .02) { sx = (rnd() - .5) * G.shake * 16 * D; sy = (rnd() - .5) * G.shake * 16 * D; }
    if (!N || G.cam === 'denied' || G.cam === 'off' || A && !S.view) backdrop();
    c.setTransform(1, 0, 0, 1, sx, sy);
    if (A) arenaDraw(); else if (OB) marks();
    var L = G.foes.concat(G.bolts, G.rockets); L.forEach(function (o) { o.dz = -(o.x * B[6] + o.y * B[7] + o.z * B[8]); }); L.sort(function (a, b) { return b.dz - a.dz; });
    if (!A) for (i = 0; i < G.foes.length; i++) shade(G.foes[i]);
    (G.gifts || []).forEach(function (o) { proj(o); if (P.z < .3) return; var z = .24 * F / P.z; cube(P.x, P.y + Math.sin(G.t * 3) * z * .25, z, GIFT[o.k][1], G.t * 2); });
    for (i = 0; i < L.length; i++) {
      e = L[i]; if (e.dz < .3) continue; proj(e); s = F / e.dz;
      if (e.f) { var hb = hideBehind(e); foe(e, s); if (hb) c.restore(); }
      else if (e.d && !e.vz0 && !e.r) { var r = Math.min(.55 * s, H * .16); c.drawImage(glow, P.x - r, P.y - r, r * 2, r * 2); }
      else { var b = Math.min(.16 * s, H * .06); c.fillStyle = e.kind ? (e.kind === 'nades' ? '#3b3f45' : '#f1efe6') : '#ff6a1f'; c.beginPath(); c.arc(P.x, P.y, b, 0, 7); c.fill(); if (!e.kind) c.drawImage(flashS[1], P.x - b * 3, P.y - b * 3, b * 6, b * 6); }
    }
    for (i = 0; i < G.fx.length; i++) {
      e = G.fx[i]; proj(e); if (P.z < .3) continue; var k = 1 - e.t / e.l; s = F / P.z * e.s; c.globalAlpha = Math.max(0, Math.min(1, k * 1.5));
      if (e.sheet) { var bm = IM.boom, cell = bm.width / 4, fr = Math.min(15, (1 - k) * 16 | 0); c.globalAlpha = 1; c.save(); c.translate(P.x, P.y); c.rotate(e.r); c.drawImage(bm, fr % 4 * cell, (fr >> 2) * cell, cell, cell, -s, -s, s * 2, s * 2); c.restore(); }
      else if (e.puff) { c.globalAlpha *= .55; c.fillStyle = e.c; c.beginPath(); c.arc(P.x, P.y, s * (1.6 - k * .8), 0, 7); c.fill(); }
      else if (e.ring) { c.strokeStyle = '#fff'; c.lineWidth = 5 * D * k; c.beginPath(); c.arc(P.x, P.y, s * (1 - k * k), 0, 7); c.stroke(); }
      else { c.fillStyle = e.c; c.fillRect(P.x - s / 2, P.y - s / 2, s, s); }
    }
    c.globalAlpha = 1;
    for (i = 0; i < G.tx.length; i++) { e = G.tx[i]; c.globalAlpha = Math.max(0, 1 - e.t / .7); text(e.s, e.x, e.y, e.c ? 26 : 19, e.c ? '#ffcf1a' : e.g ? '#7fe3ff' : '#fff', 'center'); } c.globalAlpha = 1;
    if (G.mode === 'duel') target();
    var sc = scanning(); if (!sc) weapon(sx, sy); c.setTransform(1, 0, 0, 1, 0, 0); if (sc) senseHud(); else hud();
  }
  // Where the blades sit on each drone, in model units: side, height, depth, radius.
  var ROTOR = { scout: [.66, .03, 0, .2], swarm: [0, .5, .02, .34], striker: [.74, .2, 0, .3], shield: [.42, .66, .02, .3], marks: [.84, .3, .2, .32], heavy: [.92, .72, 0, .42], boss: [1.15, .86, 0, .5], nemesis: [1.25, .62, -.1, .44] };
  function blades(e, w, yaw) {                  // blurred discs with two blades racing round
    var r = ROTOR[e.k], u = w / 2.908, k, i, a; if (!r) return; var R = r[3] * u, flat = clamp(.2 - e.nod * .3, .08, .5), slow = e.die ? .25 : e.stun ? .5 : 1;
    for (k = r[0] ? -1 : 1; k < 2; k += 2) {
      var x = (k * r[0] * Math.cos(yaw) - r[2] * Math.sin(yaw)) * u, y = -r[1] * u; c.save(); c.translate(x, y); c.scale(1, flat); c.fillStyle = 'rgba(235,245,255,.2)'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      if (!weak) for (i = 0; i < 3; i++) { a = (G.t * 47 * slow * k + e.ph + i * .22) % (PI * 2); c.strokeStyle = 'rgba(20,28,60,' + (.42 - i * .12) + ')'; c.lineWidth = Math.max(1, R * .17); c.beginPath(); c.moveTo(Math.cos(a) * R, Math.sin(a) * R); c.lineTo(-Math.cos(a) * R, -Math.sin(a) * R); c.stroke(); } c.restore();
    }
  }
  function shade(e) {                           // soft shadow on the floor, smaller and lighter the higher it flies
    var up = e.z + 1.45, l = Math.sqrt(e.x * e.x + e.y * e.y); if (up > 5 || smart() && cellD(Math.atan2(e.x, e.y), Math.atan2(-1.45, l)) && cellD(Math.atan2(e.x, e.y), Math.atan2(-1.45, l)) < l - .5) return; proj({ x: e.x, y: e.y, z: -1.45 }); if (P.z < .5) return; var r = e.f.w * .34 * F / P.z * (1 - up * .08); c.save(); c.translate(P.x, P.y); c.rotate(-Math.atan2(B[2], B[5])); c.scale(1, clamp(1.45 / l, .12, .6)); c.globalAlpha = .3 * (1 - up / 5); c.fillStyle = '#0b1236'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1;
  }
  function foe(e, s) {
    var f = e.f, x = P.x, y = P.y, w = f.w * s, n = clamp(Math.round((6 + e.face * 6) / (weak ? 2 : 1)) * (weak ? 2 : 1), 0, 12), k = ease(e.born * 4), im = IM[e.k + '_' + n], r;
    if (!im || x < -w || x > W + w || y < -w || y > H + w) return;
    if (e.k === 'marks' && e.fire < 1.1 && !e.stun && !e.die) { c.strokeStyle = 'rgba(255,122,184,' + (1.15 - e.fire) * .8 + ')'; c.lineWidth = (1.5 + (1.1 - e.fire) * 2) * D; c.beginPath(); c.moveTo(x, y); c.lineTo(W / 2 + (x - W / 2) * .1, H); c.stroke(); }
    if (e.k !== 'swarm' && !e.die && e.fire < .45) k *= 1 + (.45 - e.fire) * .25;       // swells a little before it shoots
    c.save(); c.translate(x, y); c.rotate(e.lean * .45 + e.rot + (e.stun ? Math.sin(G.t * 14) * .2 : 0) - Math.atan2(B[2], B[5])); c.scale(k, k * (1 - Math.abs(e.nod) * .08)); c.drawImage(im, -w / 2, -w / 2, w, w); blades(e, w, (n - 6) * .15);
    if (e.hit > 0 || e.f.big && e.hp < e.max / 2 && Math.sin(G.t * 5) > .8) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .45; c.drawImage(im, -w / 2, -w / 2, w, w); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (guarded(e) && !e.die) { r = f.r * s * 1.35; c.strokeStyle = e.ping > 0 ? '#fff' : 'rgba(127,227,255,.75)'; c.fillStyle = 'rgba(127,227,255,.16)'; c.lineWidth = 3 * D; c.beginPath(); for (var i = 0; i < 6; i++) c.lineTo(Math.cos(i * PI / 3) * r, Math.sin(i * PI / 3) * r); c.closePath(); c.fill(); c.stroke(); }
    if (e.fire < .45 && !e.die && !e.stun) { r = (.45 - e.fire) * 1.8 * s * f.r; c.drawImage(glow, -r, -r, r * 2, r * 2); }   // warning before a shot
    c.restore(); c.globalAlpha = 1;
    if (e.hp < e.max && !e.die && !f.big) { var bw = Math.max(36 * D, f.r * s * 1.6), by = y - f.r * s * 1.5; c.fillStyle = 'rgba(11,18,54,.7)'; c.fillRect(x - bw / 2 - 2, by - 2, bw + 4, 6 * D + 4); c.fillStyle = '#ff6a1f'; c.fillRect(x - bw / 2, by, bw * e.hp / e.max, 6 * D); }
  }
  function bossBar() { var e = G.big, w = W * .36, x = W / 2 - w / 2; text(e.k === 'nemesis' ? 'Nemesis' : 'Boss', W / 2, 24 * D, 20, '#fff', 'center'); c.fillStyle = 'rgba(11,18,54,.7)'; c.fillRect(x - 3 * D, 31 * D, w + 6 * D, 14 * D); c.fillStyle = '#ff6a1f'; c.fillRect(x, 34 * D, w * Math.max(0, e.hp) / e.max, 8 * D); }
  function target() {          // corner marks and hit effects around the detected person
    var e = G.eye, i, p, k, r; if (!G.sig || !G.go) { lockHud(); return; } if (!seesFoe()) { G.dp.length = 0; return; } var u = aimIn(e); if (u[0] > 5) return;
    // the crop is a centred square; wide is the picture's short side as a share of screen width
    var sd = W * e.wide * zoom / e.crop, X = W / 2 - sd * u[0], Y = H / 2 - sd * u[1], b = G.box, n = [X + e.x0 * sd, Y + e.y0 * sd, X + e.x1 * sd, Y + e.y1 * sd];
    if (!b || Math.abs(b[0] - n[0]) > W * .3) b = G.box = n; else { k = 1 - Math.exp(-(G.t - G.boxT) * 16); for (i = 0; i < 4; i++) b[i] += (n[i] - b[i]) * k; } G.boxT = G.t;      // the marks glide with the person
    var x0 = b[0], y0 = b[1], x1 = b[2], y1 = b[3], l = Math.min(x1 - x0, y1 - y0) * .22, bw = x1 - x0, bh = y1 - y0;
    for (i = G.dp.length - 1; i >= 0; i--) { p = G.dp[i]; k = (G.t - p.t) / .7; if (k > 1) { G.dp.splice(i, 1); continue; } r = bw * (.12 + k * .3) * p.s; c.globalAlpha = 1 - k; c.drawImage(smoke, x0 + bw * p.x - r, y0 + bh * p.y - k * bh * .12 - r, r * 2, r * 2); if (k < .35) { c.fillStyle = p.c; for (var j = 0; j < 7; j++) { var q = p.a + j * .9, z = bw * k * 1.5; c.fillRect(x0 + bw * p.x + Math.cos(q) * z, y0 + bh * p.y + Math.sin(q) * z, 6 * D, 6 * D); } } } c.globalAlpha = 1;
    if (G.foeDown > 0) { k = ease((3 - G.foeDown) * 5); c.save(); c.translate((x0 + x1) / 2, y0 + bh * .42); c.rotate(-.16); c.scale(2.2 - 1.2 * k, 2.2 - 1.2 * k); c.globalAlpha = k * Math.min(1, G.foeDown * 2); r = clamp(bw / D * .3, 26, 60); c.strokeStyle = '#ffcf1a'; c.lineWidth = 5 * D; c.strokeRect(-r * 1.75 * D, -r * .72 * D, r * 3.5 * D, r * 1.1 * D); text('BONKED', 0, r * .1 * D, r * .85, '#ffcf1a', 'center'); c.restore(); return; }
    c.strokeStyle = u[0] > e.x0 && u[0] < e.x1 && u[1] > e.y0 && u[1] < e.y1 ? '#ffcf1a' : '#fff'; c.lineWidth = 3 * D; c.beginPath();
    [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(function (p) { c.moveTo(p[0] + l * p[2], p[1]); c.lineTo(p[0], p[1]); c.lineTo(p[0], p[1] + l * p[3]); }); c.stroke();
    r = clamp(bw * .8, 60 * D, 180 * D); y0 = Math.max(y0, 84 * D); c.fillStyle = 'rgba(11,18,54,.7)'; c.fillRect((x0 + x1) / 2 - r / 2, y0 - 14 * D, r, 7 * D); c.fillStyle = '#ff6a1f'; c.fillRect((x0 + x1) / 2 - r / 2, y0 - 14 * D, r * G.dhp / 100, 7 * D); text(foeName, (x0 + x1) / 2, y0 - 21 * D, 16, '#fff', 'center');
  }
  function lockHud() {                          // before a duel: remember the friend's clothes
    var cx = W / 2, cy = H / 2, k = G.sig ? 1 : (G.pics || []).length / 8, r = H * .3, i; if (G.go) return; c.lineCap = 'butt'; for (i = 0; i < 8; i++) { c.strokeStyle = i < k * 8 ? '#5fd26a' : 'rgba(255,255,255,.45)'; c.lineWidth = 8 * D; c.beginPath(); c.arc(cx, cy, r, i / 8 * PI * 2 - PI / 2 + .05, (i + 1) / 8 * PI * 2 - PI / 2 - .05); c.stroke(); }
    if (G.sig) { text('Waiting for ' + foeName, cx, H * .92, 20, '#fff', 'center'); return; } text('Point at ' + foeName, cx, 40 * D, 28, '#ffcf1a', 'center'); text('Stand 2 to 3 big steps apart, so the ring is on their T-shirt', cx, 64 * D, 17, '#fff', 'center'); text('The game learns the colours of their clothes. Wear different colours!', cx, H * .93, 16, '#fff', 'center');
  }
  function puffOn(s, col) { var e = G.eye, u; if (!e || !e.on || G.dp.length > 8) return; u = aimIn(e); G.dp.push({ t: G.t, s: s, a: rnd() * 6, c: col, x: clamp((u[0] - e.x0) / Math.max(.01, e.x1 - e.x0), .1, .9) + (rnd() - .5) * .15, y: clamp((u[1] - e.y0) / Math.max(.01, e.y1 - e.y0), .05, .9) + (rnd() - .5) * .08 }); }
  var BEAM = ['#ffd93b', '#ffb01e', '#c6f24a', '#ff6a5a', '#ff7ab8', '#ffe14a', '#ff9d3a', '#5ab4ff', '#8df05a', '#ff8a1e', '#ff5a5a', '#b77bff'];
  function layer(n, m, dx, dy) { var a = IM[n]; if (a) c.drawImage(a, (m.x + dx) * H, (m.y + dy) * H, m.w * H, m.h * H); }
  function weapon(sx, sy) {
    if (G.dead) return; var g = gun.g, id = g.id, m = ART[id], a = G.aim, hip = 1 - ease(a), i, e, t, R = H * .45;
    if (g.lens && a > .7) {                    // the scope opens like an iris
      if (!lens) lensArt(); t = .3 + .7 * ease((a - .7) / .3); var lw = (W + 40) * t, lh = (H + 40) * t, lx = (W - lw) / 2, ly = (H - lh) / 2 + G.rec * 5 * D;
      c.setTransform(1, 0, 0, 1, sx, sy); c.fillStyle = '#0c0d0e'; if (t < 1) { c.fillRect(-20, -20, W + 40, ly + 21); c.fillRect(-20, ly + lh - 1, W + 40, H); c.fillRect(-20, ly - 1, lx + 21, lh + 2); c.fillRect(lx + lw - 1, ly - 1, W, lh + 2); }
      c.drawImage(lens, lx, ly, lw, lh); R *= t; c.strokeStyle = 'rgba(11,18,54,.9)'; c.lineWidth = 1.5 * D; c.beginPath(); var g0 = 12 * D, X0 = W / 2, Y0 = H / 2;
      c.moveTo(X0 - R, Y0); c.lineTo(X0 - g0, Y0); c.moveTo(X0 + g0, Y0); c.lineTo(X0 + R, Y0); c.moveTo(X0, Y0 + g0); c.lineTo(X0, Y0 + R); if (g.z > 4) { c.moveTo(X0, Y0 - R); c.lineTo(X0, Y0 - g0); }
      for (i = 1; i < 6; i++) { c.moveTo(X0 - 7 * D, Y0 + i * R / 7); c.lineTo(X0 + 7 * D, Y0 + i * R / 7); } c.stroke(); c.fillStyle = '#ff2a12'; c.beginPath(); c.arc(X0, Y0, 2.6 * D, 0, 7); c.fill(); return;
    }
    var sw = G.swapT > 0 ? ease(1 - Math.abs(G.swapT - .25) / .25) : 0, p = G.relT > 0 ? 1 - G.relT / G.relL : -1, tilt = p < 0 ? 0 : ease(p / .14) * ease((1 - p) / .14), knock = p > .6 ? Math.exp(-Math.pow((p - .645) / .025, 2)) : 0;
    var ox = (Math.sin(bobT * 1.3) * .004 + G.lagX) * (hip * .8 + .2) + G.rec * .012 + tilt * -.075, oy = (Math.sin(bobT * 2.1) * .004 - G.lagY) * (hip * .8 + .2) + G.rec * (.02 + .01 * hip) + sw * .55 + tilt * -.035 - knock * .03;
    if (A) { t = G.pace * (hip * .85 + .15); ox += Math.sin(G.gait) * .016 * t; oy += Math.abs(Math.cos(G.gait)) * .02 * t; } var rot = (A ? (G.strafe || 0) * .05 * hip + Math.sin(G.gait || 0) * .012 * (G.pace || 0) * hip : 0) + tilt * -.24 + (p > 0 ? Math.sin(p * PI * 3) * .035 * tilt : 0) - knock * .05 + sw * .45 - G.rec * .045 * hip + G.side * .016 + G.lagX * .9 * hip + G.lagR * (.15 + .6 * hip), big = 1 + G.rec * .035, px = .32 * hip * H, py = .42 * H;
    c.save(); c.translate(W / 2 + ox * H + px, H / 2 + oy * H + py); c.rotate(rot); c.scale(big, big); c.translate(-px, -py);
    var a5 = a * 5, fi = Math.round(a5), at = function (k) { return k > 0 ? m.fm[k - 1] : m.muz; }, mz = at(fi), k0 = Math.min(4, a5 | 0), m0 = at(k0), m1 = at(k0 + 1), mx = mz[0] * H, my = mz[1] * H;
    c.translate((m0[0] + (m1[0] - m0[0]) * (a5 - k0) - mz[0]) * H, (m0[1] + (m1[1] - m0[1]) * (a5 - k0) - mz[1]) * H);      // glides between the drawn poses instead of jumping
    if (hip > .3 && p < 0 && !sw && !G.over) { var bl = c.createLinearGradient(mx, my, 0, 0); bl.addColorStop(0, 'rgba(90,255,120,' + .75 * hip + ')'); bl.addColorStop(1, 'rgba(90,255,120,0)'); c.strokeStyle = bl; c.lineWidth = 2 * D; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx * .25 - ox * H * .75, my * .25 - oy * H * .75); c.stroke(); }
    if (G.muz > 0) { var r = (.13 + g.kick * .06) * H * (.8 + rnd() * .4) * (a > .8 ? .6 : 1); c.save(); c.translate(mx, my); c.rotate(rnd() * 6); c.drawImage(flashS[G.fv || 0], -r, -r, r * 2, r * 2); c.restore(); }
    if (fi > 0) layer(id + '_f' + fi, m.f[fi - 1], 0, 0);
    else {
      // reload: hand to magazine, both drop away, a fresh one comes up, hand returns, bolt is worked
      var h = p < 0 ? 0 : ease(p / .15) * ease((.86 - p) / .16), d = p < 0 ? 0 : p < .4 ? ease((p - .17) / .2) : ease((.64 - p) / .22), s = 0;
      if (p > .86) s = Math.sin((p - .86) / .14 * PI); else if (p < 0) { t = (G.slide - (g.late || 0)) / g.slide; if (t > 0 && t < 1) s = Math.sin(t * PI); else if (gun.ammo <= 0 && !g.late) s = .8; }
      if (id !== 'shotgun' && id !== 'rocket' || p > 0) layer(id + '_m', m.m, m.md[0] * d, m.md[1] * d); else if (id === 'rocket' && gun.ammo > 0) layer(id + '_m', m.m, 0, 0);
      layer(id + '_b', m.b, 0, 0); if (m.s) layer(id + '_s', m.s, m.mv[0] * s, m.mv[1] * s);
      layer(id + '_h', m.h, m.hm[0] * h + m.md[0] * d + (m.pump ? m.mv[0] * s : 0), m.hm[1] * h + m.md[1] * d + (m.pump ? m.mv[1] * s : 0));
    }
    for (i = 0; i < G.sh.length; i++) { e = G.sh[i]; c.save(); c.translate(m.ej[0] * H * hip + e.x * D, m.ej[1] * H * hip + e.y * D); c.rotate(e.r); c.fillStyle = e.c; c.beginPath(); for (var j8 = 0; j8 < 10; j8++) { var r8 = (j8 % 2 ? 4 : 9) * D; c.lineTo(Math.cos(j8 * PI / 5) * r8, Math.sin(j8 * PI / 5) * r8); } c.fill(); c.restore(); }
    for (i = 0; i < G.puff.length; i++) { e = G.puff[i]; t = e.t / .55; r = (.03 + t * .1) * H * e.s; c.globalAlpha = (1 - t) * .7; c.drawImage(smoke, mx + e.vx * t * H - r, my - t * .1 * H - r, r * 2, r * 2); } c.globalAlpha = 1;
    c.restore();
    if (a > .6) { c.fillStyle = 'rgba(255,42,18,.35)'; c.beginPath(); c.arc(W / 2, H / 2, 6 * D, 0, 7); c.fill(); c.fillStyle = '#ff2a12'; c.beginPath(); c.arc(W / 2, H / 2, 2.8 * D, 0, 7); c.fill(); }
    for (i = 0; i < G.tr.length; i++) { e = G.tr[i]; t = e.t / .13; var X = W / 2 + ox * H + mx, Y = H / 2 + oy * H + my; c.globalAlpha = 1 - t; c.strokeStyle = BEAM[g.i]; c.lineWidth = (e.b ? 9 : 5) * D * (1 - t * .5); c.beginPath(); c.moveTo(X + (e.x - X) * t, Y + (e.y - Y) * t); c.lineTo(X + (e.x - X) * Math.min(1, t + .6), Y + (e.y - Y) * Math.min(1, t + .6)); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth *= .35; c.stroke(); } c.globalAlpha = 1;
  }
  function hud() {
    senseHud(); banner();
    var g = gun.g, cx = W / 2, cy = H / 2, i, e, sp = (8 + g.spr * 500 + (G.heat || 0) * 10 + G.rec * 8) * D, aim = G.aim > .5;
    if (!G.dead && !aim) {
      c.lineCap = 'round'; for (i = 0; i < 2; i++) { c.strokeStyle = i ? '#fff' : 'rgba(11,18,54,.6)'; c.lineWidth = (i ? 2.5 : 5) * D; c.beginPath();
        { c.moveTo(cx - sp - 9 * D, cy); c.lineTo(cx - sp, cy); c.moveTo(cx + sp, cy); c.lineTo(cx + sp + 9 * D, cy); c.moveTo(cx, cy - sp - 9 * D); c.lineTo(cx, cy - sp); c.moveTo(cx, cy + sp); c.lineTo(cx, cy + sp + 9 * D); } c.stroke(); }
      c.fillStyle = '#ff6a1f'; c.beginPath(); c.arc(cx, cy, 2.5 * D, 0, 7); c.fill();
    }
    if (G.mark > 0) { var m = (7 + (1 - G.mark / .16) * 6) * D; c.strokeStyle = G.markC ? '#ffcf1a' : '#fff'; c.lineWidth = 3.5 * D; c.beginPath(); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (p) { c.moveTo(cx + p[0] * m, cy + p[1] * m); c.lineTo(cx + p[0] * (m + 9 * D), cy + p[1] * (m + 9 * D)); }); c.stroke(); }
    if (!G.dead && !G.over && G.relT <= 0 && gun.ammo <= g.mag * .25 && !(g.lens && aim)) text(gun.ammo ? 'Low battery' : 'Recharge', cx, cy + 64 * D, 16, Math.sin(G.t * 10) > -.3 ? '#ff8a7a' : '#fff', 'center');
    if (G.relT > 0) { c.strokeStyle = '#ffcf1a'; c.lineWidth = 5 * D; c.beginPath(); c.arc(cx, cy, 36 * D, -PI / 2, -PI / 2 + PI * 2 * (1 - G.relT / G.relL)); c.stroke(); }
    // arrows to enemies out of view
    for (i = 0; i < G.foes.length; i++) { e = G.foes[i]; if (e.die) continue; proj(e); if (P.z > .3 && P.x > 0 && P.x < W && P.y > 0 && P.y < H) continue; arrow(e, H * .4, e.fire < .8 ? '#ff6a1f' : '#fff', 13); }
    for (i = 0; i < G.dirs.length; i++) { c.globalAlpha = Math.min(1, G.dirs[i].t); arrow(G.dirs[i], H * .27, '#ff6a1f', 20); c.globalAlpha = 1; }
    (G.spl || []).forEach(function (o) {         // hit: funny paint on the edge of the screen, no red and no flash
      var k = o.t / 1.5, z = o.s * H * ease(o.t / .12); c.globalAlpha = Math.max(0, .85 * (1 - k * k)); c.fillStyle = o.c; c.beginPath(); c.arc(o.x * W, o.y * H, z, 0, 7); c.fill(); for (i = 0; i < 7; i++) { var q = o.a + i * .9, u = z * (1.15 + (i * 7 % 5) * .12), v = z * (.2 + (i * 3 % 4) * .07); c.beginPath(); c.arc(o.x * W + Math.cos(q) * u, o.y * H + Math.sin(q) * u + (i % 3 ? 0 : k * H * .1), v, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(o.x * W - z * .35, o.y * H - z * .35, z * .16, 0, 7); c.fill();
    }); c.globalAlpha = 1;
    if (G.hp < 30 && !G.over && !G.dead) { c.strokeStyle = 'rgba(90,180,255,' + (.28 + .1 * Math.sin(G.t * 3)) + ')'; c.lineWidth = 16 * D; c.strokeRect(0, 0, W, H); text('Low energy! Hide for a moment', cx, H * .8, 17, '#9fd8ff', 'center'); }
    if (G.white > 0) for (i = 0; i < 26; i++) {  // bubbles float over the view instead of a bright flash
      e = (i * 37 % 100) / 100; var bx = ((i * 61 % 100) / 100 + Math.sin(G.t + i) * .02) * W, by = (1.15 - (e + G.t * .16) % 1.3) * H, br = (.07 + (i * 13 % 10) * .011) * H; c.globalAlpha = Math.min(1, G.white * 2) * .62; c.fillStyle = ['#bfe9ff', '#ffd3ea', '#fff3b8', '#c9f7d2'][i % 4]; c.beginPath(); c.arc(bx, by, br, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2 * D; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(bx - br * .35, by - br * .4, br * .16, 0, 7); c.fill();
    } c.globalAlpha = 1;
    if (G.turbo > 0) text('Turbo ' + Math.ceil(G.turbo), cx, cy + 86 * D, 17, '#5ab4ff', 'center');
    if (G.runT > 0) { c.fillStyle = 'rgba(11,18,54,.8)'; c.fillRect(0, cy - 40 * D, W, 80 * D); text('Slow down! Walk, never run', cx, cy, 30, '#ffcf1a', 'center'); text('Your blaster works again when you stand still', cx, cy + 26 * D, 17, '#fff', 'center'); }
    if (G.mode === 'duel' && G.go && G.t < G.goAt) text(Math.ceil(G.goAt - G.t), cx, cy + 30 * D, 90, '#ffcf1a', 'center');
    if (G.mode === 'duel' && G.mix && G.t - G.mix < 1.2) text('Two people look the same. Move apart!', cx, H * .72, 18, '#ffcf1a', 'center');
    if (held()) { c.fillStyle = 'rgba(11,18,54,.8)'; c.fillRect(0, cy - 34 * D, W, 68 * D); var gone0 = R && R.p.filter(function (p) { return p.away; })[0]; text(G.lost ? 'Connection lost. Joining again…' : (gone0 ? gone0.name : 'Your friend') + ' lost the connection', cx, cy, 26, '#fff', 'center'); text(G.lost ? 'Your place is kept for one minute' : G.mode === 'duel' ? 'The game is paused until they are back' : 'Their place is kept for one minute', cx, cy + 22 * D, 16, '#ffcf1a', 'center'); }
    if (G.co) mates();
    // health, score, ammo
    var x = 24 * D, y = H - 22 * D, bw = Math.min(200 * D, W * .2), n0 = 10, cw = bw / n0; G.gh = G.gh === undefined ? G.hp : G.gh > G.hp ? Math.max(G.hp, G.gh - G.max * .7 * (G.t - (G.ght || G.t))) : G.hp; G.ght = G.t; c.save(); c.transform(1, 0, -.35, 1, y * .35, 0);
    for (i = 0; i < n0; i++) { c.fillStyle = 'rgba(11,18,54,.65)'; c.fillRect(x + i * cw, y - 15 * D, cw - 2.5 * D, 16 * D); [[G.gh, '#fff'], [G.hp, G.hp < 30 ? '#ff6a1f' : '#ffcf1a']].forEach(function (v) { var p = clamp(v[0] / G.max * n0 - i, 0, 1); if (p > 0) { c.fillStyle = v[1]; c.fillRect(x + i * cw, y - 15 * D, (cw - 2.5 * D) * p, 16 * D); } }); } c.restore(); text(Math.ceil(G.hp), x + bw + 10 * D, y, 20);
    text(gun.ammo, cx - 8 * D, H - 22 * D, 40 + Math.max(0, G.muz) * 130, gun.ammo <= g.mag * .25 ? '#ff6a1f' : '#fff', 'right'); text(g.n, cx - 8 * D, H - 64 * D, 16, '#fff', 'right');
    if (A) arenaHud(); else if (G.mode === 'duel') { text('You ' + G.me + '  –  ' + G.foe + ' ' + foeName, cx, 34 * D, 26, '#fff', 'center'); c.fillStyle = 'rgba(11,18,54,.65)'; c.fillRect(cx - 80 * D, 44 * D, 160 * D, 8 * D); c.fillStyle = '#ff6a1f'; c.fillRect(cx - 80 * D, 44 * D, 160 * D * G.dhp / 100, 8 * D); }
    else {
      text(G.score, 24 * D, 42 * D, 32); if (G.big) bossBar(); else if (G.mode === 'ranked') { var s = Math.ceil(G.time); text(Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2), cx, 36 * D, 28, s < 20 ? '#ff6a1f' : '#fff', 'center'); }
      text(G.mode === 'practice' ? G.kills + ' bonked' : 'Wave ' + Math.max(1, G.wave) + (G.waves ? ' of ' + G.waves : '') + (G.inWave ? ', ' + (G.queue.length + G.foes.length) + ' left' : ''), 24 * D, 64 * D, 17);
    }
    if (G.dead && !G.over && !G.co) text('Back in ' + Math.ceil(G.dead), cx, cy + 40 * D, 30, '#fff', 'center');
    if (G.cam === 'denied' && (!A || S.view)) text('Allow the camera in Settings to see the real world', cx, 84 * D, 16, '#fff', 'center');
  }
  function banner() {
    if (!(G.msgT > 0)) return; var t = G.t - (G.msgS || 0), i1 = ease(t / .16), out = Math.min(1, G.msgT * 4), y = H * .25, z = 1 + (1 - i1) * 1.3, cx = W / 2, big = !!G.sub; c.font = '700 ' + Math.round(34 * D) + 'px LS,sans-serif'; var w = c.measureText(G.msg).width / 2 + 34 * D;
    if (big) w = Math.max(w, 170 * D);
    c.save(); c.globalAlpha = out; c.translate(cx + (1 - out) * W * .25, y); c.save(); c.transform(1, 0, -.35, 1, 0, 0); var k = ease(t / .22); c.fillStyle = G.over ? G.win ? '#ffcf1a' : '#ff6a1f' : 'rgba(12,14,16,.78)'; c.fillRect(-w * k, -34 * D, w * 2 * k, 46 * D); c.fillStyle = G.over ? '#fff' : '#ffcf1a'; c.fillRect(-w * k - 12 * D, -34 * D, 7 * D, 46 * D); c.fillRect(w * k + 5 * D, -34 * D, 7 * D, 46 * D);
    if (t < .5) { c.fillStyle = 'rgba(255,255,255,' + (.5 - t) + ')'; c.fillRect((-w + t * 4 * w) * 1, -34 * D, 30 * D, 46 * D); } c.restore(); c.scale(z, z); c.globalAlpha = out * i1; text(G.msg, 0, 0, 34, G.over && G.win ? '#0b1236' : '#fff', 'center'); c.restore(); if (big) { c.globalAlpha = out * ease((t - .15) / .2); text(G.sub, cx, y + 36 * D, 18, '#ffcf1a', 'center'); c.globalAlpha = 1; }
  }
  function arrow(e, r, col, s) {
    var x = e.x * B[0] + e.y * B[1] + e.z * B[2], y = -(e.x * B[3] + e.y * B[4] + e.z * B[5]), a = Math.atan2(y, x); s *= D;
    c.save(); c.translate(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); c.rotate(a); c.fillStyle = col; c.strokeStyle = 'rgba(11,18,54,.7)'; c.lineWidth = 3 * D; c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .5, s * .85); c.lineTo(-s * .5, -s * .85); c.closePath(); c.stroke(); c.fill(); c.restore();
  }

  // ---------- end of match ----------
  var last = 'ranked', coLast = false;
  var RAIN = ['#ff5a5a', '#ff9d3a', '#ffe14a', '#5fd26a', '#5ab4ff', '#ff7ab8', '#b77bff'];
  function confetti(e, n) { for (var i = 0; i < n; i++) burstFx(e, 1, RAIN[rnd() * 7 | 0], 3); }
  function floor1(p) {                         // a tumble for show: it never changes the score
    if (p.dead) return; p.dead = 99; p.hp = 0; p.fallT = 0; if (p === A.me) { G.dead = 99; oof(.95); return; } confetti({ x: p.x, y: p.y, z: 0 }, 22); oof(.8);
  }
  // Somebody won: the prank song starts, everyone who lost falls over one after the other, and the winners dance.
  function finish(win) {
    if (G.over) return; G.over = 2; G.win = win; trig = false; setAds(false); var vs = G.mode === 'duel' || G.mode === 'arena', who1 = '', i;
    coTell(); if (win !== null && (win || vs)) {
      party = 1; G.over = 5; play('horn', .5); tune();
      if (A && A.me) { var t = lead(), n = 0, best = A.team ? null : A.pl.filter(function (p) { return p.k === t.k; }), up = function (p) { return A.draw ? false : A.team ? p.team === t.team : best.indexOf(p) >= 0; }; if (win) up = function (p) { return p === A.me || A.team && p.team === A.me.team; }; A.pl.forEach(function (p) { if (!up(p)) p.doom = .5 + .35 * n++; else if (!who1) who1 = p.name; }); }
      else if (!vs) for (i = 0; i < 5; i++) { spawn('scout'); var e = G.foes[G.foes.length - 1]; e.a = e.ta = heading() + (i - 2) * .26; e.d = e.td = 5; e.h = e.th = .3 + (i % 2) * .7; e.wait = 9; e.vr = 0; e.doom = .7 + i * .4; place(e); }
      else confetti({ x: Math.sin(heading()) * 3, y: Math.cos(heading()) * 3, z: .5 }, 30);
    } else play(win === null ? 'lose' : 'womp', .6);
    say(win === null ? 'Connection lost' : win ? 'Victory' : G.mode === 'waves' ? 'So close!' : A && G.mode === 'arena' ? (A.team ? (A.draw ? 'Draw' : 'Good try') : placed(A.place)) : 'Good try', party ? 4.6 : 2.2, !party ? '' : win ? 'Everybody down! Dance time' : A && A.draw ? 'Everybody down!' : 'You just got prank-rolled' + (who1 && !A.team ? ' by ' + who1 : ''));
  }
  function placed(n) { return n + (['', 'st', 'nd', 'rd'][n] || 'th') + ' place'; }
  function results() {
    var acc = G.shots ? Math.round(G.hits / G.shots * 100) : 0, d = 0, xp = Math.round(G.score / 2) + (G.win ? 60 : 15), was = rankName(S.rp), wt = tier(S.rp), lv = level(), mode = G.mode, rec = 0, ar = mode === 'arena' ? A : null, still = 0;
    if (mode === 'ranked') d = G.win ? 25 + Math.round(acc / 10) + (G.time > 60 ? 5 : 0) : -Math.min(20, 6 + G.tier * 3) + Math.min(5, G.wave - 1); else still = 1;
    if (mode === 'ranked' && d > 0) d = Math.round(d * G.df.rp);
    if (mode === 'duel' && G.win !== null) { var ex = 1 / (1 + Math.pow(10, (foeRp - S.rp) / 600)); d = Math.round(50 * ((G.win ? 1 : 0) - ex)); still = 0; }
    if (ar && ar.humans > 1 && G.win !== null) { d = ar.team ? (G.win ? 25 : ar.draw ? 0 : -12) : [0, 30, 18, 6, -4, -10, -14][ar.place] || -14; still = 0; }
    if (mode === 'practice') xp = Math.round(G.score / 5); if (mode === 'waves' && !G.co && G.wave > S.wv[S.dif]) { S.wv[S.dif] = G.wave; S.wave = Math.max(S.wave, G.wave); rec = 1; }
    var coins = mode === 'practice' || G.win === null ? 0 : G.win ? (still ? 50 : 100) : rec ? 50 : 10;      // a win pays 50, a ranked win 100
    d = Math.max(-S.rp, d); S.rp += d; S.xp += xp; S.coins += coins; S.best = Math.max(S.best, G.score); save(); var up = level() - lv;
    $('et').textContent = mode === 'practice' ? 'Practice over' : G.co ? (G.win ? 'Team victory!' : 'Good try, team') : mode === 'waves' ? 'Reached wave ' + G.wave : G.win === null ? 'Connection lost' : ar ? (ar.team ? (G.win ? 'Victory' : ar.draw ? 'Draw' : 'Good try') : placed(ar.place)) : G.win ? 'Victory' : 'Good try';
    $('er').textContent = G.co ? 'Your team reached wave ' + G.wave + ' of ' + G.waves : mode === 'waves' ? (rec ? 'New personal record' : 'Your ' + G.df.n + ' record is wave ' + S.wv[S.dif]) : still ? (ar && ar.humans < 2 ? 'Bot matches pay 50 coins for a win' : 'Rank unchanged: ' + rankName(S.rp)) : (d >= 0 ? '+' : '−') + Math.abs(d) + ' rank points. ' + (tier(S.rp) > wt ? 'Promoted to ' : rankName(S.rp) !== was ? 'Now ' : '') + rankName(S.rp);
    $('lu').textContent = up ? 'Level up! Level ' + level() + ', ' + points() + ' skill point' + (points() === 1 ? '' : 's') + ' to spend' : ''; $('lu').style.display = $('spend').style.display = up ? '' : 'none';
    var tb = $('es'); tb.innerHTML = ''; var row = function (a, me, av) { var r = tb.insertRow(-1); if (me) r.className = 'me'; a.forEach(function (v) { r.insertCell(-1).textContent = v; }); if (av !== undefined) r.cells[0].insertBefore(face(av), r.cells[0].firstChild); };
    if (ar) { ar.pl.slice().sort(function (a, b) { return ar.team && a.team !== b.team ? (a.team === ar.me.team ? -1 : 1) : b.k - a.k || a.d - b.d; }).forEach(function (p) { row([p.name + (ar.team ? p.team === ar.me.team ? ' (your team)' : '' : ''), p.k + (p.k === 1 ? ' bonk' : ' bonks'), p.d + (p.d === 1 ? ' oof' : ' oofs')], p === ar.me, p.av); }); row(['Accuracy ' + acc + '%', '+' + xp + ' XP', '+' + coins + ' coins']); }
    else { if (G.co && R) R.p.forEach(function (p) { if (p.id !== R.id && G.co.m[p.id]) row([p.name, G.co.m[p.id].score], 0, p.av); }); row(['Score', G.score]); row(['Bonks', G.kills]); if (G.waves) row(['Waves', (G.win ? G.wave : Math.max(0, G.wave - 1)) + ' of ' + G.waves]); row(['Accuracy', acc + '%']); row(['Experience', '+' + xp]); row(['Coins', '+' + coins], 1); }
    $('end').className = 'page dim ' + (mode === 'practice' || G.win === null || ar && ar.draw ? 'even' : G.win || rec || ar && !ar.team && ar.place === 1 ? 'win' : 'lose'); $('big').setAttribute('data-n', 0); var bigN = G.score, tp = tier(S.rp) === TOP; $('ebar').style.width = '0'; $('ert').textContent = rankName(S.rp) + ', ' + NICK[tier(S.rp)].toLowerCase(); setTimeout(function () { count($('big'), bigN); $('ebar').style.width = (tp ? 100 : S.rp % 100) + '%'; }, 350);
    last = mode; coLast = !!G.co; stopPlay(); if (!party || up) play(up ? 'level' : 'coin', .7); $('again').textContent = R ? 'Back to room' : 'Play again'; $('again').style.display = (last === 'duel' || last === 'arena' || coLast) && !R ? 'none' : ''; show('end');
  }
  function stopPlay() { if (humN) humN.g.gain.setTargetAtTime(0, ac.currentTime, .05); if (N) N.play(false, false); if (R && mine()) T.send('L|0'); G = null; A = null; jx = jy = 0; tune(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); zoomSent = 1; }

  // ---------- menus ----------
  var PAGES = ['menu', 'armory', 'mp', 'lobby', 'end', 'profile', 'note', 'setup', 'players'], pick = 0;
  function wipe(kind) { var w = $('wipe'); w.className = ''; void w.offsetWidth; w.className = kind ? 'go two' : 'go'; clearTimeout(wipe.t); wipe.t = setTimeout(function () { w.className = ''; }, 700); }
  function count(el, to) {                     // numbers roll up to their value
    var from = +el.getAttribute('data-n') || 0, t0 = Date.now(); el.setAttribute('data-n', to); if (from === to || page === undefined) { el.textContent = to; return; } el.textContent = to; if (document.hidden) return;
    (function go() { var k = ease((Date.now() - t0) / 700); if (+el.getAttribute('data-n') !== to) return; el.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(go); else el.textContent = to; })();
  }
  // The stage behind every menu: hall, sparks, light beams and a drone on patrol. It leans with the phone.
  var amb = $('amb'), ax = amb.getContext('2d'), dots = [], lean = [0, 0], base = null, ambT = 0, fly = { x: -.3, y: .3, v: .13, k: 'scout', n: 0 }, spr = {};
  function sprite(n) { if (!spr[n]) { spr[n] = new Image(); spr[n].src = 'art/' + n + '.webp'; } return spr[n].width ? spr[n] : null; }
  function stage(ms) {
    ambT += ms; if (weak && (stage.n = (stage.n || 0) + 1) % 2) return; var dt = Math.min(.05, ms / 1000) * (weak ? 2 : 1), w = amb.width, h = amb.height, i, d, p = N ? N.pose() : '', t = ambT / 1000, tx = Math.sin(t * .35) * .3, ty = Math.cos(t * .27) * .2, w1 = Math.round(window.innerWidth * .6), h1 = Math.round(window.innerHeight * .6);
    if (w !== w1 || h !== h1) { amb.width = w = w1; amb.height = h = h1; } if (p) { var m = p.split(','), q = [Math.atan2(-m[6], -m[7]), Math.asin(clamp(-m[8], -1, 1))]; if (!base) base = q; base[0] += Math.atan2(Math.sin(q[0] - base[0]), Math.cos(q[0] - base[0])) * .02; base[1] += (q[1] - base[1]) * .02; tx = clamp(Math.sin(q[0] - base[0]) * 3, -1, 1); ty = clamp((q[1] - base[1]) * 3, -1, 1); }
    lean[0] += (tx - lean[0]) * .12; lean[1] += (ty - lean[1]) * .12; var tr = function (e, k) { e.style.webkitTransform = e.style.transform = 'translate3d(' + (lean[0] * k).toFixed(1) + 'px,' + (lean[1] * k * .6).toFixed(1) + 'px,0)'; }; tr($('hall'), 22); if (page === 'menu') tr($('hw'), -13);
    ax.clearRect(0, 0, w, h); if (!weak) { ax.save(); ax.transform(1, 0, -.6, 1, 0, 0); for (i = 0; i < 3; i++) { var bx = ((t * (.05 + i * .02) + i * .37) % 1.6) * w * 1.3; ax.fillStyle = i === 1 ? 'rgba(255,207,26,.05)' : 'rgba(120,220,255,.05)'; ax.fillRect(bx, 0, w * (.05 + i * .03), h); } ax.restore(); }
    fly.x += fly.v * dt; if (fly.x > 1.3 || fly.x < -.4) { fly.v = -fly.v; fly.y = .15 + rnd() * .35; fly.k = ['scout', 'striker', 'marks'][++fly.n % 3]; } var im = sprite(fly.k + '_' + (fly.v > 0 ? 9 : 3)); if (im) { var z = h * .34, fy = (fly.y + Math.sin(t * 1.7) * .03) * h; ax.globalAlpha = .9; ax.drawImage(im, fly.x * w - z / 2 + lean[0] * -6, fy - z / 2, z, z * im.height / im.width); ax.globalAlpha = 1; }
    while (dots.length < (weak ? 14 : 34)) dots.push({ x: rnd(), y: rnd(), s: .3 + rnd(), c: rnd() < .3 ? '#ff5a3c' : '#ffcf1a' }); for (i = 0; i < dots.length; i++) { d = dots[i]; if (party && page === 'end') { d.y += dt * (.25 + d.s * .2); if (d.y > 1.05) { d.y = -.05; d.x = rnd(); } ax.globalAlpha = 1; ax.fillStyle = RAIN[i % 7]; ax.fillRect((d.x + Math.sin(t * 3 + i) * .01) * w, d.y * h, h * .022, h * .012 + h * .02 * Math.abs(Math.sin(t * 6 + i))); continue; } d.y -= dt * .09 * d.s; d.x += dt * .05 * d.s; if (d.y < -.05) { d.y = 1.05; d.x = rnd() * 1.1 - .1; } ax.globalAlpha = .75 * Math.min(1, d.y * 3) * (.6 + .4 * Math.sin(t * 5 * d.s + i)); ax.fillStyle = d.c; var z2 = d.s * h * .008 + 1; ax.fillRect((d.x * w + lean[0] * -16 * d.s), d.y * h, z2, z2 * 2.4); } ax.globalAlpha = 1;
  }
  function show(p) {
    if (page !== p) wipe(p === 'hud' || page === 'hud' ? 1 : 0); $('stage').style.display = p === 'hud' ? 'none' : 'block';
    PAGES.forEach(function (i) { $(i).className = $(i).className.replace(' on', '') + (i === p ? ' on' : ''); }); $('hud').style.display = p === 'hud' ? 'block' : 'none'; page = p; if (p !== 'end' && p !== 'hud') party = 0;
    if (p === 'menu') home(); if (p === 'armory') { pick = S.a; armory(); } if (p === 'profile') profile(); if (p === 'mp') multi(); if (p === 'players') players(); if (p === 'lobby') lobby();
  }
  function home() {
    var top = tier(S.rp) === TOP, n = points(); $('who').textContent = nm(); var fs1 = 'art/av' + S.av + '.webp'; if ($('face').getAttribute('src') !== fs1) $('face').src = fs1; $('rank').textContent = rankName(S.rp) + ', level ' + level(); $('rbar').style.width = (top ? 100 : S.rp % 100) + '%'; $('rtxt').textContent = NICK[tier(S.rp)] + (top ? '. ' + S.rp + ' rank points' : ', ' + (100 - S.rp % 100) + ' to next rank');
    count($('coins'), S.coins); $('prof').textContent = n > 0 ? 'Profile (' + n + ')' : 'Profile'; $('svt').textContent = S.wave ? 'Best: wave ' + S.wave : 'Endless waves, how far can you go?'; var hs = 'art/hero_' + GUNS[S.a].id + '.webp'; if ($('hero').getAttribute('src') !== hs) $('hero').src = hs;
  }
  function face(i) { var e = document.createElement('img'); e.alt = ''; e.className = 'av'; e.src = 'art/av' + clamp(i | 0, 0, FACES.length - 1) + '.webp'; return e; }
  var eyeing = -1;
  function faces() {                           // tap a picture to wear it; one that costs coins asks first
    var L = $('avs'); L.innerHTML = ''; FACES.forEach(function (f, i) {
      var b = document.createElement('button'), own = S.avo >> i & 1; b.className = (i === S.av ? 'sel ' : '') + (i === eyeing ? 'eye ' : '') + (own ? '' : 'lock'); b.setAttribute('aria-label', f[0]); b.appendChild(face(i)); if (!own) { var s = document.createElement('small'); s.innerHTML = '<i class="coin"></i>' + f[1]; b.appendChild(s); }
      b.onclick = function () { audio(); if (own) { S.av = i; eyeing = -1; save(); play('squeak', .4); tellFace(); } else { eyeing = i; play('tap', .3); } faces(); }; L.appendChild(b);
    });
    var f = FACES[eyeing], B = $('avB'); $('avT').textContent = f ? f[0] + ' costs ' + f[1] + ' coins. You have ' + S.coins + '.' : 'Playing as ' + FACES[S.av][0] + '. You have ' + S.coins + ' coins.'; B.style.display = f ? '' : 'none'; if (f) { B.textContent = S.coins >= f[1] ? 'Buy this picture for ' + f[1] + ' coins' : 'Need ' + (f[1] - S.coins) + ' more coins'; B.disabled = S.coins < f[1]; }
  }
  function price(i, k) { return Math.round(120 * (S.up[i][k] + 1) * (1 + GUNS[i].cost / 1500) / 10) * 10; }
  function armory() {
    var L = $('list'), g = GUNS[pick], own = owned(pick), st = tuned(pick), y = L.scrollTop; $('coins2').textContent = S.coins; L.innerHTML = '';
    GUNS.forEach(function (g, i) { var d = document.createElement('div'); d.className = 'gun'; d.innerHTML = '<button' + (i === pick ? ' class="sel"' : '') + '><img alt="" src="art/' + g.id + '_v.webp"' + (owned(i) ? '' : ' style="opacity:.45"') + '><em>' + (i === S.a ? '1st' : i === S.b ? '2nd' : owned(i) ? '' : g.cost) + '</em>' + g.n + '</button>'; d.firstChild.onclick = function () { pick = i; armory(); }; L.appendChild(d); }); L.scrollTop = y;
    var h = '<img alt="" src="art/' + g.id + '_v.webp"><h2>' + g.n + '</h2><p>' + g.txt + (g.z > 2 ? ' ' + g.z + '× scope.' : '') + '</p>'; if (own) h += '<div class="row"><button id="e1"' + (pick === S.a ? ' class="sel"' : '') + '>Primary</button><button id="e2"' + (pick === S.b ? ' class="sel"' : '') + '>Secondary</button></div>';
    [['Power', st.dmg.toFixed(0) + (g.pel ? ' × ' + g.pel : '')], ['Battery', st.mag], ['Recharge', st.rel.toFixed(1) + ' s'], ['Accuracy', Math.round(100 - st.spr * 900) + '%']].forEach(function (r, k) { var n = S.up[pick][k]; h += (k % 2 ? '' : '<div class="two">') + '<div class="up"><div>' + r[0] + ' ' + r[1] + '<div class="bar"><i style="width:' + n * 20 + '%"></i></div></div>' + (own ? n < 5 ? '<button id="u' + k + '"' + (S.coins < price(pick, k) ? ' disabled' : '') + '><i class="coin"></i>' + price(pick, k) + '</button>' : '<button disabled>Max</button>' : '') + '</div>' + (k % 2 ? '</div>' : ''); });
    if (!own) h += '<div class="row"><button id="buy" class="r"' + (S.coins < g.cost ? ' disabled' : '') + '>' + (S.coins < g.cost ? 'Need ' + (g.cost - S.coins) + ' more coins' : 'Buy for ' + g.cost + ' coins') + '</button></div>'; $('det').innerHTML = h;
    var on = function (id, f) { if ($(id)) $(id).onclick = function () { audio(); f(); save(); armory(); }; };
    on('e1', function () { if (pick === S.b) S.b = S.a; S.a = pick; play('swap', .5); }); on('e2', function () { if (pick === S.a) S.a = S.b; S.b = pick; play('swap', .5); }); on('buy', function () { if (S.coins >= g.cost && !own) { S.coins -= g.cost; S.own |= 1 << pick; S.b = S.a; S.a = pick; play('level', .6); } });
    [0, 1, 2, 3].forEach(function (k) { on('u' + k, function () { var p = price(pick, k); if (S.coins >= p && S.up[pick][k] < 5) { S.coins -= p; S.up[pick][k]++; play('coin', .6); } }); });
  }
  function multi() {
    var L = $('mds'), k; L.innerHTML = ''; for (k in MODES) (function (k) { var b = document.createElement('button'); b.textContent = MODES[k][0]; b.className = k === mpMode ? 'sel' : ''; b.onclick = function () { mpMode = k; if ((k === 'duel' || k === 'coop') && way === 'wBot') way = k === 'duel' && N && N.host ? 'wLan' : 'wOn'; multi(); }; L.appendChild(b); })(k); $('mdt').textContent = MODES[mpMode][1];
    [['wOn', 'pOn'], ['wLan', 'pLan'], ['wBot', 'pBot']].forEach(function (w) { $(w[0]).className = way === w[0] ? 'sel' : ''; $(w[1]).style.display = way === w[0] ? '' : 'none'; }); $('wBot').disabled = mpMode === 'duel' || mpMode === 'coop'; if (!$('srv').value) $('srv').value = S.srv; $('srvB').style.display = S.adv || S.srv ? '' : 'none'; $('own').textContent = S.adv || S.srv ? 'Use the free relay instead' : 'I have my own game server';
  }
  function profile() {
    faces(); var l = level(), n = points(); $('pname').value = S.name; $('plv').textContent = 'Level ' + l; $('pbar').style.width = (S.xp - xpFor(l)) / (150 * l) * 100 + '%'; $('pxp').textContent = S.xp - xpFor(l) + ' of ' + 150 * l + ' XP. ' + (n > 0 ? n + ' skill point' + (n === 1 ? '' : 's') + ' to spend.' : 'Each level gives one skill point.');
    $('gacc').textContent = acct ? 'Switch Google account' : 'Use a Google account'; $('gtxt').textContent = acct ? 'Playing as ' + acct : 'Keeps separate progress for each account on this phone.'; $('mus').textContent = 'Music: ' + ['off', 'normal', 'loud'][S.mus]; $('aiB').textContent = 'Room AI: ' + (S.ai ? 'on' : 'off'); $('snd').textContent = 'Sound: ' + (S.snd ? 'on' : 'off');
    $('pidP').textContent = 'Player ID ' + showId(S.id); $('cT').textContent = cloudS || (cloudOn() ? 'Your Drive save file updates after every match.' : 'Keep a save file in your Google Drive, so a new phone or a reinstall never loses your progress.'); $('bk').style.display = back1 ? '' : 'none'; if (back1) $('bkT').textContent = 'Replace this progress with ' + (back1.name || 'Player') + ', level ' + level(back1.xp) + ', ' + rankName(back1.rp) + ', ' + back1.coins + ' coins?';
    var L = $('sks'); L.innerHTML = ''; SKILLS.forEach(function (k, i) {
      var r = document.createElement('div'); r.className = 'sk'; r.innerHTML = '<div><b>' + k[0] + ' ' + S.sk[i] + '</b><div class="bar"><i style="width:' + S.sk[i] / MAXSK * 100 + '%"></i></div><small>' + k[1] + '</small></div>';
      var b = document.createElement('button'); b.textContent = '+'; b.setAttribute('aria-label', 'Raise ' + k[0]); b.disabled = n < 1 || S.sk[i] >= MAXSK; b.onclick = function () { if (points() < 1 || S.sk[i] >= MAXSK) return; S.sk[i]++; audio(); play('level', .4, 1.3); save(); profile(); }; r.appendChild(b); L.appendChild(r);
    });
  }
  function buyFace() { var f = FACES[eyeing]; if (!f || S.avo >> eyeing & 1 || S.coins < f[1]) return; S.coins -= f[1]; S.avo |= 1 << eyeing; S.av = eyeing; eyeing = -1; save(); play('tada', .7); tellFace(); faces(); }
  function rename(v) { var o = slug(nm()); S.name = clean(v); $('pname').placeholder = v && !S.name ? 'Pick a nicer name' : 'Choose a name'; if (S.pub && o !== slug(nm())) { S.card = o; each(cards); S.card = slug(nm()); } save(); }
  function goHome() { if (page === 'profile') rename($('pname').value); if (loading) return; if (page === 'players' && R) { show('lobby'); return; } var room = page === 'lobby'; drop(); $('rooms').innerHTML = ''; stat(''); show(room ? 'mp' : 'menu'); }
  // Things that reach strangers, the internet or an account need a grown-up. A times-table question a young child cannot guess quickly.
  var grown = 0, after = null, sum9 = 0; function adult(f) { if (grown) { f(); return; } var a = 12 + (rnd() * 7 | 0), b = 6 + (rnd() * 4 | 0); sum9 = a * b; after = f; $('guQ').textContent = 'What is ' + a + ' × ' + b + '?'; $('guA').value = ''; $('guE').textContent = ''; $('gu').style.display = 'block'; }
  function tapA(id, f) { tap(id, function () { var me = this; adult(function () { f.call(me); }); }); }
  function tap(id, f) { $(id).onclick = function () { audio(); play('tap', .3); f.call(this); }; }
  tap('prac', function () { start('practice'); }); tap('arm', function () { show('armory'); }); tap('shopB', function () { drop(); show('armory'); }); tap('mpB', function () { show('mp'); });
  tap('prof', function () { show('profile'); }); tap('chip', function () { show('profile'); }); tap('spend', function () { drop(); show('profile'); }); $('pname').onchange = function () { rename(this.value); };
  tap('guN', function () { $('gu').style.display = 'none'; after = null; }); tap('guY', function () { if (parseInt($('guA').value, 10) !== sum9) { $('guE').textContent = 'Not right. Please ask a grown-up.'; var f0 = after; adult(f0); $('guE').textContent = 'Not right. Please ask a grown-up.'; return; } grown = 1; $('gu').style.display = 'none'; $('guA').blur(); var f = after; after = null; if (f) f(); });
  tapA('gacc', function () { rename($('pname').value); if (N && N.account) N.account(); else $('gtxt').textContent = 'Google accounts need the Android app.'; });
  tap('mus', function () { S.mus = (S.mus + 1) % 3; save(); tune(); profile(); }); tap('skip', function () { if (OB) OB.skip = 1; }); tap('aiB', function () { S.ai = S.ai ? 0 : 1; save(); profile(); }); tap('snd', function () { S.snd = S.snd ? 0 : 1; save(); tune(); profile(); }); tap('dev', function () { show('note'); }); tap('avB', buyFace); tapA('insta', function () { if (N && N.insta) N.insta(); else window.open('https://www.instagram.com/abusufiyan792009', '_blank', 'noopener'); }); tap('again', function () { if (R) show('lobby'); else start(last); });
  ['wOn', 'wLan', 'wBot'].forEach(function (w) { tap(w, function () { way = w; stat(''); multi(); }); });
  tapA('quick', function () { online('*'); }); tap('mk', function () { online('+'); }); tap('jn', function () { var v = $('code').value.trim().toUpperCase(); if (/^[A-Z]{6}$/.test(v)) { $('code').blur(); online(v); } else stat('Type the 6 letter code your friend sees'); });
  tapA('own', function () { S.adv = S.adv ? 0 : 1; if (!S.adv) { $('srv').value = S.srv = ''; } save(); multi(); }); tap('invite', function () { if (R && N && N.share) N.share('Join my Lightstrike AR room. Open Multiplayer, Online, and type the code ' + R.code); });
  tap('bots', viaBots);
  function lanOk() { if (!N || !N.host) stat('Wi-Fi rooms need the Android app'); $('rooms').innerHTML = ''; return !!(N && N.host); }
  tap('host', function () { if (lanOk()) { viaLan(); N.host(nm(), mpMode, '' + S.rp); } }); tap('find', function () { if (lanOk()) { viaLan(); stat('Looking for rooms…'); N.find(); } });
  tap('join', function () { var ip = $('ip').value.trim(); if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) stat('Type an address like 192.168.43.1'); else if (lanOk()) joinIp(ip); });
  tap('fill', function () { S.fill = S.fill ? 0 : 1; save(); lobby(); }); tap('view', function () { S.view = S.view ? 0 : 1; save(); lobby(); }); tap('lgo', startRoom);
  tap('mapB', function () { R.map = S.map = R.map >= MAPS.length - 1 ? -1 : R.map + 1; save(); settings(); lobby(); }); tap('difB', function () { R.dif = S.dif = (R.dif + 1) % 4; save(); settings(); lobby(); });
  // difficulty page
  var going = 'ranked'; function setup(m) { if (m) going = m; show('setup'); var L = $('difs'); L.innerHTML = ''; $('suT').textContent = going === 'ranked' ? 'Ranked drones' : 'Survival'; DIF.forEach(function (d, i) { var b = document.createElement('button'), r = going === 'ranked' ? '×' + d.rp + ' rank points for a win' : S.wv[i] ? 'Record: wave ' + S.wv[i] : 'No record yet'; b.className = i === S.dif ? 'sel' : ''; b.innerHTML = '<span>' + d.n + '</span><small>' + d.t + '</small><small>' + r + '</small>'; b.onclick = function () { audio(); play('tap', .3); S.dif = i; save(); setup(); }; L.appendChild(b); }); }
  tap('go', function () { setup('ranked'); }); tap('surv', function () { setup('waves'); }); tap('suGo', function () { start(going); });
  tapA('plB', openPlayers); tapA('findP', openPlayers); tap('pubB', function () { setPub(S.pub ? 0 : 1); }); tap('qB', search); tap('pidS', function () { N.share('Add me in Lightstrike AR. My player ID is ' + showId(S.id)); });
  tap('invY', function () { noInv(); if (G || loading) return; drop(); show('mp'); viaRelay(invCode); }); tap('invN', noInv);
  tapA('cSave', function () { if (N && N.cloudNew) N.cloudNew(acct, 'Lightstrike-' + slug(nm()) + '.json', cloudJson()); else { cloudS = 'Saving to Google Drive needs the Android app.'; profile(); } }); tapA('cOpen', function () { if (N && N.cloudOpen) N.cloudOpen(); else { cloudS = 'Restoring needs the Android app.'; profile(); } });
  tap('bkY', function () { if (!back1) return; var id = S.id; socStop(); S = back1; back1 = null; if (acct || !S.id) S.id = id; tidy(); save(); cloudS = 'Progress restored.'; show('profile'); }); tap('bkN', function () { back1 = null; profile(); });
  Array.prototype.forEach.call(document.querySelectorAll('.home'), function (b) { b.onclick = function () { audio(); play('tap', .3); goHome(); }; });

  // ---------- touch ----------
  function hold(id, dn, up) {
    var b = $(id), touched = 0;
    b.addEventListener('touchstart', function (e) { e.preventDefault(); if (id !== 'fire' && id !== 'fire2') e.stopPropagation(); touched = 1; b.className = 'dn'; dn(); }, false);
    var end = function (e) { e.preventDefault(); b.className = b.keep ? 'dn' : ''; if (up) up(); };
    b.addEventListener('touchend', end, false); b.addEventListener('touchcancel', end, false);
    b.addEventListener('mousedown', function (e) { e.stopPropagation(); if (touched) return; b.className = 'dn'; dn(); window.addEventListener('mouseup', function f() { window.removeEventListener('mouseup', f); b.className = b.keep ? 'dn' : ''; if (up) up(); }); });
  }
  var fires = 0; function fd() { fires++; pull(true); } function fu() { fires = Math.max(0, fires - 1); if (!fires) pull(false); }
  hold('fire', fd, fu); hold('fire2', fd, fu); hold('ads', function () { if (G && !G.over) setAds(!ads); }); hold('rel', reload); hold('swap', swap); hold('meme', board1); hold('nade', function () { throwIt('nades'); }); hold('flash', function () { throwIt('flashes'); });
  // Torch for dark rooms: shown only while the camera is running on a phone with a lamp. Stays on for the next match.
  var lit = false; function lamp() { var h = !!(G && N && N.hasLight && G.cam === 'on' && N.hasLight()), e = $('torch'); e.style.display = h ? '' : 'none'; e.className = lit ? 'lit' : ''; }
  hold('torch', function () { lit = !lit; if (N && N.light) N.light(lit); play('tap', .4); }, lamp);
  hold('stop', function () { }, function () { back(); });
  // movement stick, plus WASD where there is a keyboard
  var sid = null; function stick(x, y) { var r = $('stick').getBoundingClientRect(), a = (x - r.left) / r.width * 2 - 1, b = (y - r.top) / r.height * 2 - 1, l = Math.sqrt(a * a + b * b); if (l > 1) { a /= l; b /= l; } jx = a; jy = -b; $('knob').style.left = 39 + a * 40 + 'px'; $('knob').style.top = 39 + b * 40 + 'px'; }
  function unstick() { sid = null; jx = jy = 0; $('knob').style.left = $('knob').style.top = '39px'; }
  $('stick').addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; sid = t.identifier; stick(t.clientX, t.clientY); e.preventDefault(); e.stopPropagation(); }, false);
  $('stick').addEventListener('touchmove', function (e) { for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === sid) stick(e.changedTouches[i].clientX, e.changedTouches[i].clientY); e.preventDefault(); e.stopPropagation(); }, false);
  ['touchend', 'touchcancel'].forEach(function (n) { $('stick').addEventListener(n, function (e) { for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === sid) unstick(); e.stopPropagation(); }, false); });
  var keys = {}; function key(e) { if (!A) return; keys[e.keyCode] = e.type === 'keydown'; jx = (keys[68] ? 1 : 0) - (keys[65] ? 1 : 0); jy = (keys[87] ? 1 : 0) - (keys[83] ? 1 : 0); } window.addEventListener('keydown', key); window.addEventListener('keyup', key);
  var tid = null, lx, ly;
  function drag(x, y) { var k = 1.2 * baseFov * PI / 180 / window.innerWidth / zoom, dx = (x - lx) * k, dy = (y - ly) * k; lx = x; ly = y; if (hasPose) offYaw -= dx; else { yaw += dx; pit = Math.max(-1.3, Math.min(1.3, pit - dy)); } }
  $('hud').addEventListener('touchstart', function (e) { if (tid === null) { var t = e.changedTouches[0]; tid = t.identifier; lx = t.clientX; ly = t.clientY; } e.preventDefault(); }, false);
  $('hud').addEventListener('touchmove', function (e) { for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; if (t.identifier === tid) drag(t.clientX, t.clientY); } e.preventDefault(); }, false);
  function turn(dx, dy) { lx = ly = 0; drag(dx, dy); }
  function rel(e) { for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === tid) tid = null; } $('hud').addEventListener('touchend', rel, false); $('hud').addEventListener('touchcancel', rel, false);
  var md = false; $('hud').addEventListener('mousedown', function (e) { md = true; lx = e.clientX; ly = e.clientY; }); window.addEventListener('mouseup', function () { md = false; }); window.addEventListener('mousemove', function (e) { if (md && G && !document.pointerLockElement) drag(e.clientX, e.clientY); });

  function back() {
    if (loading) return;
    if ($('gu').style.display === 'block') { $('gu').style.display = 'none'; after = null; } else if (page === 'menu') { if (N) N.quit(); }
    else if (page === 'hud') { if (G && !G.over && OB && OB.scan > 0) { stopPlay(); goHome(); } else if (G && !G.over) { if (G.co) { drop(); stopPlay(); show('mp'); } else if (G.mode === 'practice' || G.mode === 'waves') results(); else if (G.mode === 'ranked') { G.win = false; results(); } else { drop(); stopPlay(); show('mp'); } } }
    else goHome();
  }
  document.addEventListener('scroll', function (e) { var t = e.target; if (t && / ?page/.test(t.className || '') && t.scrollTop) t.scrollTop = 0; }, true);      // pages stay put; only their columns scroll
  function pause() { if (cloudT) { clearTimeout(cloudT); cloudT = 0; if (cloudOn()) N.cloudSave(acct, cloudJson()); } fires = 0; unstick(); pull(false); lastT = 0; if (ac && ac.suspend) ac.suspend(); }
  function resume() { lastT = 0; if (ac && ac.resume) ac.resume(); }

  // ---------- main loop ----------
  var lastT = 0, acc0 = 0;
  function frame(t) {
    requestAnimationFrame(frame); var ms = lastT ? t - lastT : 16; lastT = t; if (T) net(); if (!G && page !== 'hud' && !document.hidden) stage(Math.min(ms, 100)); if (ac && track !== '?' && wanted() !== track) tune(); if (!G) return;
    step(Math.min(.05, ms / 1000)); if (!G) return;
    // drop the drawing resolution if the phone cannot keep up; never bounce back mid-match
    if (ms < 200) frameAvg += (ms - frameAvg) * .05; slowT = frameAvg > 24 ? slowT + ms : 0; if (slowT > 1500 && q > .45) { q *= .8; slowT = 0; frameAvg = 16; size(); }      // resizing wipes the canvas, so it must happen before drawing
    render();
  }
  (function () { var on = 1; try { on = sessionStorage.getItem('safe') !== '1'; } catch (e) { } $('safe').style.display = on ? 'block' : 'none'; tap('safeB', function () { try { sessionStorage.setItem('safe', '1'); } catch (e) { } $('safe').style.display = 'none'; }); })();
  document.body.className = weak ? 'weak' : ''; (function (b) { function off() { b.style.display = 'none'; } b.addEventListener('touchstart', off); b.addEventListener('mousedown', off); setTimeout(off, 2400); })($('boot'));
  size(); show(S.name ? 'menu' : 'profile'); requestAnimationFrame(frame); if (N) setTimeout(audio, 600);      // the app may start music before the first touch
  return { back: back, pause: pause, resume: resume, account: account, cloud: cloud, restored: restored, MAPS: MAPS, setMap: setMap, solid: solid, start: start, dbg: function () { return { track: bed && bed.n, vol: bed && bed.g.gain.value, ac: ac, G: G, B: B, S: S, q: q, F: F, W: W, H: H, D: D, page: page, A: A, R: R, T: T, fps: 1000 / frameAvg }; }, ob: function () { return OB; }, sealer: sealer, alike: alike, wallAt: wallAt, solids: solids, aim: function (y, p) { yaw = y; pit = p; }, GUNS: GUNS, clean: clean, party: function () { return party; }, finish: finish, meme: board1, turn: turn, RELAYS: RELAYS, walk: function (x, y) { jx = x; jy = y; }, heading: heading, fire: pull, throwIt: throwIt, step: step, render: render, give: function (i, f) { want(gunList(GUNS[i].id), function () { gun = G.slots[G.cur] = slot(i); if (f) f(); }); }, spawn: spawn, tell: tell, hurt: damage, scope: setAds, reload: reload, swap: swap, tune: tune };
})();
