var HexWorld = (function () {
  'use strict';
  var D2R = Math.PI / 180;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function hash(x, z) { var s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, z) {
    var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    var a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    var u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  function fbm(x, z) { return vnoise(x, z) * 0.6 + vnoise(x * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3) * 0.1; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function mix3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function shade(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }

  /* ---------- coarse hand-drawn world (lon, lat) ---------- */
  var LAND = [
    [[-168,66],[-162,70],[-140,70],[-125,72],[-95,72],[-82,73],[-62,67],[-64,60],[-56,52],[-66,45],[-70,42],[-76,38],[-80,32],[-81,25],[-83,29],[-90,30],[-97,27],[-97,21],[-92,18],[-87,21],[-88,15],[-83,9],[-79,9],[-80,7],[-86,12],[-92,15],[-105,20],[-110,24],[-115,30],[-117,33],[-121,35],[-124,40],[-124,48],[-132,55],[-140,60],[-150,60],[-158,57],[-165,60]],
    [[-73,78],[-60,82],[-30,83],[-20,78],[-22,70],[-40,65],[-44,60],[-52,64],[-55,70],[-68,76]],
    [[-80,8],[-72,12],[-62,10],[-52,5],[-50,0],[-44,-3],[-35,-6],[-38,-13],[-40,-22],[-48,-26],[-53,-34],[-58,-38],[-62,-41],[-65,-46],[-68,-52],[-72,-54],[-75,-48],[-73,-38],[-71,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0],[-78,3]],
    [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[10,57],[12,56],[18,60],[22,65],[17,69],[25,71],[40,68],[45,68],[60,70],[70,73],[100,77],[120,73],[140,72],[160,70],[179,68],[179,65],[172,60],[163,58],[160,52],[156,51],[142,59],[136,54],[141,47],[135,43],[130,42],[127,38],[126,35],[121,32],[122,28],[117,23],[110,21],[107,17],[109,12],[105,9],[103,10],[100,13],[100,8],[103,1],[100,3],[98,10],[94,16],[92,22],[88,22],[85,20],[80,15],[78,8],[76,10],[73,17],[72,21],[67,24],[60,25],[57,26],[52,28],[48,30],[50,26],[56,25],[59,22],[55,17],[44,12],[43,15],[38,22],[34,28],[33,31],[35,36],[30,36],[26,39],[28,41],[22,40],[20,40],[15,40],[18,41],[13,45],[12,44],[16,39],[12,38],[8,44],[3,43],[0,39],[-5,36]],
    [[-17,21],[-16,28],[-10,30],[-6,36],[10,37],[11,33],[20,31],[25,32],[32,31],[34,28],[39,18],[43,12],[51,12],[48,5],[41,-2],[40,-10],[40,-15],[35,-24],[32,-29],[27,-34],[20,-35],[18,-31],[12,-17],[13,-11],[9,-1],[9,4],[3,6],[-5,5],[-12,8],[-17,14]],
    [[44,-25],[47,-25],[50,-15],[49,-12],[44,-16]],
    [[114,-22],[122,-18],[130,-12],[136,-12],[137,-16],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[135,-35],[130,-32],[115,-34],[113,-26]],
    [[95,5],[104,-3],[106,-6],[101,-3]],
    [[109,1],[117,7],[119,1],[116,-4],[110,-3]],
    [[105,-6],[114,-8],[115,-9],[106,-7.5]],
    [[131,-1],[141,-3],[150,-10],[143,-9],[138,-8]],
    [[130,31],[135,34],[141,36],[141,41],[145,44],[141,45],[139,38],[132,34]],
    [[-5,50],[1,51],[0,53],[-2,57],[-5,58],[-6,55],[-3,54]],
    [[172,-34],[178,-38],[174,-41],[171,-46],[167,-46],[172,-41]],
    [[120,18],[122,18],[126,7],[122,7]],
    [[80,10],[82,7],[80,6]]
  ];
  function pip(lon, lat, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function isLand(lon, lat) { for (var k = 0; k < LAND.length; k++) if (pip(lon, lat, LAND[k])) return true; return false; }

  var R = 1, W = Math.sqrt(3) * R, NC = 100, NR = 48, CL = 55, LAT0 = 78, LAT1 = -58;
  var TW = NC * W, TH = (NR - 1) * 1.5 * R;
  function ll2w(lon, lat) { var s = ((lon - CL + 540) % 360) - 180; return [s / 360 * TW, (LAT0 - lat) / (LAT0 - LAT1) * TH - TH / 2]; }
  function w2ll(x, z) { var s = x / TW * 360; var lon = ((s + CL + 540) % 360) - 180; var lat = LAT0 - (z + TH / 2) / TH * (LAT0 - LAT1); return [lon, lat]; }

  /* ---------- styles ---------- */
  var STYLES = {
    glass: {
      bg: [0.025, 0.05, 0.095], haze: [0.06, 0.12, 0.2], deep: [0.018, 0.055, 0.125], shallow: [0.07, 0.30, 0.36],
      water: [0.08, 0.36, 0.52], sky: [0.35, 0.65, 0.85], waterA: 0.6,
      low: [0.12, 0.42, 0.40], high: [0.30, 0.55, 0.50], mount: [0.62, 0.70, 0.76], dry: [0.55, 0.38, 0.20],
      tree: [0.10, 0.48, 0.38], trunk: [0.30, 0.24, 0.22], wall: [0.78, 0.84, 0.88], roof: [0.95, 0.45, 0.38], crop: [0.62, 0.72, 0.30], mud: [0.30, 0.22, 0.16],
      glow: [0.35, 0.95, 0.92], glowAmt: 0.75, landA: 0.9, fogK: 0.4, amb: 0.42, light: [-0.5, 0.85, 0.35],
      storm: [0.80, 0.88, 0.95], stormAdd: false, rainA: 0.55, spec: 0.7, boat: [0.95, 0.85, 0.6], flashes: false
    },
    storm: {
      bg: [0.075, 0.07, 0.09], haze: [0.1, 0.1, 0.12], deep: [0.04, 0.065, 0.075], shallow: [0.08, 0.14, 0.14],
      water: [0.10, 0.24, 0.26], sky: [0.40, 0.42, 0.45], waterA: 0.74,
      low: [0.26, 0.32, 0.19], high: [0.44, 0.40, 0.25], mount: [0.50, 0.47, 0.43], dry: [0.50, 0.33, 0.17],
      tree: [0.16, 0.30, 0.17], trunk: [0.28, 0.20, 0.14], wall: [0.66, 0.60, 0.52], roof: [0.66, 0.30, 0.20], crop: [0.58, 0.56, 0.24], mud: [0.27, 0.19, 0.12],
      glow: [1.0, 0.62, 0.30], glowAmt: 0.22, landA: 1.0, fogK: 0.42, amb: 0.42, light: [0.55, 0.7, -0.25],
      storm: [0.36, 0.38, 0.42], stormAdd: false, rainA: 0.45, spec: 0.3, boat: [0.85, 0.62, 0.35], flashes: true
    }
  };

  /* ---------- mesh builder (13 floats / vertex) ---------- */
  function Mesh() { this.d = []; }
  Mesh.prototype.v = function (p, n, c, e, k, h, t) { this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], e, k, h, t); };
  Mesh.prototype.tri = function (a, b, c, ea, eb, ec, ta, tb, tc, n, col, k, h) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { this.v(a, n, col, ea, k, h, ta); this.v(c, n, col, ec, k, h, tc); this.v(b, n, col, eb, k, h, tb); }
    else { this.v(a, n, col, ea, k, h, ta); this.v(b, n, col, eb, k, h, tb); this.v(c, n, col, ec, k, h, tc); }
  };
  Mesh.prototype.triAuto = function (a, b, c, ctr, col, k, h, ta, tb, tc) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var n = norm([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
    var mx = (a[0] + b[0] + c[0]) / 3 - ctr[0], my = (a[1] + b[1] + c[1]) / 3 - ctr[1], mz = (a[2] + b[2] + c[2]) / 3 - ctr[2];
    if (n[0] * mx + n[1] * my + n[2] * mz < 0) n = [-n[0], -n[1], -n[2]];
    this.tri(a, b, c, 0.5, 0.5, 0.5, ta || 0, tb || 0, tc || 0, n, col, k, h);
  };
  Mesh.prototype.quad = function (a, b, c, d, n, col, k, h, ta, tb, tc, td) {
    this.tri(a, b, c, 0.5, 0.5, 0.5, ta, tb, tc, n, col, k, h);
    this.tri(a, c, d, 0.5, 0.5, 0.5, ta, tc, td, n, col, k, h);
  };
  function prism(m, cx, cz, r, y0, y1, ctop, cside, k) {
    var vs = [], i;
    for (i = 0; i < 6; i++) { var a = (60 * i - 30) * D2R; vs.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
    var h = y1 - y0, up = [0, 1, 0], c = [cx, y1, cz];
    for (i = 0; i < 6; i++) {
      var p = vs[i], q = vs[(i + 1) % 6];
      m.tri(c, [p[0], y1, p[1]], [q[0], y1, q[1]], 0, 1, 1, 1, 1, 1, up, ctop, k, h);
    }
    if (!cside) return;
    for (i = 0; i < 6; i++) {
      var p2 = vs[i], q2 = vs[(i + 1) % 6], mid = 60 * i * D2R, n = [Math.cos(mid), 0, Math.sin(mid)];
      m.quad([p2[0], y1, p2[1]], [q2[0], y1, q2[1]], [q2[0], y0, q2[1]], [p2[0], y0, p2[1]], n, cside, k, h, 1, 1, 0, 0);
    }
  }
  function cone(m, x, y, z, r, h, n, col, k, tb, mz) {
    if (tb == null) tb = 0.35;
    var apex = [x, y + h, z];
    for (var i = 0; i < n; i++) {
      var a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, am = (a + b) / 2;
      var p1 = [x + r * Math.cos(a), y, z + r * Math.sin(a)], p2 = [x + r * Math.cos(b), y, z + r * Math.sin(b)];
      var nn = norm([Math.cos(am) * h, r, Math.sin(am) * h]);
      m.tri(apex, p1, p2, 0, 1, 1, 1, tb, tb, nn, shade(col, 0.85 + 0.3 * hash(i, x * 9)), k, mz == null ? h : mz);
    }
  }
  function box(m, x, y, z, sx, sy, sz, col, k, topT, mz) {
    var x0 = x - sx / 2, x1 = x + sx / 2, z0 = z - sz / 2, z1 = z + sz / 2, y0 = y, y1 = y + sy, t = topT == null ? 1 : topT; if (mz != null) sy = mz;
    m.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], col, k, sy, t, t, t, t);
    m.quad([x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [1, 0, 0], shade(col, 0.92), k, sy, t, t, 0, 0);
    m.quad([x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [-1, 0, 0], shade(col, 0.92), k, sy, t, t, 0, 0);
    m.quad([x1, y1, z1], [x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [0, 0, 1], shade(col, 0.85), k, sy, t, t, 0, 0);
    m.quad([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [0, 0, -1], shade(col, 0.85), k, sy, t, t, 0, 0);
  }
  function roof(m, x, y, z, sx, sz, rh, col, k, mz) {
    var a = [x - sx / 2, y, z - sz / 2], b = [x + sx / 2, y, z - sz / 2], c = [x + sx / 2, y, z + sz / 2], d = [x - sx / 2, y, z + sz / 2], ap = [x, y + rh, z], ctr = [x, y, z];
    var hz = mz == null ? rh : mz; m.triAuto(ap, a, b, ctr, col, k, hz); m.triAuto(ap, b, c, ctr, shade(col, 0.82), k, hz);
    m.triAuto(ap, c, d, ctr, shade(col, 0.9), k, hz); m.triAuto(ap, d, a, ctr, shade(col, 0.75), k, hz);
  }
  var WALLS = [[0.80, 0.85, 0.88], [0.88, 0.76, 0.58], [0.62, 0.80, 0.82], [0.92, 0.90, 0.82], [0.74, 0.66, 0.78]];
  var ROOFS = [[0.95, 0.45, 0.38], [0.28, 0.56, 0.64], [0.88, 0.70, 0.32], [0.58, 0.30, 0.28], [0.40, 0.46, 0.52]];
  var CLOTH = [[0.95, 0.55, 0.30], [0.30, 0.62, 0.85], [0.92, 0.85, 0.35], [0.85, 0.35, 0.45], [0.45, 0.80, 0.55], [0.95, 0.95, 0.92]];
  var SKIN = [[0.55, 0.36, 0.24], [0.42, 0.27, 0.18], [0.66, 0.45, 0.31]];
  function gable(m, x, y, z, sx, sz, rh, col, k, mz) {
    var hz = mz == null ? rh : mz;
    var x0 = x - sx / 2, x1 = x + sx / 2, z0 = z - sz / 2, z1 = z + sz / 2, ctr = [x, y, z];
    var a = [x0, y, z0], b = [x1, y, z0], c = [x1, y, z1], d = [x0, y, z1], r0 = [x0, y + rh, z], r1 = [x1, y + rh, z];
    m.triAuto(a, b, r1, ctr, col, k, hz); m.triAuto(a, r1, r0, ctr, col, k, hz);
    m.triAuto(d, c, r1, ctr, shade(col, 0.8), k, hz); m.triAuto(d, r1, r0, ctr, shade(col, 0.8), k, hz);
    m.triAuto(a, r0, d, ctr, shade(col, 0.9), k, hz); m.triAuto(b, r1, c, ctr, shade(col, 0.9), k, hz);
  }
  var WIN = [1.0, 0.8, 0.45];
  // Houses: walls (kind 5, top vertices flagged so they can tilt), roofs (6), lit windows (13; they go dark in a disaster).
  // aM.z carries a house id (20..39, or 100+ for roofs that fly off in a typhoon) so all parts of one house move together.
  function house(m, x, y, z, s, S, seed, list) {
    if (seed == null) seed = hash(x * 7.3, z * 3.1) * 50;
    var v = Math.floor(hash(seed, 1) * 4), wc = WALLS[Math.floor(hash(seed, 2) * 5)], rc = ROOFS[Math.floor(hash(seed, 3) * 5)];
    var w = 0.15 * s * (0.85 + 0.45 * hash(seed, 4)), d = 0.13 * s * (0.85 + 0.35 * hash(seed, 5)), id = 20 + Math.floor(hash(seed, 12) * 19.99), rf = hash(seed, 6) < 0.6 ? 100 + id : id;
    var wy = y, wh, ww, wd;
    if (v === 0) { ww = w; wd = d; wh = 0.11 * s; box(m, x, y, z, w, wh, d, wc, 5, 1, id); roof(m, x, y + wh, z, w * 1.2, d * 1.2, 0.09 * s, rc, 6, rf); }
    else if (v === 1) { ww = w * 1.2; wd = d; wh = 0.1 * s; box(m, x, y, z, ww, wh, d, wc, 5, 1, id); gable(m, x, y + wh, z, w * 1.3, d * 1.25, 0.08 * s, rc, 6, rf); }
    else if (v === 2) { ww = w * 0.9; wd = d * 0.9; wh = 0.21 * s; box(m, x, y, z, ww, wh, wd, wc, 5, 1, id); box(m, x, y + wh, z, w * 1.02, 0.025 * s, d * 1.02, rc, 6, 0, rf); box(m, x + w * 0.2, y + 0.235 * s, z, w * 0.25, 0.04 * s, d * 0.25, shade(wc, 0.8), 6, 0, rf); }
    else {
      var px = w * 0.38, pz = d * 0.38, ph = 0.07 * s;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { box(m, x + q[0] * px, y, z + q[1] * pz, 0.018 * s, ph, 0.018 * s, S.trunk, 5, 0); });
      wy = y + ph; ww = w; wd = d; wh = 0.09 * s; box(m, x, wy, z, w, wh, d, wc, 5, 1, id); gable(m, x, wy + wh, z, w * 1.25, d * 1.25, 0.07 * s, rc, 6, rf);
    }
    var sz = Math.min(ww, wh) * 0.32, wyy = wy + wh * 0.32;
    box(m, x - ww * 0.22, wyy, z + wd / 2 + 0.002, sz, sz, 0.004, WIN, 13, 0, id);
    box(m, x + ww * 0.22, wyy, z + wd / 2 + 0.002, sz, sz, 0.004, WIN, 13, 0, id);
    box(m, x + ww / 2 + 0.002, wyy, z, 0.004, sz, sz, WIN, 13, 0, id);
    if (list) list.push([x, wy + wh, z, id]);
  }
  // A boat hull that narrows to the keel and comes to a point at the bow. at(u, v) maps hull coords (u along, v across)
  // to world x/z; L = half length, W = half beam; the bottom is ~45% as wide as the deck.
  function taperHull(m, at, L, W, y0, y1, col, k, h, deckCol) {
    var deck = [[-L, -W], [L * 0.45, -W], [L, 0], [L * 0.45, W], [-L, W]], keel = deck.map(function (d) { return [d[0] * 0.85, d[1] * 0.45]; });
    var P = function (d, y) { var q = at(d[0], d[1]); return [q[0], y, q[1]]; }, c0 = at(0, 0), ctr = [c0[0], (y0 + y1) / 2, c0[1]], side = shade(col, 0.8);
    for (var i = 0; i < 5; i++) {
      var a = deck[i], b = deck[(i + 1) % 5], c = keel[(i + 1) % 5], d = keel[i];
      m.triAuto(P(a, y1), P(b, y1), P(c, y0), ctr, side, k, h); m.triAuto(P(a, y1), P(c, y0), P(d, y0), ctr, side, k, h);
    }
    for (var j = 1; j < 4; j++) m.tri(P(deck[0], y1), P(deck[j], y1), P(deck[j + 1], y1), 0.5, 0.5, 0.5, 0, 0, 0, [0, 1, 0], deckCol || col, k, h);
  }
  // A small fishing boat with its crew (kind 11: bobs on the waves) and a V-shaped wake behind it (fx mesh).
  function boatAt(m, wk, x, z, s, dirX, seed) {
    var ph = seed % 40, L = 0.16 * s;
    taperHull(m, function (u, v) { return [x + dirX * u, z + v]; }, L * 0.55, 0.036 * s, -0.025, 0.025 * s, [1, 0.97, 0.9], 11, ph, [0.55, 0.42, 0.3]);
    box(m, x - dirX * L * 0.28, 0.025 * s, z, 0.045 * s, 0.045 * s, 0.05 * s, [0.85, 0.85, 0.8], 11, 0, ph);
    for (var i = 0; i < 2 + (seed % 2); i++) person(m, x + dirX * (0.01 + i * 0.035) * s, 0.025 * s, z + (i % 2 ? 0.015 : -0.015) * s, s * 0.6, seed * 7 + i, 11, ph);
    var bx = x - dirX * L * 0.55, len = L * 3.2, spread = 0.38;
    [-1, 1].forEach(function (side) {
      var a = [bx, 0.045, z + side * 0.012 * s], b = [bx - dirX * len, 0.045, z + side * len * spread], c = [bx - dirX * len, 0.045, z + side * (len * spread + 0.07 * s)];
      wk.tri(a, b, c, 0.9, 0, 0, 0, 0, 0, [0, 1, 0], [0.85, 0.97, 1], 0, 0);
    });
  }
  // Foam: a thin bright strip just outside one hex edge (direction ang, degrees), fading outward.
  function foamEdge(m, cx, cz, r, ang, y, w) {
    var a0 = (ang - 30) * D2R, a1 = (ang + 30) * D2R, r2 = r + w;
    var A = [cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r], B = [cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r];
    var C = [cx + Math.cos(a1) * r2, y, cz + Math.sin(a1) * r2], Dd = [cx + Math.cos(a0) * r2, y, cz + Math.sin(a0) * r2];
    m.tri(A, B, C, 1, 1, 0, 0, 0, 0, [0, 1, 0], [0.86, 0.97, 1], 0, 0); m.tri(A, C, Dd, 1, 0, 0, 0, 0, 0, [0, 1, 0], [0.86, 0.97, 1], 0, 0);
  }
  // A small open boat pointing along ang: a hull with a pointed bow (dark below, coloured band above), a cabin at the stern,
  // a mast with a small sail, and families aboard. s = scale; kind 5 so it is lit like the houses.
  function boatShape(m, x, z, s, ang, S, seed) {
    var ca = Math.cos(ang), sa = Math.sin(ang), L = 0.09 * s, Wd = 0.036 * s;
    var at = function (u, v, y) { return [x + ca * u - sa * v, y, z + sa * u + ca * v]; }, ctr = [x, 0.05 * s, z];
    var deck = [[-L, -Wd], [L * 0.45, -Wd], [L, 0], [L * 0.45, Wd], [-L, Wd]], keel = deck.map(function (d) { return [d[0] * 0.8, d[1] * 0.45]; });
    var yT = 0.05 * s, yB = 0.0, hull = [0.95, 0.93, 0.88], band = [0.12, 0.45, 0.68];
    for (var i = 0; i < 5; i++) {
      var a = deck[i], b = deck[(i + 1) % 5], c = keel[(i + 1) % 5], d = keel[i];
      m.triAuto(at(a[0], a[1], yT), at(b[0], b[1], yT), at(b[0], b[1], yT * 0.6), ctr, band, 5, 0);
      m.triAuto(at(a[0], a[1], yT), at(b[0], b[1], yT * 0.6), at(a[0], a[1], yT * 0.6), ctr, band, 5, 0);
      m.triAuto(at(a[0], a[1], yT * 0.6), at(b[0], b[1], yT * 0.6), at(c[0], c[1], yB), ctr, hull, 5, 0);
      m.triAuto(at(a[0], a[1], yT * 0.6), at(c[0], c[1], yB), at(d[0], d[1], yB), ctr, hull, 5, 0);
    }
    for (var k = 1; k < 4; k++) m.tri(at(deck[0][0], deck[0][1], yT), at(deck[k][0], deck[k][1], yT), at(deck[k + 1][0], deck[k + 1][1], yT), 0.5, 0.5, 0.5, 0, 0, 0, [0, 1, 0], [0.55, 0.42, 0.3], 5, 0);
    var cab = at(-L * 0.6, 0, yT); box(m, cab[0], yT, cab[2], 0.032 * s, 0.03 * s, 0.032 * s, [0.92, 0.9, 0.84], 5, 0);
    var mp = at(L * 0.15, 0, yT); box(m, mp[0], yT, mp[2], 0.005 * s, 0.11 * s, 0.005 * s, S.trunk, 5, 0);
    m.triAuto([mp[0], yT + 0.105 * s, mp[2]], [mp[0], yT + 0.03 * s, mp[2]], at(-L * 0.35, 0.004 * s, yT + 0.03 * s), [mp[0], yT, mp[2] + 1], [0.98, 0.96, 0.9], 5, 0);
    m.triAuto([mp[0], yT + 0.105 * s, mp[2]], at(-L * 0.35, 0.004 * s, yT + 0.03 * s), [mp[0], yT + 0.03 * s, mp[2]], [mp[0], yT, mp[2] - 1], [0.98, 0.96, 0.9], 5, 0);
    for (var pp = 0; pp < 3; pp++) { var pq = at(L * (0.45 - pp * 0.22), (pp % 2 ? 0.4 : -0.4) * Wd, yT); person(m, pq[0], yT, pq[2], s * 0.5, seed + pp, 5, null, (seed + pp) % 3 === 0 ? 2 : (seed + pp) % 3 === 1 ? 1 : 0); }
  }
  function edgeDir(x0, z0, x1, z1) { return Math.round(Math.atan2(z1 - z0, x1 - x0) / D2R / 60) * 60; }
  // A small low-poly ball (6 segments x 3 bands): round heads, and babies in arms.
  function ball(m, x, y, z, r, col, k, hz) {
    var ctr = [x, y, z], lat = [-Math.PI / 2, -0.55, 0.55, Math.PI / 2], N = 6, pt = function (i, j) {
      var a = j / N * Math.PI * 2, b = lat[i], c = Math.cos(b); return [x + Math.cos(a) * c * r, y + Math.sin(b) * r, z + Math.sin(a) * c * r]; };
    for (var i = 0; i < 3; i++) for (var j = 0; j < N; j++) {
      var col2 = shade(col, i === 2 ? 1 : i === 1 ? 0.92 : 0.8);
      if (i < 2) m.triAuto(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), ctr, col2, k, hz);
      if (i > 0) m.triAuto(pt(i, j), pt(i + 1, j + 1), pt(i, j + 1), ctr, col2, k, hz);
    }
  }
  // A person: body, round head. extra: 1 = backpack, 2 = carrying a baby (relocating families).
  function person(m, x, y, z, s, seed, k, ph, extra) {
    if (k == null) k = 5;
    var c = CLOTH[Math.floor(hash(seed, 7) * 6)], sk = SKIN[Math.floor(hash(seed, 8) * 3)], h = (0.85 + 0.3 * hash(seed, 9)) * s, hz = k === 5 ? null : ph;
    box(m, x, y, z, 0.05 * s, 0.1 * h, 0.035 * s, c, k, 0, hz);
    var hr = 0.021 * s; ball(m, x, y + 0.1 * h + hr * 0.9, z, hr, sk, k, hz == null ? hr * 2 : hz);
    if (extra === 1) box(m, x, y + 0.045 * h, z - 0.03 * s, 0.042 * s, 0.05 * h, 0.022 * s, [0.78, 0.36, 0.18], k, 0, hz); // backpack
    if (extra === 2) { // baby held at the chest: a wrap and a tiny head
      box(m, x, y + 0.055 * h, z + 0.026 * s, 0.034 * s, 0.026 * s, 0.022 * s, [0.97, 0.93, 0.8], k, 0, hz);
      ball(m, x + 0.006 * s, y + 0.055 * h + 0.034 * s, z + 0.028 * s, 0.011 * s, sk, k, hz == null ? 0.022 * s : hz);
    }
  }
  function stalks(m, x, y, z, s, S) {
    for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) {
      var ox = (i - 1) * 0.06 * s, oz = (j - 0.5) * 0.07 * s;
      cone(m, x + ox, y, z + oz, 0.022 * s, 0.14 * s, 4, mix3(S.crop, [0.75, 0.82, 0.3], hash(i, j) * 0.4), 7, 0);
    }
  }
  function pine(m, x, y, z, s, S) {
    var bz = y + (hash(x * 3.7, z * 5.3) < 0.55 ? 100 : 0);
    box(m, x, y, z, 0.03 * s, 0.06 * s, 0.03 * s, S.trunk, 4, 0, bz);
    cone(m, x, y + 0.05 * s, z, 0.10 * s, 0.17 * s, 6, S.tree, 3, null, bz);
    cone(m, x, y + 0.13 * s, z, 0.075 * s, 0.14 * s, 6, shade(S.tree, 1.12), 3, null, bz);
  }
  function palm(m, x, y, z, s, S, seed) {
    var h = (0.2 + 0.08 * hash(seed, 3)) * s, lean = 0.03 * s, bz = y + (hash(seed, 11) < 0.5 ? 100 : 0);
    box(m, x, y, z, 0.022 * s, h, 0.022 * s, S.trunk, 4, 0.6, bz);
    var top = [x + lean, y + h, z];
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * 2 * Math.PI + seed, b = a + 0.45;
      var p1 = [top[0] + Math.cos(a) * 0.14 * s, top[1] - 0.05 * s, top[2] + Math.sin(a) * 0.14 * s];
      var p2 = [top[0] + Math.cos(b) * 0.09 * s, top[1] - 0.01 * s, top[2] + Math.sin(b) * 0.09 * s];
      m.triAuto(top, p1, p2, [top[0], top[1] - 1, top[2]], shade(S.tree, 0.9 + 0.25 * hash(i, seed)), 3, bz, 1, 1, 1);
    }
  }

  /* ---------- sites (close-up dioramas) ---------- */
  var SITES = {
    fiji: { lon: 177.6, lat: -19.6, kind: 'island' },
    madagascar: { lon: 46.6, lat: -19.5, kind: 'farm' },
    maldives: { lon: 73.5, lat: 3.2, kind: 'atoll' },
    tuvalu: { lon: 179.6, lat: -7.0, kind: 'atoll' }
  };
  var RS = 0.28, SN = 6, SS = RS / 0.17;
  function siteTiles(fn) {
    for (var q = -SN; q <= SN; q++) for (var r = -SN; r <= SN; r++) {
      var s = -q - r; if (Math.abs(s) > SN) continue;
      var x = W * RS * (q + r / 2), z = 1.5 * RS * r, ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
      fn(x, z, ring, q, r);
    }
  }
  var AX = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  var CORAL = [[0.98, 0.55, 0.55], [0.99, 0.72, 0.42], [0.86, 0.48, 0.78], [0.98, 0.86, 0.55]];
  function sitePos(q, r) { return [W * RS * (q + r / 2), 1.5 * RS * r]; }
  function buildSite(m, key, S, fx) {
    var st = SITES[key], c = ll2w(st.lon, st.lat), cx = c[0], cz = c[1], seed = st.lon;
    st.x = cx; st.z = cz; st.houses = [];
    // which hexes are land (used for coastlines and foam)
    var landAt = function () { return false; };
    if (st.kind === 'island') landAt = function (q, r) { var p = sitePos(q, r), d = Math.hypot(p[0], p[1]), n = fbm(p[0] * 2.2 / SS + seed, p[1] * 2.2 / SS); return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= SN && 1 - d / (1.75 * SS) + (n - 0.5) * 0.5 >= 0.08; };
    if (st.kind === 'atoll') landAt = function (q, r) { var p = sitePos(q, r), d = Math.hypot(p[0], p[1]) / SS, n = fbm(p[0] * 3 / SS + seed, p[1] * 3 / SS); return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= SN && (Math.abs(d - 1.15) < 0.32 + (n - 0.5) * 0.25 || (key === 'maldives' && d < 0.35)); };
    var foam = function (q, r, x, z) {
      AX.forEach(function (a) { if (!landAt(q + a[0], r + a[1])) { var p = sitePos(q + a[0], r + a[1]); foamEdge(fx.foam, cx + x, cz + z, RS * 0.97, edgeDir(x, z, p[0], p[1]), 0.05, 0.13); } });
    };
    if (st.kind === 'island') {
      siteTiles(function (x, z, ring, q, r) {
        var d = Math.hypot(x, z), n = fbm(x * 2.2 / SS + seed, z * 2.2 / SS);
        var e = 1 - d / (1.75 * SS) + (n - 0.5) * 0.5; if (e < 0.08) return;
        var sand = e < 0.2, top = sand ? 0.07 + e * 0.15 : 0.05 + e * 0.75 + (n > 0.6 ? 0.12 : 0); // sand sits a step below the grass
        var col = mix3(S.low, S.high, clamp(e * 1.3, 0, 1)); if (sand) col = mix3([0.88, 0.80, 0.56], S.low, e * 2);
        if (e > 0.85) col = mix3(col, S.mount, 0.5);
        prism(m, cx + x, cz + z, RS * 0.97, -0.5, top, shade(col, 0.95 + 0.1 * n), shade(col, 0.7), sand ? 2.2 : 2);
        if (sand) foam(q, r, x, z);
        var hh = hash(x * 13 + seed, z * 7);
        if (e > 0.22 && e < 0.75 && hh < 0.55) pine(m, cx + x + (hh - 0.3) * 0.06 * SS, top, cz + z, 1.3 * SS, S);
        else if (e >= 0.12 && e < 0.32 && hh > 0.66) { house(m, cx + x, top, cz + z, 1.2 * SS, S, null, st.houses); if (hh > 0.85) person(m, cx + x + RS * 0.45, top, cz + z + RS * 0.3, 1.4 * SS, hh * 31); }
        else if (e < 0.2 && hh < 0.3) palm(m, cx + x, top, cz + z, 1.1 * SS, S, hh * 9);
      });
      [[3.6, 0.4, 1], [-3.3, 1.2, -1], [0.6, 3.4, 1]].forEach(function (b, i) { boatAt(m, fx.wake, cx + b[0], cz + b[1], 2.2, b[2], 11 + i * 5); });
    } else if (st.kind === 'atoll') {
      siteTiles(function (x, z, ring, q, r) {
        var d = Math.hypot(x, z) / SS, n = fbm(x * 3 / SS + seed, z * 3 / SS);
        if (!landAt(q, r)) {
          // lagoon and the reef just outside the ring: bright turquoise shallows with coral heads
          var nearLand = AX.some(function (a) { return landAt(q + a[0], r + a[1]); });
          if (d < 1.0 || nearLand) {
            var rc = mix3([0.22, 0.85, 0.80], [0.45, 0.95, 0.82], hash(q * 3.1, r * 7.7));
            prism(m, cx + x, cz + z, RS * 0.97, -0.6, -0.05, rc, null, 0);
            var ch = hash(q * 5.3 + seed, r * 2.9);
            for (var ci = 0; ci < 3; ci++) { var hc = hash(q * 5.3 + seed + ci, r * 2.9 - ci); if (hc > 0.35) box(m, cx + x + (hc - 0.6) * RS * 1.2, -0.05, cz + z + (hash(r + ci, q) - 0.5) * RS * 1.2, 0.08, 0.04 + 0.03 * hc, 0.08, CORAL[Math.floor(hc * 97) % 4], 1, 1); }
          }
          return;
        }
        var top = 0.07 + n * 0.09;
        var col = mix3([0.86, 0.80, 0.58], S.low, 0.35 + n * 0.5);
        prism(m, cx + x, cz + z, RS * 0.97, -0.5, top, col, shade(col, 0.7), 2.2);
        foam(q, r, x, z);
        var hh = hash(x * 17 + seed, z * 11);
        var ang = Math.atan2(z, x), crowd = key === 'tuvalu' ? Math.abs(ang - 2.2) < 0.55 : Math.abs(ang + 0.4) < 0.3;
        if (crowd) { for (var pi = 0; pi < 3; pi++) { var hx = hash(x * 3 + pi, z); person(m, cx + x + (hash(pi, x) - 0.5) * RS * 1.2, top, cz + z + (hash(z, pi) - 0.5) * RS * 1.2, 1.5 * SS, x * 9 + z * 5 + pi, 5, null, hx < 0.3 ? 2 : hx < 0.65 ? 1 : 0); } return; }
        if (hh < 0.4) palm(m, cx + x, top, cz + z, 1.1 * SS, S, hh * 7);
        else if (hh > 0.7) house(m, cx + x, top, cz + z, 1.1 * SS, S, null, st.houses);
      });
      [[3.1, 0.9, -1], [-2.9, -1.0, 1], [0.9, 0.2, 1]].forEach(function (b, i) { boatAt(m, fx.wake, cx + b[0], cz + b[1], 2.0, b[2], 7 + i * 9); });
    } else if (st.kind === 'farm') {
      siteTiles(function (x, z, ring, q, r) {
        x /= SS; z /= SS; var d = Math.hypot(x, z), n = fbm(x * 2 + 7, z * 2);
        var top = 0.42 + n * 0.12; var X = x * SS, Z = z * SS;
        var col = mix3(S.low, S.high, n);
        var isLake = Math.hypot(x + 0.55, z - 0.35) < 0.42;
        var isCrop = !isLake && x > -0.2 && Math.abs(z + 0.25) < 0.75 && d < 1.5;
        if (isLake) { prism(m, cx + X, cz + Z, RS * 0.97, -0.6, 0.38, S.mud, shade(S.mud, 0.7), 1); return; }
        prism(m, cx + X, cz + Z, RS * 0.97, -0.6, top, col, shade(col, 0.7), 1);
        var hh = hash(x * 19, z * 5);
        if (isCrop) { prism(m, cx + X, cz + Z, RS * 0.8, top, top + 0.02, S.mud, shade(S.mud, 0.75), 1); stalks(m, cx + X, top + 0.02, cz + Z, SS, S); }
        else if (hh < 0.35) pine(m, cx + X, top, cz + Z, 1.25 * SS, S);
        else if (hh > 0.85) house(m, cx + X, top, cz + Z, 1.2 * SS, S, null, st.houses);
      });
      var lc = [cx - 0.55 * SS, cz + 0.35 * SS];
      // lake surface: a disc of hex tops, kind 8, edge attr = radial
      var ly = 0.43, LR = 0.5 * SS;
      for (var i = 0; i < 24; i++) {
        var a = i / 24 * 2 * Math.PI, b = (i + 1) / 24 * 2 * Math.PI;
        m.tri([lc[0], ly, lc[1]], [lc[0] + Math.cos(a) * LR, ly, lc[1] + Math.sin(a) * LR], [lc[0] + Math.cos(b) * LR, ly, lc[1] + Math.sin(b) * LR], 0, 1, 1, 0, 0, 0, [0, 1, 0], mix3(S.water, S.sky, 0.35), 8, 0);
      }
    }
  }

  /* ---------- world ---------- */
  var MOUNT = [[-110, 45, 14], [-70, -20, 10], [85, 32, 16], [10, 46, 6], [40, -5, 8], [100, 60, 8]];
  function buildWorld(S) {
    var land = new Mesh(), sea = new Mesh(), grid = [], i, j, fx = { foam: new Mesh(), wake: new Mesh() };
    for (j = 0; j < NR; j++) {
      grid.push([]);
      for (i = 0; i < NC; i++) {
        var x = (i - NC / 2 + 0.5 * (j & 1)) * W, z = j * 1.5 * R - TH / 2, ll = w2ll(x, z);
        grid[j].push({ x: x, z: z, lon: ll[0], lat: ll[1], land: isLand(ll[0], ll[1]) });
      }
    }
    // distance to land (rings) for shallow water
    function nb(i, j) { var o = (j & 1) ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]]; return o.map(function (d) { return [i + d[0], j + d[1]]; }); }
    for (j = 0; j < NR; j++) for (i = 0; i < NC; i++) grid[j][i].dl = grid[j][i].land ? 0 : 9;
    for (var it = 1; it < 4; it++) for (j = 0; j < NR; j++) for (i = 0; i < NC; i++) {
      var g = grid[j][i]; if (g.dl < 9) continue;
      nb(i, j).forEach(function (p) { if (p[1] >= 0 && p[1] < NR && p[0] >= 0 && p[0] < NC && grid[p[1]][p[0]].dl === it - 1) g.dl = Math.min(g.dl, it); });
    }
    var siteXZ = Object.keys(SITES).map(function (k) { return ll2w(SITES[k].lon, SITES[k].lat); });
    for (j = 0; j < NR; j++) for (i = 0; i < NC; i++) {
      var t = grid[j][i], n = fbm(t.x * 0.18 + 3, t.z * 0.18);
      var nearSite = siteXZ.some(function (s) { return Math.hypot(s[0] - t.x, s[1] - t.z) < 3.2; });
      if (t.land && !nearSite) {
        var seaN = nb(i, j).filter(function (p) { return p[1] >= 0 && p[1] < NR && p[0] >= 0 && p[0] < NC && !grid[p[1]][p[0]].land; }), coast = seaN.length > 0;
        var mb = 0; MOUNT.forEach(function (mm) { var d = Math.hypot(t.lon - mm[0], (t.lat - mm[1]) * 1.3); mb = Math.max(mb, 1 - d / mm[2]); });
        var hgt = 0.18 + n * 0.3 + Math.max(mb, 0) * 0.9 + (Math.abs(t.lat) > 62 ? 0.15 : 0);
        var col = mix3(S.low, S.high, clamp(n * 1.2 - 0.1, 0, 1));
        if (Math.abs(t.lat) < 30 && t.lon > -18 && t.lon < 60 && t.lat > 12) col = mix3(col, S.dry, 0.32);
        if (mb > 0.35 || Math.abs(t.lat) > 62) col = mix3(col, S.mount, clamp(mb, 0.4, 0.9));
        if (coast) { hgt = 0.1 + hgt * 0.5; col = mix3(col, [0.62, 0.64, 0.48], 0.3); } // coast: a lower, sandier terrace
        prism(land, t.x, t.z, R * 0.955, -0.6, hgt, shade(col, 0.92 + 0.16 * hash(i, j)), shade(col, 0.62), coast ? 1.2 : 1);
        seaN.forEach(function (p) { var g2 = grid[p[1]][p[0]]; foamEdge(fx.foam, t.x, t.z, R * 0.955, edgeDir(t.x, t.z, g2.x, g2.z), 0.06, 0.3); });
      } else if (!t.land) {
        var shallow = t.dl < 9 ? 1 - (t.dl - 1) / 3 : 0;
        var top = -0.85 + shallow * 0.45 - n * 0.2;
        var sc = mix3(S.deep, S.shallow, shallow * 0.9 + n * 0.15);
        prism(sea, t.x, t.z, R * 0.955, -1.2, top, sc, null, 0);
      }
    }
    // SIDS markers in the world grid (small glowing islets)
    var isles = [[-77.3, 18.1], [-61.4, 15.4], [-59.5, 13.2], [177.5, -17.0], [179.2, -8.5], [173, 1.4], [73.5, 3.2], [55.5, -4.6], [57.5, -20.2], [43.3, -11.7], [-23.6, 15.1], [-60.8, 15.9], [168, -17.7], [-171.8, -13.8]];
    isles.forEach(function (p) {
      var w = ll2w(p[0], p[1]); var nearSite = siteXZ.some(function (s) { return Math.hypot(s[0] - w[0], s[1] - w[1]) < 3.4; }); if (nearSite) return;
      prism(land, w[0], w[1], 0.42, -0.4, 0.14, mix3([0.86, 0.80, 0.58], S.low, 0.4), shade(S.low, 0.7), 2.2);
    });
    Object.keys(SITES).forEach(function (k) { buildSite(land, k, S, fx); });
    // bottom plane
    var bp = new Mesh(), e = 260;
    bp.quad([-e, -1.25, -e], [e, -1.25, -e], [e, -1.25, e], [-e, -1.25, e], [0, 1, 0], shade(S.deep, 0.55), 0, 0, 0, 0, 0, 0);
    return { land: land, sea: sea, bottom: bp, foam: fx.foam, wake: fx.wake };
  }
  function buildWater(S) {
    var m = new Mesh(), nx = 170, nz = 90, x0 = -TW / 2 - 70, x1 = TW / 2 + 70, z0 = -TH / 2 - 90, z1 = TH / 2 + 40;
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var ax = lerp(x0, x1, i / nx), bx = lerp(x0, x1, (i + 1) / nx), az = lerp(z0, z1, j / nz), bz = lerp(z0, z1, (j + 1) / nz);
      m.quad([ax, 0, az], [bx, 0, az], [bx, 0, bz], [ax, 0, bz], [0, 1, 0], S.water, 9, 0, 0, 0, 0, 0);
    }
    return m;
  }
  function buildDisc(S) {
    var m = new Mesh(), rings = 12, seg = 40, RR = 3.3;
    for (var r = 0; r < rings; r++) for (var s = 0; s < seg; s++) {
      var r0 = r / rings * RR, r1 = (r + 1) / rings * RR, a0 = s / seg * 2 * Math.PI, a1 = (s + 1) / seg * 2 * Math.PI;
      var p = function (rr, aa) { return [Math.cos(aa) * rr, 0, Math.sin(aa) * rr]; };
      m.tri(p(r0, a0), p(r1, a0), p(r1, a1), r0 / RR, r1 / RR, r1 / RR, 0, 0, 0, [0, 1, 0], S.water, 9, 0);
      m.tri(p(r0, a0), p(r1, a1), p(r0, a1), r0 / RR, r1 / RR, r0 / RR, 0, 0, 0, [0, 1, 0], S.water, 9, 0);
    }
    return m;
  }
  function buildStorm() {
    var m = new Mesh(), arms = 4;
    for (var a = 0; a < arms; a++) {
      var segs = 40;
      for (var s = 0; s < segs; s++) {
        var u0 = s / segs, u1 = (s + 1) / segs;
        var f = function (u, side) {
          var r = 0.5 + u * 3.3, ang = a * Math.PI * 2 / arms + u * 4.2, w = 0.17 + u * 0.62;
          var rr = r + side * w; return [Math.cos(ang) * rr, 0.9 + u * 0.35 + side * 0.04, Math.sin(ang) * rr];
        };
        var al0 = Math.pow(Math.sin(u0 * Math.PI), 0.7) * (1 - u0 * 0.6), al1 = Math.pow(Math.sin(u1 * Math.PI), 0.7) * (1 - u1 * 0.6);
        m.tri(f(u0, -1), f(u0, 1), f(u1, 1), al0 * 0.32, al0 * 0.32, al1 * 0.32, u0, u0, u1, [0, 1, 0], [1, 1, 1], a, 0);
        m.tri(f(u0, -1), f(u1, 1), f(u1, -1), al0 * 0.32, al1 * 0.32, al1 * 0.32, u0, u1, u1, [0, 1, 0], [1, 1, 1], a, 0);
      }
    }
    // eye wall ring
    for (var i = 0; i < 32; i++) {
      var p0 = i / 32 * 2 * Math.PI, p1 = (i + 1) / 32 * 2 * Math.PI, ri = 0.34, ro = 1.0; // dense eye wall; nothing inside ri: a clear eye
      var A = [Math.cos(p0) * ri, 1.0, Math.sin(p0) * ri], B = [Math.cos(p0) * ro, 1.15, Math.sin(p0) * ro], C = [Math.cos(p1) * ro, 1.15, Math.sin(p1) * ro], D = [Math.cos(p1) * ri, 1.0, Math.sin(p1) * ri];
      m.tri(A, B, C, 0.5, 0.0, 0.0, 0, 0, 0, [0, 1, 0], [1, 1, 1], 9, 0); m.tri(A, C, D, 0.5, 0.0, 0.5, 0, 0, 0, [0, 1, 0], [1, 1, 1], 9, 0);
    }
    return m;
  }
  function buildRain(ring) {
    var m = [], n = ring ? 3200 : 2600;
    for (var i = 0; i < n; i++) {
      var a = hash(i, 1) * 2 * Math.PI, r = ring ? 2.4 + hash(i, 2) * 1.3 : Math.sqrt(hash(i, 2)) * 4.2, x = Math.cos(a) * r, z = Math.sin(a) * r, sd = hash(i, 3);
      m.push(x, sd, z, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0); m.push(x - 0.08, sd, z - 0.03, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1);
    }
    return { d: m };
  }
  var ROLE_SPOTS = [
    { id: 'pac', lon: 175, lat: -14, c: [0.31, 0.82, 0.77] },
    { id: 'car', lon: -70, lat: 16, c: [0.96, 0.68, 0.33] },
    { id: 'ind', lon: 62, lat: -9, c: [0.39, 0.70, 0.93] },
    { id: 'sth', lon: 92, lat: 28, c: [0.96, 0.53, 0.70] },
    { id: 'nth', lon: 134, lat: -25, c: [0.72, 0.58, 0.96] }, // Australia (a donor and host for the Pacific)
    { id: 'mdb', lon: -4, lat: 6, c: [0.41, 0.83, 0.57] },
    { id: 'risk', lon: -3.5, lat: 40.5, c: [0.99, 0.51, 0.51] }, // over Spain, so the icon reads as Zurich (the reinsurers) once the beam rises
    { id: 'un', lon: -74, lat: 40.7, c: [0.98, 0.94, 0.54] }
  ];
  // Beams: thin shafts (with base rings) for every player; a thick shaft per player, drawn only for the player's own role.
  function buildBeams(thick, only, skip) {
    var m = new Mesh();
    ROLE_SPOTS.forEach(function (sp) {
      if (only && sp.id !== only) return;
      if (skip && skip.indexOf(sp.id) >= 0) return;
      var w = ll2w(sp.lon, sp.lat), x = w[0], z = w[1], r = thick ? 0.95 : 0.42, h = 24;
      for (var k = 0; k < 2; k++) {
        var dx = k ? r : 0, dz = k ? 0 : r;
        m.tri([x - dx, 0.2, z - dz], [x + dx, 0.2, z + dz], [x + dx, h, z + dz], 1, 1, 0, 0, 0, 0, [0, 0, 1], sp.c, 0, 0);
        m.tri([x - dx, 0.2, z - dz], [x + dx, h, z + dz], [x - dx, h, z - dz], 1, 0, 0, 0, 0, 0, [0, 0, 1], sp.c, 0, 0);
      }
      for (var i = 0; i < (thick ? 0 : 32); i++) {
        var a0 = i / 32 * 2 * Math.PI, a1 = (i + 1) / 32 * 2 * Math.PI, rr = [0.6, 1.9, 3.4], al = [0.12, 0.75, 0];
        for (var b = 0; b < 2; b++) {
          var P0 = [x + Math.cos(a0) * rr[b], 0.55, z + Math.sin(a0) * rr[b]], P1 = [x + Math.cos(a1) * rr[b], 0.55, z + Math.sin(a1) * rr[b]];
          var Q0 = [x + Math.cos(a0) * rr[b + 1], 0.55, z + Math.sin(a0) * rr[b + 1]], Q1 = [x + Math.cos(a1) * rr[b + 1], 0.55, z + Math.sin(a1) * rr[b + 1]];
          m.tri(P0, Q0, Q1, al[b], al[b + 1], al[b + 1], 0, 0, 0, [0, 1, 0], sp.c, 1, 0); m.tri(P0, Q1, P1, al[b], al[b + 1], al[b], 0, 0, 0, [0, 1, 0], sp.c, 1, 0);
        }
      }
    });
    return m;
  }
  function arcPts(a, b, n, bend) {
    var pts = [], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1];
    var cx = mx - dz * bend, cz = mz + dx * bend;
    for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cz + t * t * b[1]]); }
    return pts;
  }
  var LANES = [
    [[-74, 22], [-55, 32], [-30, 40], [-10, 45]],          // Caribbean → Europe
    [[-5, 36], [-35, 15], [-38, -15], [10, -38], [25, -38]], // Gibraltar → Cape of Good Hope
    [[45, 12], [60, 10], [80, 5], [97, 6]],                 // Gulf of Aden → Malacca
    [[120, 22], [135, 25], [160, 30], [190, 33], [225, 35]], // East Asia → across the Pacific
    [[30, -36], [55, -30], [90, -30], [113, -30]],           // Cape → Australia
    [[154, -28], [170, -23], [185, -17], [205, -12]]         // Australia → the Pacific islands
  ];
  function lanePts(L) {
    var pts = [];
    for (var i = 0; i < L.length - 1; i++) {
      var a = ll2w(L[i][0], L[i][1]), b = ll2w(L[i + 1][0], L[i + 1][1]);
      if (Math.abs(b[0] - a[0]) > TW / 2) b[0] += a[0] > b[0] ? TW : -TW; // keep the lane continuous across the date line
      for (var k = 0; k < 12; k++) pts.push([lerp(a[0], b[0], k / 12), lerp(a[1], b[1], k / 12)]);
    }
    var e = L[L.length - 1], w = ll2w(e[0], e[1]); if (Math.abs(w[0] - pts[pts.length - 1][0]) > TW / 2) w[0] += TW * Math.sign(pts[pts.length - 1][0] - w[0]); pts.push(w);
    return pts;
  }
  function buildLanes() {
    var m = new Mesh(), lanes = LANES.map(lanePts);
    lanes.forEach(function (pts) {
      for (var i = 0; i < pts.length - 1; i += 2) { // dashed
        var p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.09, nz = dx / l * 0.09;
        m.quad([p[0] - nx, 0.1, p[1] - nz], [p[0] + nx, 0.1, p[1] + nz], [q[0] + nx, 0.1, q[1] + nz], [q[0] - nx, 0.1, q[1] - nz], [0, 1, 0], [0.8, 0.9, 1], 0, 0, 0, 0, 0, 0);
      }
    });
    for (var k = 0; k < m.d.length; k += 13) m.d[k + 9] = 1;
    return { mesh: m, lanes: lanes };
  }
  var ROUTES = [[179.6, -7.0, 172.5, -15.0, 0.25], [179.6, -7.0, 174.8, -36.9, -0.2], [179.6, -7.0, 153.1, -27.5, 0.18]];
  function buildTrails() {
    var m = new Mesh(), routes = [];
    ROUTES.forEach(function (r) {
      var a = ll2w(r[0], r[1]), b = ll2w(r[2], r[3]), dx0 = b[0] - a[0], dz0 = b[1] - a[1], l0 = Math.hypot(dx0, dz0); var pts = arcPts([a[0] + dx0 / l0 * 2.4, a[1] + dz0 / l0 * 2.4], b, 80, r[4]); routes.push(pts);
      for (var i = 0; i < pts.length - 1; i += 2) {
        var p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.16, nz = dx / l * 0.16;
        m.quad([p[0] - nx, 0.12, p[1] - nz], [p[0] + nx, 0.12, p[1] + nz], [q[0] + nx, 0.12, q[1] + nz], [q[0] - nx, 0.12, q[1] - nz], [0, 1, 0], [1, 0.85, 0.55], 0, 0, 0, 0, 0, 0);
      }
    });
    // recolor alpha: use e=0.55
    for (var k = 0; k < m.d.length; k += 13) m.d[k + 9] = 0.55;
    return { mesh: m, routes: routes };
  }

  /* ---------- GL ---------- */
  var VS_MAIN = [
    'attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;attribute vec4 aM;',
    'uniform mat4 uVP;uniform float uT,uWind,uFxType,uFxAmt,uDmg,uRise;uniform vec3 uFxC,uStorm;',
    'varying vec3 vN,vC,vW;varying vec4 vM;varying float vS;',
    'void main(){vec3 p=aP;float k=aM.y;vS=0.0;float d=length(p.xz-uFxC.xy);float near=smoothstep(uFxC.z*1.4,uFxC.z*0.3,d);',
    ' if(uFxType>0.5&&uFxType<1.5&&uDmg>0.0){float dm=uDmg*near;',
 '  if(k>2.5&&k<4.5&&aM.z>50.0){float by=aM.z-100.0;float rel=p.y-by;float th=dm*1.4;vec2 dir=normalize(vec2(1.0,0.55));p.xz+=dir*sin(th)*rel;p.y=by+cos(th)*rel+0.01;}',
 '  if(k>5.5&&k<6.5&&aM.z>50.0){p+=vec3(0.55*dm,0.45*sin(3.1416*min(dm,1.0))-0.16*dm,0.3*dm);}}',
 ' if(k>2.5&&k<4.5){p.x+=sin(uT*1.3+aP.x*4.0+aP.z*3.0)*0.016*aM.w;p.z+=cos(uT*1.1+aP.z*4.0)*0.01*aM.w;}',
    ' if(k>10.5&&k<11.5){p.y+=0.018*sin(uT*2.1+aM.z)+uRise*near;p.x+=0.006*sin(uT*1.7+aM.z);',
    // typhoon: boats near the eye pitch and roll on the swell, then end up shoved along the track and heeled over
    '  if(uFxType>0.5&&uFxType<1.5){float h=max(aP.y+0.03,0.0);float a=uStorm.z*smoothstep(4.2,0.6,length(aP.xz-uStorm.xy));',
    '   p.y+=a*(0.07*sin(uT*5.3+aM.z*1.7)+0.03);p.xz+=a*vec2(sin(uT*4.1+aM.z),cos(uT*3.6+aM.z*1.3))*(0.05+h*1.4);',
    '   float dm=uDmg*near;vec2 dir=normalize(vec2(1.0,0.55));p.xz+=dir*dm*(0.45+h*1.6);p.y-=dm*h*0.25;}}',
    ' float hid=mod(aM.z,100.0);if(uDmg>0.0&&((uFxType>0.5&&uFxType<1.5)||(uFxType>2.5&&uFxType<3.5))&&((k>4.5&&k<6.5)||(k>12.5&&k<13.5))&&hid>19.5&&hid<40.0&&aM.z<50.0){',
    '  float tl=uDmg*near*(0.35+0.65*fract(hid*0.37));float hy=k>5.5?(k>12.5?0.4:1.0):aM.w;p.xz+=normalize(vec2(1.0,0.55))*tl*0.075*hy;p.y-=tl*0.012;}',
 ' if(k>2.5&&k<4.5){float s=uWind*near*aM.w*(1.0-uDmg*step(50.0,aM.z));p.x+=(sin(uT*7.0+p.x*9.0+p.z*5.0)*0.025+0.05)*s;p.z+=cos(uT*6.0+p.z*8.0)*0.02*s;}',
    ' if(k>6.5&&k<7.5&&uFxType>1.5&&uFxType<2.5){p.y-=aM.w*aM.z*0.7*uFxAmt*near;}',
    ' if(uFxType>4.5&&uFxType<5.5&&k>1.5&&k<6.5){vec2 q=p.xz-uFxC.xy;vec2 dir=normalize(vec2(0.75,0.66));vec2 pr=vec2(-dir.y,dir.x);float al=dot(q,dir),ac=dot(q,pr);',
    '  float w=smoothstep(1.6,0.7,abs(ac+0.3*sin(al*2.0)))*smoothstep(-1.2,-0.4,al)*smoothstep(3.6,2.4,al);float a=uFxAmt*w;vS=a;',
    '  float j=0.65+0.35*sin(aP.x*7.0+aP.z*5.0);p.xz+=dir*a*1.7*j;p.y-=a*max(p.y-0.04,0.0)*0.9;if(k>2.5)p.xz+=dir*a*0.8*max(p.y,0.0);}',
    ' vW=p;vN=aN;vC=aC;vM=aM;gl_Position=uVP*vec4(p,1.0);}'
  ].join('\n');
  var FS_MAIN = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif',
    'uniform vec3 uLight,uFog,uEye,uGlow,uDry,uFxC,uRole;uniform float uSeaGlow,uFogD,uAlpha,uGlowAmt,uFxType,uFxAmt,uFlash,uAmb,uT,uRise,uDark,uPay,uPayAll;',
    'varying vec3 vN,vC,vW;varying vec4 vM;varying float vS;',
    'void main(){vec3 n=normalize(vN);float l=max(dot(n,normalize(uLight)),0.0);vec3 c=vC;float k=vM.y;',
    ' if(vS>0.0)c=mix(c,vec3(0.40,0.28,0.17)*(0.85+0.3*fract(sin(dot(vW.xz,vec2(12.9,78.2)))*43758.5)),clamp(vS*1.3,0.0,1.0)*0.95);',
    ' float d=length(vW.xz-uFxC.xy);float inR=smoothstep(uFxC.z,uFxC.z*0.45,d);',
    ' if(uFxType>1.5&&uFxType<2.5){float a=uFxAmt*inR;',
    '  if((k>0.5&&k<3.5)||(k>6.5&&k<7.5)){float g=dot(c,vec3(0.33));c=mix(c,uDry*(0.75+0.5*g),a*0.85);}',
    '  if(k>7.5&&k<8.5){if(vM.x>1.0-0.92*a)discard;}}',
    ' float nr=smoothstep(uFxC.z*1.4,uFxC.z*0.3,d);',
    ' if(uRise>0.0&&uFxType>2.5&&uFxType<4.5&&k>0.5&&k<7.5){float fl=smoothstep(uRise+0.015,uRise-0.03,vW.y)*nr;c=mix(c,vec3(0.14,0.48,0.72),fl*0.72);}',
    ' float hid=mod(vM.z,100.0);float miss=0.0;if(uPay>0.0&&((k>4.5&&k<6.5)||(k>12.5&&k<13.5))&&hid>19.5&&hid<40.0){miss=uPayAll>0.5?1.0:step(0.68,fract(hid*0.618));if(miss>0.5){float g=dot(c,vec3(0.3,0.59,0.11));c=mix(c,vec3(g*0.72),uPay*0.9);}}',
    ' vec3 col=c*(uAmb+0.85*l);',
    ' float e=vM.x;if(n.y>0.9){if(k>0.5&&k<2.5){float rl=uRole.z>0.0?smoothstep(uRole.z,uRole.z*0.55,length(vW.xz-uRole.xy)):0.0;float gw=max(step(0.1,fract(k)),rl);',
    '  col*=1.0-0.24*smoothstep(0.62,1.0,e)*(1.0-gw*0.5);col+=uGlow*uGlowAmt*smoothstep(0.84,1.0,e)*0.9*gw+uGlow*0.05*rl;}',
    '  else if(k<0.5)col+=uGlow*uGlowAmt*smoothstep(0.9,1.0,e)*0.12*uSeaGlow;}',
    ' if(k>12.5&&k<13.5){float dk=clamp(max(uDark*nr,miss*uPay),0.0,1.0);float fk=step(0.5,fract(sin(vM.z*91.7+floor(uT*10.0))*43758.5));if(dk>0.03&&dk<0.97)dk=mix(dk,fk,0.6);col=mix(vec3(1.0,0.8,0.45)*1.3,vec3(0.07,0.08,0.11),dk);}',
    ' if(k>7.5&&k<8.5)col=c*0.9+uGlow*0.15*uGlowAmt;',
    ' vec3 v=normalize(uEye-vW);float fr=pow(1.0-max(dot(n,v),0.0),3.0);col+=uGlow*fr*uGlowAmt*0.25;',
    ' col+=vec3(0.75,0.8,1.0)*uFlash*0.35*(0.4+l);',
    ' float dist=length(uEye-vW);float f=1.0-exp(-pow(dist*uFogD,1.5));col=mix(col,uFog,clamp(f,0.0,1.0));',
    ' gl_FragColor=vec4(col,uAlpha);}'
  ].join('\n');
  var VS_WATER = [
    'attribute vec3 aP;attribute vec4 aM;uniform mat4 uVP;uniform float uT,uRise,uChop;uniform vec3 uOff,uFxC;',
    'varying vec3 vW,vN;varying float vR;',
    'void main(){vec3 p=aP+uOff;float d=length(p.xz-uFxC.xy);float ch=uChop*smoothstep(uFxC.z*1.5,0.0,d);',
    ' float a1=p.x*0.9+uT*1.2,a2=p.z*1.1-uT*0.9,a3=(p.x+p.z)*3.0+uT*4.0;float amp=0.035+ch*0.06;',
    ' p.y+=uRise+amp*sin(a1)+0.03*sin(a2)+ch*0.05*sin(a3);',
    ' vN=normalize(vec3(-amp*0.9*cos(a1)-ch*0.15*cos(a3),1.0,-0.033*cos(a2)-ch*0.15*cos(a3)));vW=p;vR=aM.x;gl_Position=uVP*vec4(p,1.0);}'
  ].join('\n');
  var FS_WATER = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif',
    'uniform vec3 uWater,uSky,uEye,uLight,uFog,uGlow;uniform float uA,uFogD,uDisc,uFlash,uGlowAmt,uSpec,uT;',
    'varying vec3 vW,vN;varying float vR;',
    'void main(){vec3 n=normalize(vN);vec3 v=normalize(uEye-vW);float fr=pow(1.0-max(dot(n,v),0.0),2.5);',
    ' vec3 L=normalize(uLight);float sp=pow(max(dot(reflect(-L,n),v),0.0),60.0);',
    ' vec3 col=mix(uWater,uSky,fr*0.55)+sp*uSpec+uFlash*0.25;',
    ' float zf=clamp(uFogD*35.0,0.0,1.0);float sh=sin(vW.x*4.0+uT*0.6+sin(vW.z*2.6+uT*0.4))*sin(vW.z*3.6-uT*0.5+sin(vW.x*2.2));',
    ' float big=sin(vW.x*0.13+uT*0.22+sin(vW.z*0.09))*sin(vW.z*0.17-uT*0.17);col+=uSky*(0.06*sh*zf+0.022*big)+vec3(0.85,0.95,1.0)*pow(max(sh,0.0),10.0)*0.22*zf;',
    ' float a=uA+fr*0.25;if(uDisc>0.5){a*=1.0-smoothstep(0.7,1.0,vR);col+=uGlow*uGlowAmt*0.25*smoothstep(0.55,0.7,vR)*(1.0-smoothstep(0.7,0.85,vR));}',
    ' float dist=length(uEye-vW);float f=1.0-exp(-pow(dist*uFogD,1.5));col=mix(col,uFog,clamp(f,0.0,1.0));',
    ' gl_FragColor=vec4(col,a);}'
  ].join('\n');
  var VS_FX = [
    'attribute vec3 aP;attribute vec3 aC;attribute vec4 aM;uniform mat4 uVP;uniform float uT,uSpin,uScale,uMode;uniform vec3 uPos;',
    'varying vec3 vC;varying float vA;varying vec3 vW;',
    'void main(){vec3 p=aP;float va=aM.x;',
    ' if((uMode>0.5&&uMode<1.5)||(uMode>3.5&&uMode<4.5)){float r=length(p.xz);float ang=uT*uSpin+0.25*sin(uT*0.8)*r;float cs=cos(ang),sn=sin(ang);p.xz=vec2(cs*p.x-sn*p.z,sn*p.x+cs*p.z);p*=uScale;p+=uPos;}',
    ' if(uMode>3.5&&uMode<4.5){p.y=0.09;p.x+=0.55;p.z+=0.4;}',
    ' if(uMode>2.5&&uMode<3.5){va*=0.6+0.4*sin(uT*1.4+p.x*2.3+p.z*1.7);}',
    ' if(uMode>1.5&&uMode<2.5){float y=1.4-fract(p.y+uT*1.6)*1.6;p=vec3(p.x*uScale,y,p.z*uScale)+vec3(uPos.x,0.0,uPos.z)+vec3(-0.16*aM.w,-0.34*aM.w,-0.05*aM.w);}',
    ' vC=aC;vA=va;vW=p;gl_Position=uVP*vec4(p,1.0);}'
  ].join('\n');
  var FS_FX = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif',
    'uniform vec3 uTint,uEye,uFog;uniform float uA,uFogD,uUseTint;varying vec3 vC;varying float vA;varying vec3 vW;',
    'void main(){vec3 c=uUseTint>0.5?uTint:vC;float dist=length(uEye-vW);float f=1.0-exp(-pow(dist*uFogD*0.6,1.5));gl_FragColor=vec4(c,vA*uA*(1.0-f*0.8));}'
  ].join('\n');

  function sh(gl, type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function prog(gl, vs, fs) {
    var p = gl.createProgram(); gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, a = {}, i, nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (i = 0; i < nu; i++) { var iu = gl.getActiveUniform(p, i); u[iu.name] = gl.getUniformLocation(p, iu.name); }
    for (i = 0; i < na; i++) { var ia = gl.getActiveAttrib(p, i); a[ia.name] = gl.getAttribLocation(p, ia.name); }
    return { p: p, u: u, a: a };
  }
  function buf(gl, d, dyn) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d instanceof Float32Array ? d : new Float32Array(d), dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return { b: b, n: d.length / 13 }; }
  function bind(gl, P, B) {
    gl.bindBuffer(gl.ARRAY_BUFFER, B.b);
    var st = 52, map = { aP: 0, aN: 12, aC: 24, aM: 36 }, sz = { aP: 3, aN: 3, aC: 3, aM: 4 };
    for (var k in map) if (P.a[k] !== undefined && P.a[k] >= 0) { gl.enableVertexAttribArray(P.a[k]); gl.vertexAttribPointer(P.a[k], sz[k], gl.FLOAT, false, st, map[k]); }
  }
  function unbind(gl, P) { for (var k in P.a) gl.disableVertexAttribArray(P.a[k]); }
  function set(gl, P, name, v) {
    var l = P.u[name]; if (l == null) return;
    if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v.length === 2) gl.uniform2fv(l, v);
  }
  function persp(fy, asp, n, f) { var t = 1 / Math.tan(fy / 2), nf = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; }
  function look(e, c, u) {
    var z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm([u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
  }
  function mul(a, b) { var o = new Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }

  /* ---------- recorded clips: keyframe tracks, not video ---------- */
  var OVERVIEW = { x: 0, z: 9, dist: 220, pitch: 40, yaw: 0 }, OVERVIEW_FIT = 268; // dist is refit to the screen's aspect on resize
  var CLIPS = [
    { id: 'typhoon', site: 'fiji', label: 'Typhoon', where: 'Fiji · Pacific Islands', dur: 9, cam: { dist: 15, pitch: 36, yaw: -28 }, fx: 1, rad: 4.2,
      status: [[0, 'A monster storm is heading for the islands', 'Category 5 tropical cyclone'], [0.38, 'Roofs torn off, trees flattened', 'Category 5 winds: above 250 km/h'], [0.58, 'Wind speed crosses the pre-arranged payout line', 'Parametric trigger crossed'], [0.76, 'Pre-arranged insurance and financing pays out: cash on phones in 72 hours', 'Pre-arranged payout from the regional risk pool']] },
    { id: 'drought', site: 'madagascar', label: 'Drought · harvest halved', where: 'Madagascar · AIS region', dur: 8, cam: { dist: 13, pitch: 42, yaw: 22 }, fx: 2, rad: 3.4,
      status: [[0, 'The rains fail for a second season', 'Slow-onset drought'], [0.45, 'The lake shrinks and half the harvest is lost', 'Crop and water loss'], [0.7, 'The insurance didn’t pay out, but homes and fields were still wiped out', 'Basis risk: the rain index missed the real damage']] },
    { id: 'sea', site: 'maldives', label: 'Flood', where: 'Maldives · AIS', dur: 8, cam: { dist: 12, pitch: 33, yaw: -12, ox: -0.17, oz: 0.8 }, fx: 3, rad: 3.4,
      status: [[0, 'Heavy rain and a king tide push the water inland', 'Coastal and pluvial flooding'], [0.45, 'Water fills homes up to the windows', 'Flood damage to housing'], [0.72, 'No pre-arranged cover here: the government borrows again to rebuild', 'Emergency borrowing · debt keeps rising']] },
    { id: 'landslide', site: 'fiji', label: 'Landslide', where: 'Fiji · Pacific Islands', dur: 8, cam: { dist: 13, pitch: 40, yaw: -40 }, fx: 5, rad: 3.2,
      status: [[0, 'Weeks of rain soak the hillside', 'Extreme rainfall'], [0.35, 'The hill gives way onto the road and the homes below', 'Rainfall-triggered landslide'], [0.72, 'The insurance didn’t pay out, but homes on the slope were still destroyed', 'Basis risk: the rainfall index missed the local damage']] },
    { id: 'move', site: 'tuvalu', label: 'Displacement', where: 'Tuvalu → Fiji · New Zealand · Australia', dur: 12, cam: { dist: 32, pitch: 48, yaw: -8, ox: -6, oz: 3.4 }, fx: 4, rad: 3.4,
      status: [[0, 'Seawater washes over the island at high tide', 'Overwash and king-tide flooding'], [0.2, 'The health centre and the airstrip go under at high tide', 'Critical facilities inundated'], [0.4, 'The wells turn salty and fresh water runs short', 'Saltwater intrusion'], [0.6, 'Families start to relocate', 'Climate-related relocation'], [0.8, 'Money has to follow people to their new homes', 'Portable registries and mobility clauses']] }
  ];
  var FLY = 3.2, HOLD = 3;
  var MINI = [{ lon: 140, lat: 14, scale: 2.4, ph: 0 }, { lon: -52, lat: 17, scale: 1.9, ph: 2.1 }, { lon: 172, lat: -21, scale: 1.4, ph: 4.2 }, { lon: 56, lat: -18, scale: 1.2, ph: 1.3 }]; // mini typhoons on the world view: western Pacific, east of the Caribbean, near Fiji, east of Madagascar
  function siteCam(c) { var s = SITES[c.site]; var w = ll2w(s.lon, s.lat); return { x: w[0] + (c.cam.ox || 0), z: w[1] + (c.cam.oz || 0), dist: c.cam.dist, pitch: c.cam.pitch, yaw: c.cam.yaw }; }
  function camLerp(a, b, t) { t = ease(t); return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), t)), pitch: lerp(a.pitch, b.pitch, t), yaw: lerp(a.yaw, b.yaw, t) }; }
  function timeline(sel) {
    var list = sel === 'tour' ? CLIPS : CLIPS.filter(function (c) { return c.id === sel; });
    var segs = [], t = 0, prev = OVERVIEW;
    if (sel === 'tour') { segs.push({ t0: t, t1: t + HOLD, type: 'hold', cam: OVERVIEW }); t += HOLD; }
    list.forEach(function (c) {
      var sc = siteCam(c);
      segs.push({ t0: t, t1: t + FLY, type: 'fly', from: prev, to: sc, clip: c }); t += FLY;
      segs.push({ t0: t, t1: t + c.dur, type: 'clip', cam: sc, clip: c }); t += c.dur;
      prev = sc;
    });
    segs.push({ t0: t, t1: t + FLY, type: 'fly', from: prev, to: OVERVIEW }); t += FLY;
    return { segs: segs, len: t };
  }

  function create(canvas, opts) {
    opts = opts || {};
    var S = STYLES[opts.style] || STYLES.glass;
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false });
    if (!gl) { if (opts.onStatus) opts.onStatus({ label: 'WebGL unavailable', where: '', status: '' }); return { destroy: function () {}, setClip: function () {}, renderAt: function () {}, pause: function () {}, resume: function () {}, timeline: function () { return { segs: [], len: 1 }; }, spots: function () { return []; } }; }
    var PM = prog(gl, VS_MAIN, FS_MAIN), PW = prog(gl, VS_WATER, FS_WATER), PF = prog(gl, VS_FX, FS_FX);
    var world = buildWorld(S);
    var B = {
      land: buf(gl, world.land.d), sea: buf(gl, world.sea.d), bottom: buf(gl, world.bottom.d),
      water: buf(gl, buildWater(S).d), disc: buf(gl, buildDisc(S).d), storm: buf(gl, buildStorm().d),
      rain: buf(gl, buildRain().d), rainRing: buf(gl, buildRain(true).d), beams: buf(gl, buildBeams(false).d), foam: buf(gl, world.foam.d), wake: buf(gl, world.wake.d)
    };
    var trails = buildTrails(); B.trails = buf(gl, trails.mesh.d);
    var thickBeam = {}; ROLE_SPOTS.forEach(function (sp) { thickBeam[sp.id] = buf(gl, buildBeams(true, sp.id).d); });
    var roleId = null;
    var lanes = buildLanes(); B.lanes = buf(gl, lanes.mesh.d);
    var SHIPMAX = 13 * 4000, shipBuf = buf(gl, new Float32Array(SHIPMAX), true), shipN = 0;
    // Cargo ships: two per lane, sailing slowly; hull, white bridge and stacked containers.
    function buildShips(t) {
      var m = new Mesh(), CON = [[0.85, 0.35, 0.3], [0.3, 0.55, 0.8], [0.9, 0.7, 0.3]];
      lanes.lanes.forEach(function (pts, li) {
        for (var b = 0; b < 2; b++) {
          var ph = (t * 0.004 + b * 0.5 + li * 0.17) % 1, f = ph * (pts.length - 1), i = Math.floor(f), fr = f - i, p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)];
          var x = lerp(p[0], q[0], fr), z = lerp(p[1], q[1], fr), ang = Math.atan2(q[1] - p[1], q[0] - p[0]), ca = Math.cos(ang), sa = Math.sin(ang);
          var at = function (u, v) { u *= 1.5; v *= 1.5; return [x + ca * u - sa * v, z + sa * u + ca * v]; };
          var hull = function (u0, u1, v, y0, y1, col) { var A = at(u0, -v), B2 = at(u1, -v), C2 = at(u1, v), D2 = at(u0, v);
            m.quad([A[0], y1, A[1]], [B2[0], y1, B2[1]], [C2[0], y1, C2[1]], [D2[0], y1, D2[1]], [0, 1, 0], col, 11, li * 3 + b, 0, 0, 0, 0);
            [[A, B2], [B2, C2], [C2, D2], [D2, A]].forEach(function (e) { m.triAuto([e[0][0], y1, e[0][1]], [e[1][0], y1, e[1][1]], [e[1][0], y0, e[1][1]], [x, (y0 + y1) / 2, z], shade(col, 0.8), 11, li * 3 + b); m.triAuto([e[0][0], y1, e[0][1]], [e[1][0], y0, e[1][1]], [e[0][0], y0, e[0][1]], [x, (y0 + y1) / 2, z], shade(col, 0.8), 11, li * 3 + b); }); };
          taperHull(m, function (u, v) { var q = at(u + 0.02, v); return q; }, 0.6, 0.16, -0.02, 0.12, [0.22, 0.25, 0.3], 11, li * 3 + b);
          hull(-0.48, -0.32, 0.12, 0.12, 0.34, [0.92, 0.92, 0.9]);
          for (var c = 0; c < 3; c++) hull(-0.25 + c * 0.24, -0.04 + c * 0.24, 0.13, 0.12, 0.24, CON[(c + li + b) % 3]);
        }
      });
      var arr = new Float32Array(m.d), nn = Math.min(arr.length, SHIPMAX); gl.bindBuffer(gl.ARRAY_BUFFER, shipBuf.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr.subarray(0, nn)); shipN = nn / 13;
    }
    var BOATMAX = 13 * 6000, boatBuf = buf(gl, new Float32Array(BOATMAX), true), boatN = 0;
    var shiftPx = 0, shiftCur = 0, paused = !!opts.paused, lastVP = null, lastBeamA = 0, lastSt = null, role = [0, 0, 0]; var tl = timeline(opts.clip || 'tour'), t0 = performance.now(), raf = 0, lastKey = '', dead = false, speed = opts.speed || 1, clock = 0, last = performance.now();
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.5), w = canvas.clientWidth || 800, h = canvas.clientHeight || 500;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      gl.viewport(0, 0, canvas.width, canvas.height);
      OVERVIEW.dist = clamp(OVERVIEW_FIT / (w / h), 130, 230); // the world map fills the screen width at any aspect
    }
    function state(t) {
      t = t % tl.len;
      var sg = tl.segs.find(function (s) { return t >= s.t0 && t < s.t1; }) || tl.segs[0], u = (t - sg.t0) / (sg.t1 - sg.t0);
      var st = { cam: sg.cam, fx: 0, amt: 0, wind: 0, rise: 0, storm: null, flash: 0, boats: 0, clip: null, status: '', u: u, seg: sg.type };
      if (sg.type === 'fly') st.cam = camLerp(sg.from, sg.to, u);
      if (sg.type === 'fly' && sg.clip) st.clip = sg.clip;
      if (sg.type === 'clip') {
        var c = sg.clip, s = SITES[c.site]; st.clip = c; st.fx = c.fx; st.cx = s.x; st.cz = s.z; st.rad = c.rad;
        c.status.forEach(function (p) { if (u >= p[0]) { st.status = p[1]; st.term = p[2]; } });
        if (c.fx === 1) {
          st.wind = ease(u / 0.22) * ease((1 - u) / 0.12); st.amt = st.wind; st.dmg = ease((u - 0.34) / 0.22); st.dark = st.dmg; st.pay = ease((u - 0.76) / 0.06);
          st.storm = [s.x + lerp(-6.5, 6.5, u), 0, s.z + lerp(-3.6, 3.0, u)];
          if (S.flashes) { var fl = hash(Math.floor(t * 7), 5); st.flash = fl > 0.93 ? (fl - 0.93) * 12 * st.wind : 0; }
        } else if (c.fx === 2) { st.amt = ease(u / 0.7); st.pay = ease((u - 0.7) / 0.06); st.payAll = 1; }
        else if (c.fx === 3) { st.rise = 0.02 + 0.19 * ease(u / 0.75); st.amt = 1; st.dmg = ease((u - 0.35) / 0.35); st.dark = ease((u - 0.3) / 0.25); st.pay = ease((u - 0.72) / 0.06); st.payAll = 1; }
        else if (c.fx === 4) { st.rise = 0.02 + 0.24 * ease(u / 0.25); st.boats = Math.max(0, (u - 0.25) / 0.75); st.amt = 1; st.dark = ease((u - 0.15) / 0.2); } // 3 s of sea rise, then the boats
        else if (c.fx === 5) { st.amt = ease((u - 0.3) / 0.4); st.rain = ease(u / 0.15) * (1 - 0.7 * ease((u - 0.65) / 0.3)); st.rainAt = [s.x, 0, s.z]; st.dark = st.amt; st.pay = ease((u - 0.72) / 0.06); st.payAll = 1; }
      }
      return st;
    }
    function frame() {
      if (dead || paused) return;
      raf = requestAnimationFrame(frame);
      var now = performance.now(); clock += Math.min(now - last, 100) / 1000 * speed; last = now;
      var t = (opts.startAt || 0) + clock, st = state(t);
      var key = st.clip ? st.clip.id + '|' + st.status : 'overview';
      if (key !== lastKey && opts.onStatus) { lastKey = key; opts.onStatus(st.clip ? { label: st.clip.label, where: st.clip.where, status: st.status || 'Flying in…', term: st.term || '', id: st.clip.id } : { label: 'World view', where: '8 player groups', status: 'Light beams mark each player group', term: '', id: 'overview' }); }
      draw(st, t);
    }
    function draw(st, t) {
      resize();
      var c = st.cam, asp0 = canvas.width / canvas.height;
      if (asp0 < 1 && canvas.clientWidth <= 640 && c.dist < OVERVIEW.dist) c = { x: c.x, z: c.z, pitch: Math.min(54, c.pitch + 28 * (1 - asp0)), yaw: c.yaw, dist: Math.min(OVERVIEW.dist, c.dist * Math.min(2.2, Math.pow(1 / asp0, 0.9))) }; // portrait (phones): look down more and step back so the whole disaster fits the width
      var P = c.pitch * D2R, Y = c.yaw * D2R;
      var tgt = [c.x, 0, c.z], eye = [c.x + c.dist * Math.cos(P) * Math.sin(Y), c.dist * Math.sin(P), c.z + c.dist * Math.cos(P) * Math.cos(Y)];
      var asp = canvas.width / canvas.height, vp = mul(persp(34 * D2R, asp, Math.max(0.05, c.dist * 0.02), c.dist * 6 + 60), look(eye, tgt, [0, 1, 0]));
      shiftCur = Math.abs(shiftPx - shiftCur) < 0.5 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? shiftPx : shiftCur + (shiftPx - shiftCur) * 0.08; // glide to a new lift
      if (shiftCur) { var ty = 2 * shiftCur / Math.max(1, canvas.clientHeight); for (var k = 0; k < 4; k++) vp[k * 4 + 1] += ty * vp[k * 4 + 3]; } // lift the whole picture (and the beam spots) by shiftPx
      lastVP = vp; lastSt = st; lastBeamA = clamp((c.dist - 22) / 50, 0, 1);
      var fogD = S.fogK / Math.max(c.dist, 4), fogC = S.haze ? mix3(S.bg, S.haze, 0.32) : S.bg;
      var fxc = st.fx ? [st.cx, st.cz, st.rad] : [9999, 9999, 1];
      gl.clearColor(S.bg[0], S.bg[1], S.bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.useProgram(PM.p);
      var um = { uVP: vp, uT: t, uDmg: st.dmg || 0, uWind: st.wind, uFxType: st.fx, uFxAmt: st.amt, uFxC: fxc, uLight: S.light, uFog: fogC, uEye: eye, uGlow: S.glow, uDry: S.dry, uFogD: fogD, uGlowAmt: S.glowAmt, uFlash: st.flash, uAmb: S.amb + st.flash * 0.3, uAlpha: 1, uRise: st.rise, uDark: st.dark || 0, uPay: st.pay || 0, uPayAll: st.payAll || 0, uRole: role, uStorm: st.storm ? [st.storm[0], st.storm[2], st.wind] : [0, 0, 0], uSeaGlow: clamp((c.dist - 10) / 60, 0.08, 1) };
      for (var k in um) set(gl, PM, k, um[k]);
      [B.bottom, B.sea].forEach(function (b) { bind(gl, PM, b); gl.drawArrays(gl.TRIANGLES, 0, b.n); });
      if (S.landA < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      set(gl, PM, 'uAlpha', S.landA);
      bind(gl, PM, B.land); gl.drawArrays(gl.TRIANGLES, 0, B.land.n);
      // boats
      if (c.dist > 30 && !st.fx) { buildShips(t); bind(gl, PM, shipBuf); set(gl, PM, 'uAlpha', 1); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, shipN); if (S.landA < 1) gl.enable(gl.BLEND); }
      if (st.boats > 0) { buildBoats(st.boats); bind(gl, PM, boatBuf); set(gl, PM, 'uAlpha', 1); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, boatN); }
      unbind(gl, PM);
      // water
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(PW.p);
      var uw = { uVP: vp, uT: t, uRise: 0, uChop: st.fx === 1 ? st.wind : 0, uOff: [0, 0, 0], uFxC: fxc, uWater: S.water, uSky: S.sky, uEye: eye, uLight: S.light, uFog: fogC, uGlow: S.glow, uA: S.waterA, uFogD: fogD, uDisc: 0, uFlash: st.flash, uGlowAmt: S.glowAmt, uSpec: S.spec };
      for (k in uw) set(gl, PW, k, uw[k]);
      bind(gl, PW, B.water); gl.drawArrays(gl.TRIANGLES, 0, B.water.n);
      if (st.rise > 0) {
        set(gl, PW, 'uRise', st.rise); set(gl, PW, 'uOff', [st.cx, 0, st.cz]); set(gl, PW, 'uDisc', 1); set(gl, PW, 'uA', st.fx === 3 ? 0.42 : Math.min(0.85, S.waterA + 0.15));
        bind(gl, PW, B.disc); gl.drawArrays(gl.TRIANGLES, 0, B.disc.n);
      }
      unbind(gl, PW);
      // fx: beams, trails, storm, rain
      gl.useProgram(PF.p); gl.disable(gl.CULL_FACE);
      var uf = { uVP: vp, uT: t, uEye: eye, uFog: fogC, uFogD: fogD, uMode: 0, uUseTint: 0, uSpin: 0, uScale: 1, uPos: [0, 0, 0], uA: 1, uTint: [1, 1, 1] };
      for (k in uf) set(gl, PF, k, uf[k]);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE); set(gl, PF, 'uMode', 3); set(gl, PF, 'uA', c.dist > 60 ? 0.32 : 0.8); bind(gl, PF, B.foam); gl.drawArrays(gl.TRIANGLES, 0, B.foam.n); set(gl, PF, 'uMode', 0);
      if (c.dist < 70) { set(gl, PF, 'uA', (0.35 + 0.12 * Math.sin(t * 2.1)) * (1 - (st.fx === 1 ? st.wind : 0))); bind(gl, PF, B.wake); gl.drawArrays(gl.TRIANGLES, 0, B.wake.n); } // wakes vanish in the storm's chop
      if (c.dist > 30) { set(gl, PF, 'uA', 0.16 * clamp((c.dist - 30) / 40, 0, 1)); bind(gl, PF, B.lanes); gl.drawArrays(gl.TRIANGLES, 0, B.lanes.n); }
      var beamA = clamp((c.dist - 22) / 50, 0, 1) * (0.7 + 0.2 * Math.sin(t * 2.2));
      if (beamA > 0.01) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); set(gl, PF, 'uA', beamA * (S.stormAdd ? 0.7 : 0.5)); bind(gl, PF, B.beams); gl.drawArrays(gl.TRIANGLES, 0, B.beams.n); if (roleId && thickBeam[roleId]) { bind(gl, PF, thickBeam[roleId]); gl.drawArrays(gl.TRIANGLES, 0, thickBeam[roleId].n); } }
      if (st.boats > 0 || (st.clip && st.clip.id === 'move')) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); set(gl, PF, 'uA', 0.9); set(gl, PF, 'uUseTint', 1); set(gl, PF, 'uTint', S.boat); bind(gl, PF, B.trails); gl.drawArrays(gl.TRIANGLES, 0, B.trails.n); set(gl, PF, 'uUseTint', 0); }
      if (st.storm) {
        var sa = st.wind;
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); set(gl, PF, 'uMode', 4); set(gl, PF, 'uSpin', -2.2); set(gl, PF, 'uScale', 1.15); set(gl, PF, 'uPos', st.storm); set(gl, PF, 'uUseTint', 1); set(gl, PF, 'uTint', [0.0, 0.03, 0.07]);
        set(gl, PF, 'uA', sa * 1.1); bind(gl, PF, B.storm); gl.drawArrays(gl.TRIANGLES, 0, B.storm.n);
        set(gl, PF, 'uMode', 1); set(gl, PF, 'uSpin', -2.2); set(gl, PF, 'uScale', 1.15); set(gl, PF, 'uPos', st.storm); set(gl, PF, 'uUseTint', 1); set(gl, PF, 'uTint', S.storm);
        if (S.stormAdd) gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        set(gl, PF, 'uA', sa * (S.stormAdd ? 1.7 : 2.7)); bind(gl, PF, B.storm); gl.drawArrays(gl.TRIANGLES, 0, B.storm.n);
        set(gl, PF, 'uMode', 2); set(gl, PF, 'uScale', 1.4); set(gl, PF, 'uA', sa * S.rainA); set(gl, PF, 'uTint', [0.75, 0.85, 0.95]); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        bind(gl, PF, B.rain); gl.drawArrays(gl.LINES, 0, B.rain.n);
        set(gl, PF, 'uScale', 1.15); set(gl, PF, 'uA', sa * S.rainA * 1.1); bind(gl, PF, B.rainRing); gl.drawArrays(gl.LINES, 0, B.rainRing.n);
        set(gl, PF, 'uMode', 0); set(gl, PF, 'uUseTint', 0);
      }
      if (st.rain > 0) {
        set(gl, PF, 'uMode', 2); set(gl, PF, 'uScale', 1.2); set(gl, PF, 'uPos', st.rainAt); set(gl, PF, 'uUseTint', 1); set(gl, PF, 'uTint', [0.75, 0.85, 0.95]);
        set(gl, PF, 'uA', st.rain * S.rainA * 1.2); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); bind(gl, PF, B.rain); gl.drawArrays(gl.LINES, 0, B.rain.n);
        set(gl, PF, 'uMode', 0); set(gl, PF, 'uUseTint', 0);
      }
      var miniA = opts.miniStorm && !st.fx ? clamp((c.dist - 50) / 50, 0, 1) : 0;
      if (miniA > 0.01) {
        set(gl, PF, 'uMode', 1); set(gl, PF, 'uSpin', -1.6); set(gl, PF, 'uUseTint', 1); set(gl, PF, 'uTint', S.storm);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); set(gl, PF, 'uA', miniA * 2.2); bind(gl, PF, B.storm);
        MINI.forEach(function (ms) {
          var mp = ll2w(ms.lon + 6 * Math.sin(t * 0.05 + ms.ph), ms.lat + 2 * Math.cos(t * 0.04 + ms.ph));
          set(gl, PF, 'uScale', ms.scale); set(gl, PF, 'uPos', [mp[0], 0.5, mp[1]]); gl.drawArrays(gl.TRIANGLES, 0, B.storm.n);
        });
        set(gl, PF, 'uMode', 0); set(gl, PF, 'uUseTint', 0);
      }
      unbind(gl, PF);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    function buildBoats(u) {
      var m = new Mesh(), n = 0;
      trails.routes.forEach(function (pts, ri) {
        for (var b = 0; b < 5; b++) {
          var ph = (u * 1.3 - b * 0.16 - ri * 0.05); if (ph < 0 || ph > 1) continue;
          var f = ph * (pts.length - 1), i = Math.floor(f), fr = f - i, p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)];
          var x = lerp(p[0], q[0], fr), z = lerp(p[1], q[1], fr), s = 6.5, ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
          boatShape(m, x, z, s, ang, S, ri * 13 + b * 5);
          n++;
        }
      });
      var arr = new Float32Array(m.d), nn = Math.min(arr.length, BOATMAX); gl.bindBuffer(gl.ARRAY_BUFFER, boatBuf.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr.subarray(0, nn)); boatN = nn / 13;
    }
    if (!opts.paused) frame();
    return {
      destroy: function () { dead = true; cancelAnimationFrame(raf); var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); },
      setClip: function (id) { tl = timeline(id || 'tour'); clock = 0; lastKey = ''; },
      /* Move the rendered picture up by px CSS pixels (spots() follow), e.g. to clear a panel at the bottom. */
      setShift: function (px) { shiftPx = px || 0; },
      renderAt: function (t, animT) { draw(state(t), animT == null ? t : animT); },
      pause: function () { paused = true; if (raf) cancelAnimationFrame(raf); raf = 0; },
      /* Screen position (CSS px) of each player beam at height h (default: its base) in the last drawn frame; a = beam opacity. */
      spots: function (h) {
        if (!lastVP) return [];
        var W = canvas.clientWidth, H = canvas.clientHeight, m = lastVP;
        return ROLE_SPOTS.map(function (sp) {
          var w = ll2w(sp.lon, sp.lat), x = w[0], y = h || 0.3, z = w[1];
          var cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
          var on = cw > 0.01;
          return { id: sp.id, x: on ? (cx / cw + 1) / 2 * W : -1, y: on ? (1 - cy / cw) / 2 * H : -1, a: on ? lastBeamA : 0 };
        });
      },
      /* Pick a role: its land glows cyan. id from ROLE_SPOTS, or null. */
      /** Hide the beams of these role ids (quick game: roles merged into another seat). */
      hideBeams: function (ids) { B.beams = buf(gl, buildBeams(false, null, ids || []).d); },
      setRole: function (id) { var sp = ROLE_SPOTS.find(function (r) { return r.id === id; }); roleId = sp ? id : null; if (!sp) { role = [0, 0, 0]; return; } var w = ll2w(sp.lon, sp.lat); role = [w[0], w[1], 7]; },
      /* While a clip shows its payout: screen positions of the site's homes; paid = the payout reached it (same rule as the shader). */
      homes: function () {
        var st = lastSt; if (!lastVP || !st || !st.clip || !(st.pay > 0)) return [];
        var Wc = canvas.clientWidth, Hc = canvas.clientHeight, m = lastVP, list = SITES[st.clip.site].houses || [];
        return list.map(function (h) {
          var x = h[0], y = h[1] + 0.12, z = h[2], cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
          var fr = h[3] * 0.618 - Math.floor(h[3] * 0.618);
          return { x: (cx / cw + 1) / 2 * Wc, y: (1 - cy / cw) / 2 * Hc, paid: !st.payAll && fr < 0.68, a: st.pay, on: cw > 0.01 };
        }).filter(function (h) { return h.on && h.x > 0 && h.y > 0 && h.x < Wc && h.y < Hc; });
      },
      resume: function () { if (dead || !paused) return; paused = false; last = performance.now(); frame(); },
      timeline: function () { return tl; }
    };
  }
  return { create: create, CLIPS: CLIPS, ROLE_SPOTS: ROLE_SPOTS, isLand: isLand }; // isLand: used by the cover globe
})();
