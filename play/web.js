// Lightstrike AR in the browser. This file stands in for the Android app: it gives the game the camera, the motion sensors,
// the torch, vibration, the room AI and installation, using what the browser offers. Loaded before game.js.
(function () {
  var $ = function (i) { return document.getElementById(i); }, touch = 'ontouchstart' in window && Math.min(screen.width, screen.height) < 1100, nav = navigator, noop = function () { };
  var ios = /iPad|iPhone|iPod/.test(nav.userAgent) || /Mac/.test(nav.platform || '') && nav.maxTouchPoints > 1, app = window.matchMedia && matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches && !document.fullscreenElement || nav.standalone;
  var video = $('eye'), cam = 'off', stream = null, want = false, detect = false, room = 0, zoom = 1, lit = false, begun = false, M = null;
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // ---------- motion: the phone's angles become the same 3 x 3 matrix the Android app sends ----------
  function turned(e) {
    if (e.alpha === null || e.beta === null || e.gamma === null) return;
    var r = Math.PI / 180, a = e.alpha * r, b = e.beta * r, g = e.gamma * r, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
    var R = [ca * cg - sa * sb * sg, -cb * sa, ca * sg + cg * sa * sb, cg * sa + ca * sb * sg, ca * cb, sa * sg - ca * cg * sb, -cb * sg, sb, cb * cg];
    var o = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : window.orientation || 0; o = (Math.round(o / 90) * 90 + 360) % 360; var m = [], i;
    for (i = 0; i < 9; i += 3) { var x = R[i], y = R[i + 1]; if (o === 90) m.push(y, -x, R[i + 2]); else if (o === 270) m.push(-y, x, R[i + 2]); else if (o === 180) m.push(-x, -y, R[i + 2]); else m.push(x, y, R[i + 2]); }
    M = m.join(',');      // browsers go quiet while the phone is held still, so the last value stays valid
  }

  // How hard the phone is being shaken, averaged over about a second: running reads far higher than walking.
  var moved = 0, moveAt = 0; function shaken(e) { var a = e.acceleration; if (!a || a.x === null) return; var n = Date.now(), k = Math.min(1, (n - moveAt) / 800); moveAt = n; moved += (Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) - moved) * k; }

  // ---------- camera ----------
  function start() {
    if (stream || cam === 'wait' || cam === 'denied') return; var md = nav.mediaDevices; if (!touch || !md || !md.getUserMedia) { cam = 'denied'; return; } cam = 'wait';
    md.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }).then(function (s) { stream = s; if (!want) { stop(); return; } video.srcObject = s; var p = video.play(); if (p && p.catch) p.catch(noop); cam = 'on'; if (lit) lamp(true); }, function () { cam = 'denied'; });
  }
  function stop() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; video.srcObject = null; cam = cam === 'denied' ? cam : 'off'; }
  function track() { return stream && stream.getVideoTracks()[0]; }
  function hasLamp() { var t = track(); try { return !!(t && t.getCapabilities && t.getCapabilities().torch); } catch (e) { return false; } }
  function lamp(on) { lit = on; var t = track(); if (t && hasLamp()) t.applyConstraints({ advanced: [{ torch: on }] }).catch(noop); }
  // How the picture covers the screen. Browsers do not tell the lens angle; about 65 degrees across the long side is usual.
  function lens() { var vw = video.videoWidth || 1280, vh = video.videoHeight || 720, w = window.innerWidth, h = window.innerHeight, k = Math.max(w / vw, h / vh), half = Math.tan(65 * Math.PI / 360) * w / (Math.max(vw, vh) * k); return { fov: 360 / Math.PI * Math.atan(half), wide: Math.min(vw, vh) * k / w }; }

  // ---------- room AI: the same two networks as the app, run by Google's LiteRT in a background worker ----------
  var AI = { on: get('webai') !== '0', state: '', pc: 0 }, FILES = [['ai/litert_wasm_compat_internal.wasm', 10.9], ['depth.tflite', 17.3], ['room.tflite', 7.5]], worker = null, busy = false, nextAt = 0, deepAt = 0, things = '', depth = '', seen = '', flat = false, box = document.createElement('canvas'), bx = null;
  function bring(i, got, data) {                // one file after the other, with real progress; kept for the next visit
    if (i === FILES.length) { wake(data); return; } var f = FILES[i];
    fetch(f[0]).then(function (r) {
      if (!r.ok) throw 0; if (!r.body || !r.body.getReader) return r.arrayBuffer(); var rd = r.body.getReader(), L = [], n = 0;
      return (function more() { return rd.read().then(function (x) { if (x.done) { var a = new Uint8Array(n), o = 0; L.forEach(function (p) { a.set(p, o); o += p.length; }); return a.buffer; } L.push(x.value); n += x.value.length; AI.pc = Math.min(99, Math.round((got + n / 1e6) / 35.7 * 100)); badge(); return more(); }); })();
    }).then(function (b) { data.push(b); bring(i + 1, got + f[1], data); }).catch(function () { AI.state = 'fail'; badge(); });
  }
  function wake(d) {
    try { worker = new Worker('ai/ai.js'); } catch (e) { AI.state = 'fail'; badge(); return; }
    worker.onerror = function () { AI.state = 'fail'; worker = null; things = depth = seen = 'fail'; badge(); };
    worker.onmessage = function (e) {
      var m = e.data; if (m.ready) { AI.state = 'ready'; flat = !m.depth; badge(); plug(); return; } if (m.fail) { worker.onerror(); return; }
      busy = false; var now = Date.now(); if (m.who !== undefined) seen = m.who + '|' + m.crop + '|' + m.wide + '|' + (now - m.t) + '|' + m.t; if (m.list !== undefined) { things = m.t + '|' + m.wide + '|' + m.ms + '|' + m.list; nextAt = now + Math.max(220, Math.min(m.ms * 3, 2500)); }
      if (m.depth) { depth = m.t + '|' + m.wide + '|' + m.msD + '|' + m.depth; deepAt = now + (room === 2 ? Math.min(m.msD / 2, 600) : Math.max(1500, m.msD * 4)); if (m.msD > 6000) { flat = true; depth = 'fail'; } }
    };
    worker.postMessage({ depth: d[1], room: d[2] }, [d[1], d[2]]);
  }
  function plug() { if (AI.state !== 'ready' || N.things) return; if (window.LS && LS.dbg().G) { setTimeout(plug, 1000); return; } N.things = function () { return aged(things); }; N.depth = function () { return flat ? 'fail' : aged(depth); }; }      // joins between matches, never in the middle of one
  function aged(s) { var i = s.indexOf('|'); return i < 0 ? s : s.slice(0, i + 1) + (Date.now() - s.slice(0, i)) + s.slice(i); }
  function badge() { var b = $('aiS'); b.style.display = AI.on && touch && AI.state && AI.state !== 'ready' ? '' : 'none'; b.textContent = AI.state === 'fail' ? 'Room AI is not available in this browser' : 'Room AI ' + AI.pc + '%'; if (AI.state === 'fail') setTimeout(function () { b.style.display = 'none'; }, 6000); }
  function load() { if (!AI.on || !touch || AI.state || !window.Worker || !window.WebAssembly || !window.fetch) return; AI.state = 'load'; badge(); setTimeout(function () { bring(0, 0, []); }, 1500); }
  function grab(n, crop) { box.width = box.height = n; if (!bx) bx = box.getContext('2d', { willReadFrequently: true }); var vw = video.videoWidth, vh = video.videoHeight, s = Math.min(vw, vh) / crop; bx.drawImage(video, (vw - s) / 2, (vh - s) / 2, s, s, 0, 0, n, n); return bx.getImageData(0, 0, n, n).data.buffer; }
  setInterval(function () {
    var now = Date.now(); if (!worker || AI.state !== 'ready' || busy || cam !== 'on' || !video.videoWidth || !(detect || room && N.things && now >= nextAt)) return; var m = { t: now, wide: lens().wide, crop: detect ? Math.max(1.4, zoom) : 1, people: detect }, tr;
    try { m.big = grab(448, m.crop); tr = [m.big]; if (!detect && !flat && now >= deepAt) { m.small = grab(256, 1); tr.push(m.small); } } catch (e) { return; } busy = true; worker.postMessage(m, tr);
  }, 60);

  // ---------- what the game may ask for (the same names as in the Android app) ----------
  var N = window.N = {
    web: 1, weak: function () { return touch && ((nav.deviceMemory || 4) <= 2 || (nav.hardwareConcurrency || 4) < 4); }, pose: function () { return touch && M ? M : ''; },
    move: function () { return Date.now() - moveAt < 1000 ? moved : 0; }, camera: function () { return cam; }, fov: function () { return cam === 'on' ? lens().fov : 60; }, zoom: function (z) { zoom = z; video.style.webkitTransform = video.style.transform = 'scale(' + z + ')'; },
    play: function (on, d) { want = on; detect = !!d; if (!on) { room = 0; things = depth = seen = ''; stop(); } else start(); stay(on); }, sense: function (h) { room = h; nextAt = deepAt = 0; },
    eye: function () { if (AI.state === 'ready') { var i = seen.lastIndexOf('|'); return i < 0 ? seen : seen.slice(0, i + 1) + (Date.now() - seen.slice(i + 1)) + seen.slice(i); } return AI.on && AI.state === 'load' ? '' : 'fail'; },
    hasLight: hasLamp, light: lamp, vib: function (ms) { if (nav.vibrate && begun) try { nav.vibrate(ms); } catch (e) { } }, quit: function () { cover(true); }
  };
  if (nav.share || nav.clipboard) N.share = function (t) { var u = location.href.split(/[?#]/)[0]; if (nav.share) nav.share({ text: t, url: u }).catch(noop); else nav.clipboard.writeText(t + ' ' + u).then(function () { hint('Copied. Paste it to your friend.'); }, noop); };
  function hint(t) { var h = $('webhint'); h.textContent = t; h.style.display = 'block'; clearTimeout(hint.t); hint.t = setTimeout(function () { h.style.display = 'none'; }, 3500); }
  var lock1 = null; function stay(on) { if (!nav.wakeLock) return; if (on) nav.wakeLock.request('screen').then(function (l) { lock1 = l; }, noop); else if (lock1) { lock1.release().catch(noop); lock1 = null; } }

  // ---------- the start page, full screen, installing ----------
  var offer = null; window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); offer = e; paint(); }); window.addEventListener('appinstalled', function () { offer = null; app = true; paint(); });
  function cover(on) { $('gate').style.display = on ? 'block' : 'none'; if (on) paint(); }
  function paint() {
    $('gIns').style.display = app || !offer && !ios ? 'none' : ''; $('gAi').style.display = touch ? '' : 'none'; $('gAi').textContent = 'Room AI: ' + (AI.on ? 'on' : 'off');
    $('gTxt').textContent = !touch ? 'Click to look around and shoot. Right click for the scope, W A S D to walk, R recharge, Q swap, G paint bomb, F bubble bomb, M funny sound.' : AI.on ? 'Hold your phone sideways and allow the camera and motion. Room AI makes real furniture stop shots. It downloads 36 MB once.' : 'Hold your phone sideways and allow the camera and motion.';
  }
  function go() {
    begun = true; cover(false); var el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (touch && f && !app) try { var p = f.call(el, { navigationUI: 'hide' }), side = function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(noop); }; if (p && p.then) p.then(side, noop); else side(); } catch (e) { } else if (app && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(noop);
    var D = window.DeviceOrientationEvent; if (touch && D) { if (D.requestPermission) D.requestPermission().then(function (r) { if (r === 'granted') window.addEventListener('deviceorientation', turned); }, noop); else window.addEventListener('deviceorientation', turned); }
    var Q = window.DeviceMotionEvent; if (touch && Q) { if (Q.requestPermission) Q.requestPermission().then(function (r) { if (r === 'granted') window.addEventListener('devicemotion', shaken); }, noop); else window.addEventListener('devicemotion', shaken); }
    load(); try { history.pushState({ g: 1 }, ''); } catch (e) { }
  }
  window.addEventListener('popstate', function () { if (!begun || $('gate').style.display !== 'none') return; if (window.LS) LS.back(); if ($('gate').style.display === 'none') try { history.pushState({ g: 1 }, ''); } catch (e) { } });
  document.addEventListener('visibilitychange', function () { if (!window.LS) return; if (document.hidden) { LS.pause(); if (stream) { stop(); } } else { LS.resume(); if (want) start(); } });
  function tall() { $('turn').style.display = touch && window.innerHeight > window.innerWidth ? 'block' : 'none'; } window.addEventListener('resize', tall); tall();
  $('gGo').onclick = go; $('gAi').onclick = function () { AI.on = !AI.on; put('webai', AI.on ? '1' : '0'); paint(); };
  $('gIns').onclick = function () { if (offer) { offer.prompt(); offer = null; } else if (ios) $('gTxt').textContent = 'On iPhone or iPad: tap the Share button in Safari, then Add to Home Screen.'; }; paint();

  // ---------- computers: mouse and keyboard ----------
  if (!touch) window.addEventListener('load', function () {
    var K = {}, hud = $('hud'), held = false, live = function () { var d = LS.dbg(); return d.page === 'hud' && d.G && !d.G.over; }, locked = function () { return document.pointerLockElement === hud; };
    function walk() { LS.walk((K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0)); }
    hud.addEventListener('mousedown', function (e) { if (!live() || e.target.closest && e.target.closest('button')) return; if (!locked()) { if (hud.requestPointerLock) { var p = hud.requestPointerLock(); if (p && p.catch) p.catch(noop); } return; } if (e.button === 2) LS.scope(true); else { held = true; LS.fire(true); } }, true);
    window.addEventListener('mouseup', function (e) { if (e.button === 2) { if (live()) LS.scope(false); } else if (held) { held = false; LS.fire(false); } }); hud.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('mousemove', function (e) { if (locked() && Math.abs(e.movementX) < 250 && Math.abs(e.movementY) < 250) LS.turn(e.movementX, e.movementY); });
    window.addEventListener('keydown', function (e) { if (/INPUT/.test(e.target.tagName) || !live()) return; var k = e.code; if (!K[k]) { if (k === 'KeyR') LS.reload(); if (k === 'KeyQ') LS.swap(); if (k === 'KeyG') LS.throwIt('nades'); if (k === 'KeyF') LS.throwIt('flashes'); if (k === 'KeyM') LS.meme(); if (k === 'Space') LS.fire(true); } K[k] = 1; walk(); if (/Key|Space/.test(k)) e.preventDefault(); });
    window.addEventListener('keyup', function (e) { K[e.code] = 0; if (e.code === 'Space') LS.fire(false); if (live()) walk(); });
    setInterval(function () { if (locked() && !live()) document.exitPointerLock(); }, 200); document.body.className += ' pc';
  });

  if ('serviceWorker' in nav && location.protocol === 'https:' || 'serviceWorker' in nav && /^(localhost|127\.)/.test(location.hostname)) nav.serviceWorker.register('sw.js').catch(noop);
})();
