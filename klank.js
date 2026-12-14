// klank.js — een kleine browserversie van de KlankOS-taal.
// Zet een KlankOS-programma (.kc) om naar JavaScript en draait het per sample,
// met dezelfde ingebouwde functies als de VM (een deel ervan).
(function (root) {
"use strict";

const SR = 48000;
const TYPES = "float|int|double|bool|unsigned|long|uint32_t|int32_t|auto|void";

const STATEFUL = ["osc","sine","saw","sqr","tri","phasor","lpf","hpf","bpf","smooth","delay","echo",
  "env","adsr","metro","counter","sah","pluck","verb","decimate","ladder","svf","chorus","flange",
  "wavefold","pink","granular","freeverb","engine"];
const UNSUPPORTED = new Set(["granular","engine","cam","camr","drum","wifi","wifimove",
  "wifix","wifiy","wifivak","matrixvak","lamp","nulpunt","zeta","priemgolf"]);

const VARS = {t:0,n:0,bb:0,sr:SR,PI:Math.PI,TAU:2*Math.PI,cam:0,camL:0,camR:0,motion:0,motionX:0.5,
  motionY:0.5,depth:0,camOK:0,mouseX:0.5,mouseY:0.5,mouseB:0,wheel:0,enc1:0,enc2:0,enc3:0,enc4:0,
  knop1:0,knop2:0,knop3:0,knop4:0,fret1:0,fret2:0,fret3:0,fret4:0,fret5:0,frets:0,fret:0,strum:0,
  strums:0,strumop:0,whammy:0,stickX:0.5,stickY:0.5,touchbar:0,gitplus:0,gitmin:0,gitOK:0,
  lifeBorn:-1,lifeStay:-1,lifeColor:-1,lifeSeed:-1,market:0,gold:0,silicon:0,goldMove:0,siliconMove:0,
  rhythm:0,lampen:0,tunnelZoom:-1,tunnelSpin:-1,tunnelColor:-1,tunnelSpeed:-1,tunnelWarp:-1,flyLine:-1,
  flySpeed:-1,flyHeight:-1,flyTurn:-1,flySide:-1,wifiCount:0,wifiPosX:0.5,wifiPosY:0.5,wifiMotion:0,
  wifiOK:0,matrixRaster:-1,matrixVak:-1,matrixStap:-1,tiltX:0.5,tiltY:0.5,shake:0,spin:0,heading:0,
  sensorOK:0,hockey:0,puckX:0.5,puckY:0.5,puckV:0,puckAan:1,hockeySlag:0,hockeyRobotSlag:0,
  hockeyGoal:0,hockeyTegengoal:0,hockeyScore:0,hockeyRobotScore:0};
const INPUTS = ["mouseX","mouseY","mouseB","wheel","enc1","enc2","enc3","enc4","knop1","knop2","knop3","knop4"];

// ---------------------------------------------------------------- runtime
const clamp = (x, lo, hi) => x < lo ? lo : (x > hi ? hi : x);
const wrap01 = x => x - Math.floor(x);
const sinT = p => Math.sin(2 * Math.PI * p);
function polyblep(p, dt) {
  if (dt <= 0) return 0;
  if (p < dt) { const x = p / dt; return x + x - x * x - 1; }
  if (p > 1 - dt) { const x = (p - 1) / dt; return x * x + x + x + 1; }
  return 0;
}
let rnd = 0x12345678;
function random01() { rnd ^= rnd << 13; rnd ^= rnd >>> 17; rnd ^= rnd << 5; return (rnd >>> 0) / 4294967296; }

const R = { stamp: 0, warn: new Set(), ring: new Float32Array(2048), rp: 0, spec: new Float32Array(1024) };
// spectrum of the output for fft(hz), like the VM: 0 = -72 dB .. 1 = 0 dB
const FN = 2048, HANN = new Float32Array(FN).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / FN));
const fre = new Float64Array(FN), fim = new Float64Array(FN);
function spectrum() {
  for (let i = 0; i < FN; i++) { fre[i] = R.ring[(R.rp + i) % FN] * HANN[i]; fim[i] = 0; }
  for (let i = 1, j = 0; i < FN; i++) { let b = FN >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = fre[i]; fre[i] = fre[j]; fre[j] = t; } }
  for (let len = 2; len <= FN; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < FN; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) { const u = i + k, v = u + len / 2;
        const tr = fre[v] * cr - fim[v] * ci, ti = fre[v] * ci + fim[v] * cr;
        fre[v] = fre[u] - tr; fim[v] = fim[u] - ti; fre[u] += tr; fim[u] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
  for (let k = 0; k < 1024; k++) { const m = Math.hypot(fre[k], fim[k]) * 4 / FN; const db = 20 * Math.log10(m + 1e-9); R.spec[k] = clamp((db + 72) / 72, 0, 1); }
}
R.push = function (v) { R.ring[R.rp] = v; R.rp = (R.rp + 1) % FN; if ((R.rp & 1023) === 0) spectrum(); };

class Site {
  constructor(size, buf) { this.size = size; this.buf = buf; this.stamp = -1; this.call = 0; this.inst = []; }
  get() {
    if (this.stamp !== R.stamp) { this.stamp = R.stamp; this.call = 0; }
    const k = Math.min(this.call++, 63);
    let s = this.inst[k];
    if (!s) { s = this.inst[k] = new Float64Array(this.size); if (this.buf) s.b = new Float32Array(this.buf); }
    return s;
  }
}
const SIZES = {osc:[1],sine:[1],saw:[1],sqr:[1],tri:[1],phasor:[1],lpf:[11],hpf:[11],bpf:[11],smooth:[3],
  delay:[1,4*SR],echo:[1,4*SR],env:[5],adsr:[7],metro:[2],counter:[2],sah:[2],pluck:[4,2400],
  verb:[10,1116+1188+1277+1356+556+441],decimate:[2],ladder:[8],svf:[2],chorus:[8,2400],flange:[4,960],
  wavefold:[1],pink:[8],granular:[1],freeverb:[24,15000],engine:[1]};

function rising(trig, s, i) { const r = trig > 0.5 && s[i] <= 0.5; s[i] = trig; return r; }
function biquad(type, s, x, fc, q) {
  fc = clamp(fc, 10, SR * 0.45); q = clamp(q, 0.1, 50);
  if (fc !== s[9] || q !== s[10]) {
    s[9] = fc; s[10] = q;
    const w = 2 * Math.PI * fc / SR, cw = Math.cos(w), sw = Math.sin(w), al = sw / (2 * q), a0 = 1 + al;
    let b0, b1, b2;
    if (type === 0) { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
    else if (type === 1) { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; }
    s[4] = b0 / a0; s[5] = b1 / a0; s[6] = b2 / a0; s[7] = -2 * cw / a0; s[8] = (1 - al) / a0;
  }
  let y = s[4] * x + s[5] * s[0] + s[6] * s[1] - s[7] * s[2] - s[8] * s[3];
  if (!(y === y) || y > 1e6 || y < -1e6) y = 0;
  s[1] = s[0]; s[0] = x; s[3] = s[2]; s[2] = y;
  return y;
}
function readDelay(b, w, d) {
  const N = b.length;
  if (d < 1) d = 1; if (d > N - 2) d = N - 2;
  let pos = w - d; if (pos < 0) pos += N;
  let i0 = pos | 0; let f = pos - i0; if (i0 >= N) { i0 = 0; f = 0; }
  const i1 = i0 + 1 >= N ? 0 : i0 + 1;
  return b[i0] + (b[i1] - b[i0]) * f;
}
const dt = 1 / SR;
const VC = [1116, 1188, 1277, 1356], VA = [556, 441];
const FC = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map(v => Math.floor(v * SR / 44100)), FA = [556, 441, 341, 225].map(v => Math.floor(v * SR / 44100));

const S = {
  osc(st, hz) { const s = st.get(); const p = s[0]; s[0] = wrap01(p + hz * dt); return sinT(p); },
  saw(st, hz) { const s = st.get(); const p = s[0], inc = hz * dt; s[0] = wrap01(p + inc); return 2 * p - 1 - polyblep(p, Math.abs(inc)); },
  sqr(st, hz, pw = 0.5) {
    const s = st.get(); const p = s[0], inc = hz * dt, ai = Math.abs(inc); pw = clamp(pw, 0.01, 0.99);
    let r = p < pw ? 1 : -1; r += polyblep(p, ai) - polyblep(wrap01(p + 1 - pw), ai);
    s[0] = wrap01(p + inc); return r;
  },
  tri(st, hz) { const s = st.get(); const p = s[0]; s[0] = wrap01(p + hz * dt); return -(4 * Math.abs(p - 0.5) - 1); },
  phasor(st, hz) { const s = st.get(); const p = s[0]; s[0] = wrap01(p + hz * dt); return p; },
  lpf(st, x, hz, q = 0.707) { return biquad(0, st.get(), x, hz, q); },
  hpf(st, x, hz, q = 0.707) { return biquad(1, st.get(), x, hz, q); },
  bpf(st, x, hz, q = 1) { return biquad(2, st.get(), x, hz, q); },
  smooth(st, x, sec) {
    const s = st.get();
    if (sec !== s[1]) { s[1] = sec; s[2] = sec > 0 ? Math.exp(-1 / (sec * SR)) : 0; }
    return s[0] = x + (s[0] - x) * s[2];
  },
  delay(st, x, sec) { const s = st.get(), b = s.b; let w = s[0]; const r = readDelay(b, w, sec * SR); b[w] = x; if (++w >= b.length) w = 0; s[0] = w; return r; },
  echo(st, x, sec, fb = 0.5) {
    const s = st.get(), b = s.b; let w = s[0]; fb = clamp(fb, 0, 0.98);
    const y = x + readDelay(b, w, sec * SR) * fb; b[w] = y; if (++w >= b.length) w = 0; s[0] = w; return y;
  },
  env(st, trig, att, dec) {
    const s = st.get();
    if (rising(trig, s, 0)) s[1] = 1;
    if (s[1] === 1) { if (att <= 0.0005) s[2] = 1; else s[2] += dt / att; if (s[2] >= 1) { s[2] = 1; s[1] = 2; } }
    else if (s[1] === 2) {
      const d = dec > 0.001 ? dec : 0.001;
      if (d !== s[3]) { s[3] = d; s[4] = Math.exp(-6.9 * dt / d); }
      s[2] *= s[4]; if (s[2] < 1e-5) { s[2] = 0; s[1] = 0; }
    }
    return s[2];
  },
  adsr(st, gate, a, d, su, r) {
    const s = st.get(); const g = gate > 0.5;
    if (g && s[0] <= 0.5) s[1] = 1; if (!g && s[0] > 0.5) s[1] = 3; s[0] = gate;
    su = clamp(su, 0, 1);
    if (s[1] === 1) { if (a <= 0.0005) s[2] = 1; else s[2] += dt / a; if (s[2] >= 1) { s[2] = 1; s[1] = 2; } }
    else if (s[1] === 2) { const dd = d > 0.001 ? d : 0.001; if (dd !== s[3]) { s[3] = dd; s[4] = Math.exp(-6.9 * dt / dd); } s[2] = su + (s[2] - su) * s[4]; }
    else if (s[1] === 3) { const rr = r > 0.001 ? r : 0.001; if (rr !== s[5]) { s[5] = rr; s[6] = Math.exp(-6.9 * dt / rr); } s[2] *= s[6]; if (s[2] < 1e-5) { s[2] = 0; s[1] = 0; } }
    return s[2];
  },
  metro(st, bpm) {
    const s = st.get(); let r = 0;
    if (bpm > 0) {
      const pos = R.t * bpm / 60, beat = Math.floor(pos);
      if (s[1] === 0) { s[1] = 1; s[0] = beat; if (pos - beat < 0.25) r = 1; }
      else if (beat !== s[0]) { s[0] = beat; r = 1; }
    }
    return r;
  },
  counter(st, trig) { const s = st.get(); if (rising(trig, s, 0)) s[1] += 1; return s[1] > 0 ? s[1] - 1 : 0; },
  sah(st, x, trig) { const s = st.get(); if (rising(trig, s, 0)) s[1] = x; return s[1]; },
  pluck(st, trig, hz, damp = 0.996) {
    const s = st.get(), b = s.b;
    if (rising(trig, s, 0)) {
      let n = Math.floor(SR / clamp(hz, 20, 8000)); n = clamp(n, 2, b.length);
      for (let i = 0; i < n; i++) b[i] = random01() * 2 - 1; s[1] = 0; s[2] = n;
    }
    const n = s[2]; if (n < 2) return 0;
    const i = s[1], j = i + 1 >= n ? 0 : i + 1, r = b[i];
    b[i] = clamp(damp, 0, 0.9999) * 0.5 * (b[i] + b[j]); s[1] = j; return r;
  },
  verb(st, x, room = 0.6, damp = 0.4) {
    const s = st.get(), b = s.b; x *= 0.15;
    const fb = 0.7 + 0.28 * clamp(room, 0, 1); damp = clamp(damp, 0, 1) * 0.4;
    let sum = 0, off = 0;
    for (let c = 0; c < 4; c++) {
      const L = VC[c]; let p = s[c]; const y = b[off + p];
      s[4 + c] = y * (1 - damp) + s[4 + c] * damp; b[off + p] = x + s[4 + c] * fb;
      if (++p >= L) p = 0; s[c] = p; sum += y; off += L;
    }
    for (let k = 0; k < 2; k++) {
      const L = VA[k]; let p = s[8 + k]; const bo = b[off + p]; const y = -sum + bo;
      b[off + p] = sum + bo * 0.5; if (++p >= L) p = 0; s[8 + k] = p; sum = y; off += L;
    }
    return sum === sum ? sum : 0;
  },
  decimate(st, x, f) { const s = st.get(); if (s[0] <= 0) { s[1] = x; s[0] = Math.max(1, f); } s[0] -= 1; return s[1]; },
  ladder(st, x, hz, reso = 0.5, drive = 1) {
    const s = st.get(); const fc = clamp(hz, 5, SR * 0.45), res = clamp(reso, 0, 1.1) * 4, drv = clamp(drive, 0.1, 10);
    const g = 1 - Math.exp(-6.2831853 * fc / SR);
    const Sat = v => { v = clamp(v, -3, 3); return v * (27 + v * v) / (27 + 9 * v * v); };
    const xx = Sat(x * drv - res * s[3]);
    s[0] += g * (xx - Sat(s[0])); s[1] += g * (Sat(s[0]) - Sat(s[1]));
    s[2] += g * (Sat(s[1]) - Sat(s[2])); s[3] += g * (Sat(s[2]) - s[3]);
    return s[3] * (1 + 0.5 * res) / (drv > 1 ? Math.sqrt(drv) : 1);
  },
  svf(st, x, hz, q = 0.707, mode = 0) {
    const s = st.get(); const f = 2 * Math.sin(Math.PI * clamp(hz, 10, SR * 0.2) / SR), d = 1 / clamp(q, 0.5, 50);
    const lp = s[1] + f * s[0], hp = x - lp - d * s[0], bp = f * hp + s[0];
    s[0] = bp; s[1] = lp; mode |= 0;
    return mode === 1 ? bp : mode === 2 ? hp : mode === 3 ? lp + hp : lp;
  },
  chorus(st, x, voices = 3, depth = 0.5) {
    const s = st.get(), b = s.b, N = b.length; const w = s[0]; b[w] = x;
    const nV = clamp(voices, 1, 6) | 0; depth = clamp(depth, 0, 1); let y = x;
    for (let v = 0; v < nV; v++) {
      s[1 + v] = wrap01(s[1 + v] + (0.21 + 0.13 * v) / SR);
      const d = SR * (0.008 + 0.004 * v + 0.003 * depth * sinT(wrap01(s[1 + v] + v / nV)));
      let rp = w + N - d; while (rp >= N) rp -= N;
      const i = rp | 0, f = rp - i, j = i + 1 >= N ? 0 : i + 1; y += b[i] + (b[j] - b[i]) * f;
    }
    s[0] = w + 1 >= N ? 0 : w + 1; return y / Math.sqrt(nV + 1);
  },
  flange(st, x, rate = 0.3, depth = 0.6, fb = 0.5) {
    const s = st.get(), b = s.b, N = b.length; const w = s[0];
    s[1] = wrap01(s[1] + clamp(rate, 0.01, 10) / SR);
    const d = SR * (0.0005 + clamp(depth, 0, 1) * 0.006 * (0.5 + 0.5 * sinT(s[1])));
    let rp = w + N - d; while (rp >= N) rp -= N;
    const i = rp | 0, f = rp - i, j = i + 1 >= N ? 0 : i + 1; const dl = b[i] + (b[j] - b[i]) * f;
    b[w] = x + clamp(fb, -0.95, 0.95) * dl; s[0] = w + 1 >= N ? 0 : w + 1; return 0.7 * (x + dl);
  },
  wavefold(st, x, amt) { let t = (x * clamp(amt, 0, 20) + 1) * 0.25; t -= Math.floor(t); return 1 - 4 * Math.abs(t - 0.5); },
  pink(st) {
    const s = st.get(), w = random01() * 2 - 1;
    s[0] = 0.99886 * s[0] + w * 0.0555179; s[1] = 0.99332 * s[1] + w * 0.0750759; s[2] = 0.969 * s[2] + w * 0.153852;
    s[3] = 0.8665 * s[3] + w * 0.3104856; s[4] = 0.55 * s[4] + w * 0.5329522; s[5] = -0.7616 * s[5] - w * 0.016898;
    const r = s[0] + s[1] + s[2] + s[3] + s[4] + s[5] + s[6] + w * 0.5362; s[6] = w * 0.115926; return r * 0.11;
  },
  granular(st, x) { R.warn.add("granular"); return x; },
  freeverb(st, x, room = 0.7, damp = 0.5) {
    const s = st.get(), b = s.b; x *= 0.03; const fb = 0.7 + 0.28 * clamp(room, 0, 1); damp = clamp(damp, 0, 1) * 0.4;
    let off = 0, sum = 0;
    for (let c = 0; c < 8; c++) { const L = FC[c]; const p = s[c]; const y = b[off + p]; s[8 + c] = y * (1 - damp) + s[8 + c] * damp; b[off + p] = x + s[8 + c] * fb; s[c] = p + 1 >= L ? 0 : p + 1; sum += y; off += L; }
    for (let k = 0; k < 4; k++) { const L = FA[k]; const p = s[16 + k]; const bo = b[off + p]; const y = -sum + bo; b[off + p] = sum + bo * 0.5; s[16 + k] = p + 1 >= L ? 0 : p + 1; sum = y; off += L; }
    return sum;
  },
  engine(st) { R.warn.add("engine"); return 0; },
};
S.sine = S.osc;

const P = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
  tanh: Math.tanh, sqrt: Math.sqrt, pow: Math.pow, exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10,
  abs: Math.abs, fabs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc,
  fmod: (a, b) => a % b, min: Math.min, max: Math.max, clamp, mix: (a, b, f) => a + (b - a) * f,
  sign: Math.sign, mtof: m => 440 * Math.pow(2, (m - 69) / 12), ftom: h => 69 + 12 * Math.log2(h / 440),
  db: d => Math.pow(10, d / 20), wrap: wrap01, step: (e, x) => x < e ? 0 : 1,
  smoothstep: (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },
  drive: (x, k = 4) => Math.tanh(x * k), crush: (x, bits = 4) => { const q = Math.pow(2, bits - 1); return Math.round(x * q) / q; },
  fft: hz => { const k = Math.round(hz * FN / SR); return k >= 0 && k < 1024 ? R.spec[k] : 0; },
  __cam: () => 0, __camr: () => 0, fract: wrap01, rand: random01, noise: () => random01() * 2 - 1,
  sqrtf: Math.sqrt, sinf: Math.sin, cosf: Math.cos, powf: Math.pow, expf: Math.exp, fabsf: Math.abs, floorf: Math.floor, tanhf: Math.tanh,
};
const DR = (typeof KlankDrums !== "undefined") ? KlankDrums : (typeof require !== "undefined" ? require("./drums.js") : null);
P.drum = (nr, stap, stem = 0) => DR ? DR.value(nr, stap, stem) : 0;
UNSUPPORTED.delete("drum");

const ZZ = [14.134725142,21.022039639,25.010857580,30.424876126,32.935061588,37.586178159,40.918719012,43.327073281,48.005150881,49.773832478,52.970321478,56.446247697,59.347044003,60.831778525,65.112544048,67.079810529,69.546401711,72.067157674,75.704690699,77.144840069,79.337375020,82.910380854,84.735492981,87.425274613,88.809111208,92.491899271,94.651344041,95.870634228,98.831194218,101.317851006,103.725538040,105.446623052,107.168611184,111.029535543,111.874659177,114.320220915,116.226680321,118.790782866,121.370125002,122.946829294,124.256818554,127.516683880,129.578704200,131.087688531,133.497737203,134.756509753,138.116042055,139.736208952,141.123707404,143.111845808,146.000982487,147.422765343,150.053520421,150.925257612,153.024693811,156.112909294,157.597591818,158.849988171,161.188964138,163.030709687,165.537069188,167.184439978,169.094515416,169.911976479,173.411536520,174.754191523,176.441434298,178.377407776,179.916484020,182.207078484,184.874467848,185.598783678,187.228922584,189.416158656,192.026656361,193.079726604,195.265396680,196.876481841,198.015309676,201.264751944,202.493594514,204.189671803,205.394697202,207.906258888,209.576509717,211.690862595,213.347919360,214.547044783,216.169538508,219.067596349,220.714918839,221.430705555,224.007000255,224.983324670,227.421444280,229.337413306,231.250188700,231.987235253,233.693404179,236.524229666,237.769820481,239.555477573,241.049157796,242.823271934,244.070898497,247.136990075,248.101990060,249.573689645,251.014947795,253.069986748,255.306256455,256.380713694,258.610439492,259.874406990,260.805084505,263.573893905,265.557851839,266.614973782,267.921915083,269.970449024,271.494055642,273.459609188,275.587492649,276.452049503,278.250743530,279.229250928,282.465114765,283.211185733,284.835963981,286.667445363,287.911920501,289.579854929,291.846291329,293.558434139,294.965369619,295.573254879,297.979277062,299.840326054,301.649325462,302.696749590,304.864371341,305.728912602,307.219496128,310.109463147,311.165141530,312.427801181,313.985285731,315.475616089,317.734805942,318.853104256,321.160134309,322.144558672,323.466969558,324.862866052,327.443901262,329.033071680,329.953239728,331.474467583,333.645378525,334.211354833,336.841850428,338.339992851,339.858216725,341.042261111,342.054877510,344.661702940,346.347870566,347.272677584,349.316260871,350.408419349,351.878649025,353.488900489,356.017574977,357.151302252,357.952685102,359.743754953,361.289361696,363.331330579,364.736024114,366.212710288,367.993575482,368.968438096,370.050919212,373.061928372,373.864873911,375.825912767,376.324092231,378.436680250,379.872975347,381.484468617,383.443529450,384.956116815,385.861300846,387.222890222,388.846128354,391.456083564,392.245083340,393.427743844,395.582870011,396.381854223];
P.nulpunt = k => { const n = Math.floor(k + 0.5); return n >= 1 && n <= 200 ? ZZ[n - 1] : 0; };
P.zeta = t => {
  if (t < 0) t = -t; if (t < 1) return -1.4603545;
  const TP = 6.283185307179586;
  const th = t / 2 * Math.log(t / TP) - t / 2 - 0.39269908169872414 + 1 / (48 * t) + 7 / (5760 * t * t * t);
  const a = Math.sqrt(t / TP); let N = Math.floor(a); if (N < 1) N = 1; if (N > 400) N = 400;
  let z = 0; for (let n = 1; n <= N; n++) z += Math.cos(th - t * Math.log(n)) / Math.sqrt(n);
  z *= 2; const p = a - N, c = Math.cos(TP * p);
  if (Math.abs(c) > 1e-6) z += ((N - 1) % 2 ? -1 : 1) * Math.pow(t / TP, -0.25) * Math.cos(TP * (p * p - p - 1 / 16)) / c;
  return z;
};
const PGc = [];
P.priemgolf = (x, dn) => {
  for (const e of PGc) if (e[0] === x && e[1] === dn) return e[2];
  let n = Math.floor(dn + 0.5); if (n < 1) n = 1; if (n > 200) n = 200;
  let v = 0;
  if (x > 1) { const L = Math.log(x); let s = 0, W = 0; for (let k = 1; k <= n; k++) { const w = 1 - k / (n + 1); s += w * Math.cos(ZZ[k - 1] * L); W += w; } v = -4 * s / W; }
  PGc.unshift([x, dn, v]); if (PGc.length > 4) PGc.pop();
  return v;
};
["nulpunt", "zeta", "priemgolf"].forEach(k => UNSUPPORTED.delete(k));
for (const u of UNSUPPORTED) if (!(u in S) && u !== "cam") P[u] = () => { R.warn.add(u); return 0; };
const W = (a, i) => { const n = a.length; if (i >= 0 && i < 2147483648) return (i >>> 0) % n; if (!(i === i)) return 0; return ((Math.floor(i) % n) + n) % n; };
const I = x => (x >= -2147483648 && x < 4294967296) ? (x < 2147483648 ? Math.trunc(x) : ((x >>> 0) | 0)) : (x === x ? Number(BigInt.asIntN(32, BigInt(Math.trunc(x)))) : 0);

// ---------------------------------------------------------------- compiler
function stripComments(src) {
  let out = "", i = 0;
  while (i < src.length) {
    if (src[i] === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; }
    else if (src[i] === "/" && src[i + 1] === "*") { i += 2; while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") out += "\n"; i++; } i += 2; }
    else out += src[i++];
  }
  return out;
}
function match(s, i, open, close) { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === open) d++; else if (s[k] === close) { d--; if (d === 0) return k; } } return -1; }
function splitTop(s, sep) {
  const parts = []; let d = 0, last = 0;
  for (let k = 0; k < s.length; k++) { const c = s[k]; if ("([{".includes(c)) d++; else if (")]}".includes(c)) d--; else if (c === sep && d === 0) { parts.push(s.slice(last, k)); last = k + 1; } }
  parts.push(s.slice(last)); return parts;
}
// find end of a statement starting at i (the ';' at depth 0)
function stmtEnd(s, i) { let d = 0; for (let k = i; k < s.length; k++) { const c = s[k]; if ("([{".includes(c)) d++; else if (")]}".includes(c)) { d--; if (d < 0) return k; } else if (c === ";" && d === 0) return k; } return s.length; }

function declToJs(decl, isInt, kw) {
  // decl: "a = 1, b[4], c[] = {1,2}"
  return kw + " " + splitTop(decl, ",").map(d => {
    d = d.trim();
    const m = d.match(/^([A-Za-z_]\w*)\s*(\[\s*([^\]]*)\])?\s*(=\s*([\s\S]*))?$/);
    if (!m) throw new Error("kan dit niet lezen: " + d);
    const name = m[1], isArr = !!m[2], size = m[3], init = m[5];
    if (isArr) {
      if (init !== undefined) {
        const t = init.trim(); const inner = t.replace(/^\{/, "[").replace(/\}$/, "]");
        return size ? `${name} = __fill(${inner}, ${size})` : `${name} = ${inner}`;
      }
      return `${name} = new Float64Array(${size})`;
    }
    if (init === undefined) return `${name} = 0`;
    return isInt ? `${name} = __I(${init})` : `${name} = ${init}`;
  }).join(", ");
}

const reTypeSrc = (`(^|[;{}()\\n]|\\belse\\b)(\\s*)(?:const\\s+)?(static\\s+)?(?:const\\s+)?(${TYPES})\\s+(?=[A-Za-z_])`);

function transformBody(src, ctx, top) {
  // declarations (static and local)
  let out = "", i = 0;
  const reType = new RegExp(reTypeSrc, "g");
  let m;
  while ((m = reType.exec(src))) {
    const start = m.index + m[1].length + m[2].length;
    const afterType = m.index + m[0].length;
    // function definition? name followed by '('
    const nameM = src.slice(afterType).match(/^([A-Za-z_]\w*)\s*\(/);
    if (nameM) {
      const pStart = afterType + nameM[0].length - 1;
      const pEnd = match(src, pStart, "(", ")");
      const rest = src.slice(pEnd + 1).match(/^\s*\{/);
      if (rest) {
        const bStart = pEnd + 1 + rest[0].length - 1, bEnd = match(src, bStart, "{", "}");
        const params = src.slice(pStart + 1, pEnd).split(",").map(p => p.trim()).filter(Boolean).map(p => {
          const pm = p.match(/([A-Za-z_]\w*)\s*(\[\s*\])?\s*(=\s*(.*))?$/); return pm[1] + (pm[4] ? " = " + pm[4] : "");
        });
        const body = transformBody(src.slice(bStart + 1, bEnd), ctx, false);
        ctx.funcs.push(`function ${nameM[1]}(${params.join(", ")}) {${body}}`);
        out += src.slice(i, start); i = bEnd + 1; reType.lastIndex = i; continue;
      }
      continue; // a cast like int(x): handled later
    }
    const end = stmtEnd(src, afterType);
    const decl = src.slice(afterType, end);
    const isInt = /^(int|unsigned|long|uint32_t|int32_t)$/.test(m[4]);
    const inFor = src[end] === ")" || /for\s*\($/.test(src.slice(0, start).trimEnd() + "") ;
    if (m[3]) {
      // static: hoisted, initialised once
      for (const d of splitTop(decl, ",")) {
        const name = d.trim().match(/^[A-Za-z_]\w*/)[0];
        ctx.statics.push(name);
        ctx.init.push(declToJs(d, isInt, "").trim() + ";");
      }
      out += src.slice(i, start); i = end + 1; reType.lastIndex = i; continue;
    }
    let depth = 0; if (top) for (let k = 0; k < start; k++) { if (src[k] === "{") depth++; else if (src[k] === "}") depth--; }
    if (top && depth === 0 && !inFor) {
      for (const d of splitTop(decl, ",")) { const nm = d.trim().match(/^[A-Za-z_]\w*/)[0]; if (!ctx.globals.includes(nm)) ctx.globals.push(nm); }
      out += src.slice(i, start) + declToJs(decl, isInt, "").trim();
    } else out += src.slice(i, start) + declToJs(decl, isInt && !inFor, "let");
    i = end; reType.lastIndex = i;
  }
  out += src.slice(i);
  return out;
}

function transformExpr(src, ctx) {
  // casts
  src = src.replace(/\(\s*(int|unsigned|long|uint32_t|int32_t)\s*\)/g, "__I+").replace(/\(\s*(float|double)\s*\)/g, "+");
  src = src.replace(/\b(int|unsigned|long)\s*\(/g, "__I(").replace(/\b(float|double)\s*\(/g, "(");
  src = src.replace(/(\d\.?\d*(?:e[+-]?\d+)?)f\b/gi, "$1");
  src = src.replace(/(?<![\w.])(cam|camr)\s*\(/g, "__$1(");
  src = src.replace(/\btrue\b/g, "1").replace(/\bfalse\b/g, "0");
  // array indexing with wrap-around
  let out = "";
  for (let k = 0; k < src.length; k++) {
    const c = src[k];
    if (c === "[") {
      const before = out.match(/([A-Za-z_]\w*)\s*$/);
      if (before && !/^(let|return)$/.test(before[1])) {
        const e = match(src, k, "[", "]");
        const inner = transformExpr(src.slice(k + 1, e), ctx);
        out += `[__W(${before[1]}, ${inner})]`; k = e; continue;
      }
    }
    out += c;
  }
  src = out;
  // stateful call sites
  src = src.replace(new RegExp(`(?<![\\w.])(${STATEFUL.join("|")})\\s*\\(\\s*(\\)?)`, "g"), (all, name, close) => {
    if (ctx.userFuncs.has(name)) return all;
    const id = ctx.sites.length; ctx.sites.push(name);
    return `__S.${name}(__s${id}${close ? ")" : ", "}`;
  });
  return src;
}

function compile(source) {
  const ctx = { funcs: [], statics: [], init: [], sites: [], globals: [], userFuncs: new Set() };
  let src = stripComments(source);
  const fnNames = [...src.matchAll(new RegExp(`\\b(?:${TYPES})\\s+([A-Za-z_]\\w*)\\s*\\([^;{]*\\)\\s*\\{`, "g"))].map(x => x[1]);
  fnNames.forEach(n => ctx.userFuncs.add(n));
  let body = transformBody(src, ctx, true);
  body = transformExpr(body, ctx);
  const funcs = ctx.funcs.map(f => transformExpr(f, ctx)).join("\n");
  const init = ctx.init.map(f => transformExpr(f, ctx)).join("\n");
  const names = Object.keys(VARS);
  const pure = Object.keys(P).filter(k => !ctx.userFuncs.has(k) && !names.includes(k));
  const code = `
const {${pure.join(",")}} = __P;
let ${names.map(k => `${k} = ${VARS[k]}`).join(", ")};
${ctx.sites.map((n, i) => `const __s${i} = new __Site(${SIZES[n][0]}, ${SIZES[n][1] || 0});`).join("\n")}
${ctx.statics.length ? "let " + ctx.statics.join(", ") + ";" : ""}
${(() => { const g = ctx.globals.filter(x => !ctx.statics.includes(x) && !(x in VARS)); return g.length ? "let " + g.join(", ") + ";" : ""; })()}
${funcs}
let __inited = false;
return function (L, Rr, N, io, n0) {
  ${INPUTS.map(k => `${k} = io.${k};`).join(" ")}
  if (!__inited) { __inited = true; n = n0; t = n / sr; __R.t = t; ${init} }
  for (let __i = 0; __i < N; __i++) {
    __R.stamp++; out = 0; left = NaN; right = NaN;
    {
${body}
    }
    let __l = left === left ? left : out, __r = right === right ? right : out;
    if (!(__l === __l) || __l > 4 || __l < -4) __l = 0;
    if (!(__r === __r) || __r > 4 || __r < -4) __r = 0;
    L[__i] = __l; Rr[__i] = __r; __R.push(0.5 * (__l + __r));
    n++; t = n / sr; bb = Math.floor(n / 6); __R.t = t;
  }
  return n;
};`;
  const fn = new Function("__P", "__S", "__Site", "__R", "__W", "__I", "__fill", code);
  const fill = (arr, size) => { const a = new Float64Array(Number(size)); a.set(arr.slice(0, a.length)); return a; };
  return { run: fn(P, S, Site, R, W, I, fill), code, warn: R.warn };
}

const Klank = { compile, SR, R, VARS };
if (typeof module !== "undefined") module.exports = Klank; else root.Klank = Klank;
})(this);
