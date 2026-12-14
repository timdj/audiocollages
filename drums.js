// drums.js - de 64 drumalgoritmes van KlankOS (src/drums.cpp), naar JavaScript.
(function (root) {
const NAMES = [["Amen (jungle)", "klassiek"], ["DnB two-step", "klassiek"], ["Classic breakbeat", "klassiek"], ["Boom bap", "klassiek"], ["Four-on-the-floor", "klassiek"], ["Trap (hats/rolls)", "klassiek"], ["Shuffle / swing", "klassiek"], ["Reggaeton (dembow)", "klassiek"], ["Dubstep / halftime", "klassiek"], ["House / UK garage", "klassiek"], ["Anti-groove", "controversieel"], ["Silence abuse", "controversieel"], ["Jitter dictator", "controversieel"], ["Loop denial", "controversieel"], ["Hat fax", "controversieel"], ["BPM gaslight", "controversieel"], ["Reverse trauma", "controversieel"], ["Broken amen", "controversieel"], ["Machine panic", "controversieel"], ["Clock drift", "controversieel"], ["Stutter prison", "controversieel"], ["Phase abuse", "controversieel"], ["Kick denial", "controversieel"], ["Grid vandal", "controversieel"], ["Psycho swing", "controversieel"], ["Anti-drop", "controversieel"], ["Random authority", "controversieel"], ["Compression hell", "controversieel"], ["Groove erasure", "controversieel"], ["Final insult", "controversieel"], ["Samba (surdo + tamborim)", "wereld"], ["Bossa nova (clave + rimshot)", "wereld"], ["Afrobeat (12/8)", "wereld"], ["Funk (ghost notes)", "wereld"], ["Jazz comping (ride + snare)", "wereld"], ["Cumbia (Colombia)", "wereld"], ["Baile funk (Rio)", "wereld"], ["Footwork / juke (Chicago)", "wereld"], ["Grime (halftime)", "wereld"], ["Dancehall (one-drop)", "wereld"], ["Soca / bacchanal", "wereld"], ["Bhangra (dhol)", "wereld"], ["Taiko (Japanse trommel)", "wereld"], ["Clave 3-2 (Cubaans)", "wereld"], ["Clave 2-3 (Cubaans)", "wereld"], ["Tresillo (3+3+2)", "wereld"], ["Wals (3/4)", "wereld"], ["5/4 polyritmisch", "wereld"], ["7/8 oneven maat", "wereld"], ["Euclidisch E(3,8)", "algoritmisch"], ["Euclidisch E(5,16)", "algoritmisch"], ["Euclidisch E(7,16)", "algoritmisch"], ["Polyritmisch 3 tegen 4", "algoritmisch"], ["Fibonacci pulse", "algoritmisch"], ["Density wave", "algoritmisch"], ["Sparse drone", "algoritmisch"], ["Chaos map (logistisch)", "algoritmisch"], ["Pitch ladder", "algoritmisch"], ["Inverse shuffle", "algoritmisch"], ["Bjorklund rotate", "algoritmisch"], ["Binaire teller", "algoritmisch"], ["Gray-code", "algoritmisch"], ["Canon", "algoritmisch"], ["Micro-ritme", "algoritmisch"]];
function chance(i, step, k) {
  let x = (Math.imul(step | 0, 0x9E3779B1) ^ Math.imul(i + 1, 0x85EBCA77) ^ Math.imul(k + 1, 0xC2B2AE3D)) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
const Mod = (a, m) => { const r = a % m; return r < 0 ? r + m : r; };
const IN = (s, arr) => arr.indexOf(s) >= 0;
function hits(nAlgo, step) {
  const i = ((nAlgo + 63) % 64 + 64) % 64;
  const out = []; let k = 0, s;
  const Hit = (slice, amp, rate = 1, steps = 1) => { if (out.length < 6) out.push([slice, amp, rate, steps]); };
  const R = () => chance(i, step, k++);
	switch (i)
	{
	// ---- klassiek
	case 0: {	// amen
		const pat = [0,-1,1,-1,2,-1,3,-1, 8,-1,9,10,11,-1,12,-1,
					       0,-1,1,-1,2,3,4,-1, 8,9,10,-1,11,12,13,14];
		s = Mod (step, 32);
		if (pat[s] < 0) break;
		let bStrong = s == 0 || s == 8 || s == 16 || s == 24;
		Hit (pat[s], bStrong ? 1.05 : 0.75, 1.0, (s == 10 || s == 25) ? 2 : 1);
		} break;
	case 1: s = Mod (step, 16);	// dnb_twostep
		if (s == 0) Hit (0, 1.0, 1, 2);
		else if (s == 8) Hit (8, 1.05, 1, 2);
		else if (s == 10) Hit (2, 0.85);
		else if (IN(s, [2,4,6,12,14])) Hit (12, 0.45);
		break;
	case 2: s = Mod (step, 16);	// breakbeat_classic
		if (IN(s, [0,7,10])) Hit (0, 0.95);
		if (IN(s, [4,12])) Hit (8, 1.0);
		if (IN(s, [2,6,8,14])) Hit (11, 0.5);
		break;
	case 3: s = Mod (step, 16);	// boom_bap
		if (s == 0) Hit (0, 1.0, 1, 2);
		else if (s == 8) Hit (8, 1.05, 1, 2);
		else if (s == 11) Hit (2, 0.8);
		else if (IN(s, [2,6,10,14])) Hit (12, 0.35);
		break;
	case 4: s = Mod (step, 16);	// four_on_floor
		if (IN(s, [0,4,8,12])) Hit (0, 1.0, 1, 2);
		else if (IN(s, [2,6,10,14])) Hit (12, 0.5);
		break;
	case 5: s = Mod (step, 16);	// trap
		if (s == 0) Hit (0, 1.0, 1, 2);
		if (s == 8) Hit (8, 1.05, 1, 2);
		if (s == 11) Hit (2, 0.8);
		if (s % 2 == 0) Hit (12, 0.4);
		if (s == 7) { Hit (12, 0.35, 1.4); Hit (12, 0.35, 1.6); }
		break;
	case 6: s = Mod (step, 16);	// shuffle
		if (IN(s, [0,8])) Hit (0, 0.95, 1, 2);
		else if (IN(s, [4,12])) Hit (8, 1.0, 1, 2);
		else if (IN(s, [2,5,10,13])) Hit (12, 0.45, 1.05);
		break;
	case 7: s = Mod (step, 16);	// reggaeton
		if (IN(s, [0,7,10])) Hit (0, 0.95, 1, 2);
		else if (IN(s, [4,12])) Hit (8, 1.0, 1, 2);
		else if (IN(s, [2,6,14])) Hit (12, 0.4);
		break;
	case 8: s = Mod (step, 16);	// dubstep_halftime
		if (s == 0) Hit (0, 1.0, 1, 2);
		else if (s == 8) Hit (8, 1.1, 1, 2);
		else if (IN(s, [3,6,12,15])) Hit (12, 0.45);
		break;
	case 9: s = Mod (step, 16);	// house_garage
		if (IN(s, [0,9,12])) Hit (0, 0.95, 1, 2);
		if (IN(s, [4,8,14])) Hit (8, 0.95, 1, 2);
		if (IN(s, [2,6,10,15])) Hit (12, 0.45);
		break;

	// ---- controversieel
	case 10: if (Mod (step, 4) != 0) Hit (Mod (step * 3, 16), 0.8); break;		// anti_groove
	case 11: if (Mod (step, 16) == 7) Hit (7, 1.2, 1, 4); break;			// silence_abuse
	case 12: {									// jitter_dictator
		let r1 = R (), r2 = R (), r3 = R ();
		Hit (Mod (step + Math.floor (r1 * 5), 16), 0.4 + r2, 0.7 + r3 * 1.5);
		} break;
	case 13: Hit (Mod (15 - step, 16), 0.9, 0.95); break;				// loop_denial
	case 14: Hit (12, 0.25, 2.0, 1); break;						// hat_fax
	case 15: Hit (Mod (step, 16), 0.6, Mod (step, 2) ? 0.5 : 1.75); break;		// bpm_gaslight
	case 16: Hit (Mod (step, 16), 0.8, -1); break;					// reverse_trauma
	case 17: if (Mod (step, 3) != 0) { const a = [0,3,8,11]; Hit (a[Mod (step, 4)], 1.0); } break;	// broken_amen
	case 18: for (let j = 0; j < 2; j++) Hit (Math.floor (R () * 16), 0.4, 1, 1); break;	// machine_panic
	case 19: Hit (Mod (step, 16), 0.7, 1 + Math.sin(step / 7.0) * 0.4); break;		// clock_drift
	case 20: if (Mod (step, 2) == 0) Hit (Mod (step, 8), 0.9, 1, 1); break;		// stutter_prison
	case 21: Hit (Mod (step * step, 16), 0.6, 1.25); break;				// phase_abuse
	case 22: if (Mod (step, 4) != 0) Hit (8, 1.1); break;				// kick_denial
	case 23: { let r1 = R (), r2 = R (); Hit (Math.floor (r1 * 16), 0.3 + r2 * 0.7); } break;	// grid_vandal
	case 24: Hit (Mod (step, 16), 0.8, Mod (step, 2) ? 1.3 : 0.7); break;		// psycho_swing
	case 25: if (step >= 32) Hit (0, 1.5, 1, 8); break;				// anti_drop
	case 26: if (R () >= 0.7) Hit (Math.floor (R () * 16), 1.3); break;		// random_authority
	case 27: Hit (Mod (step, 16), 2.0); break;					// compression_hell
	case 28: Hit (0, 0.2, 0.5); break;						// groove_erasure
	case 29: { let b = Mod (step, 32) == 0; Hit (15, b ? 2.0 : 0.1, 1, b ? 8 : 1); } break;	// final_insult

	// ---- wereld
	case 30: s = Mod (step, 32);	// samba
		if (s == 0 || s == 8 || s == 16 || s == 24) Hit (0, s % 16 == 8 ? 1.1 : 0.6, 1, 2);
		if (IN(s, [1,4,7,9,12,15,17,20,23,25,28,31])) Hit (12, 0.55, 1.1);
		if (IN(s, [4,12,20,28])) Hit (8, 0.75);
		break;
	case 31: s = Mod (step, 16);	// bossa_nova
		if (IN(s, [0,3,6,10,12])) Hit (12, 0.65, 1.05);
		if (s == 0) Hit (0, 0.8, 1, 2);
		if (s == 8) Hit (0, 0.55, 1, 2);
		if (IN(s, [4,12])) Hit (8, 0.6, 0.95);
		break;
	case 32: s = Mod (step, 24);	// afrobeat
		if (IN(s, [0,6,12,18])) Hit (0, 0.95, 1, 2);
		if (IN(s, [4,10,16,22])) Hit (8, 0.9);
		if (s % 2 == 0) Hit (12, 0.35);
		if (IN(s, [0,3,4,9,10,15,16,21])) Hit (14, 0.4, 1.2);
		break;
	case 33: s = Mod (step, 16);	// funk
		if (IN(s, [0,3,8,11])) Hit (0, s == 0 || s == 8 ? 1.0 : 0.7, 1, s == 0 ? 2 : 1);
		if (IN(s, [4,12])) Hit (8, 1.0);
		if (IN(s, [5,13])) Hit (8, 0.25, 1.1);
		if (IN(s, [6,7,14,15])) Hit (8, 0.18, 1.2);
		Hit (12, s % 2 == 0 ? 0.5 : 0.3);
		break;
	case 34: s = Mod (step, 12);	// jazz_comping
		Hit (12, s == 0 || s == 6 ? 0.75 : 0.4, 0.95);
		if (IN(s, [2,5,8,10])) Hit (8, 0.35, 0.9);
		if (s == 0 || s == 6) Hit (0, 0.8, 1, 2);
		break;
	case 35: s = Mod (step, 16);	// cumbia
		if (IN(s, [0,2,8,10])) Hit (0, s == 0 || s == 8 ? 1.0 : 0.65);
		if (IN(s, [4,12])) Hit (8, 0.8);
		if (s % 2 == 1) Hit (12, 0.3, 1.4);
		break;
	case 36: s = Mod (step, 16);	// baile_funk
		if (IN(s, [0,4,8,10,12])) Hit (0, s == 0 ? 1.1 : 0.8, 1, s == 0 ? 2 : 1);
		if (IN(s, [4,12])) Hit (8, 1.0);
		if (s == 6) Hit (8, 0.45);
		Hit (12, s % 2 == 0 ? 0.6 : 0.35, s % 4 == 0 ? 1.0 : 1.15);
		break;
	case 37: s = Mod (step, 16);	// footwork
		if (IN(s, [0,2,3,8,9,13])) Hit (0, s == 0 ? 1.1 : 0.75);
		if (IN(s, [4,7,12])) Hit (8, s == 7 ? 0.5 : 1.0);
		Hit (12, 0.4 + (s % 3 == 0 ? 0.2 : 0), 0.9 + s * 0.01);
		break;
	case 38: s = Mod (step, 16);	// grime
		if (s == 0 || s == 5) Hit (0, s == 0 ? 1.1 : 0.7, 1, s == 0 ? 2 : 1);
		if (s == 8) Hit (8, 1.1, 1, 2);
		if (IN(s, [2,4,6,10,12,14])) Hit (12, 0.4, 1.05);
		if (s == 15) Hit (12, 0.6, 1.3);
		break;
	case 39: s = Mod (step, 16);	// dancehall
		if (s == 4 || s == 12) { Hit (0, 0.95, 1, 2); Hit (8, 1.05); }
		if (s == 3 || s == 11) Hit (0, 0.4);
		if (IN(s, [2,6,10,14])) Hit (12, 0.5);
		break;
	case 40: s = Mod (step, 16);	// soca
		if (IN(s, [0,4,8,12])) Hit (0, 1.0, 1, 2);
		if (IN(s, [2,6,10,14])) Hit (8, 0.75, 1.1);
		if (s % 2 == 1) Hit (13, 0.4, 1.3);
		break;
	case 41: s = Mod (step, 16);	// bhangra
		if (IN(s, [0,2,8,10])) Hit (0, s == 0 || s == 8 ? 1.1 : 0.65, 1, s == 0 ? 2 : 1);
		if (IN(s, [1,3,4,5,9,11,12,13])) Hit (8, 0.45 + (s == 4 || s == 12 ? 0.35 : 0), 1.1);
		break;
	case 42: s = Mod (step, 16);	// taiko
		if (s == 0 || s == 8) Hit (0, 1.2, 0.85, 4);
		if (s == 4 || s == 12) Hit (8, 0.9, 1.1, 2);
		if (IN(s, [3,7,11,15])) Hit (8, 0.5, 1.2);
		break;
	case 43: if (IN(Mod(step, 16), [0,3,6,10,12])) Hit (12, 0.9, 1.15); break;	// clave_32
	case 44: if (IN(Mod(step, 16), [0,4,6,9,12])) Hit (12, 0.9, 1.15); break;	// clave_23
	case 45: s = Mod (step, 8); if (IN(s, [0,3,6])) Hit (0, s == 0 ? 1.0 : 0.8); break;	// tresillo
	case 46: s = Mod (step, 12);	// waltz
		if (s == 0) Hit (0, 1.1, 1, 3);
		else if (s == 4) Hit (8, 0.7, 1, 2);
		else if (s == 8) Hit (8, 0.65, 1, 2);
		else if (IN(s, [2,6,10])) Hit (12, 0.35);
		break;
	case 47: s = Mod (step, 20);	// five_four
		if (s % 4 == 0) Hit (0, s == 0 ? 1.1 : 0.85, 1, 2);
		if (s == 8 || s == 16) Hit (8, 1.0);
		Hit (12, 0.35);
		break;
	case 48: s = Mod (step, 14);	// seven_eight
		if (IN(s, [0,4,8])) Hit (0, s == 0 ? 1.1 : 0.8, 1, s == 8 ? 3 : 2);
		if (s == 3 || s == 11) Hit (8, 1.0);
		if (s % 2 == 0) Hit (12, 0.4);
		break;

	// ---- algoritmisch
	case 49: s = Mod (step, 8); if (IN(s, [0,3,6])) Hit (0, s == 0 ? 1.0 : 0.8); break;	// euclidean_3_8
	case 50: s = Mod (step, 16); if (IN(s, [0,3,6,10,13])) Hit (8, s == 0 ? 1.0 : 0.75); break;	// euclidean_5_16
	case 51: s = Mod (step, 16);	// euclidean_7_16
		if (IN(s, [0,2,4,6,9,11,13])) Hit (12, s % 4 == 0 ? 0.85 : 0.5, s % 4 == 0 ? 1.0 : 1.1);
		break;
	case 52: s = Mod (step, 12);	// poly_3_4
		if (s % 4 == 0) Hit (0, 0.9, 1, 2);
		if (s % 3 == 0) Hit (8, 0.75, 1.05);
		break;
	case 53: s = Mod (step, 13);	// fibonacci_pulse
		if (IN(s, [0,1,2,4,7,12])) Hit (s % 3, s == 0 ? 1.0 : 0.7 + s * 0.02, 0.9 + s * 0.05);
		break;
	case 54: {			// density_wave
		s = Mod (step, 32);
		let nDensity = Math.floor(s / 4) + 1;
		let nInterval = Math.floor(4 / nDensity); if (nInterval < 1) nInterval = 1;
		if (s % nInterval == 0) Hit (s % 16, 0.5 + s / 64.0, 1.0 + s / 128.0);
		} break;
	case 55: s = Mod (step, 64);	// sparse_drone
		if (s == 0) Hit (0, 1.2, 0.7, 8);
		else if (s == 32) Hit (8, 0.9, 0.8, 4);
		else if (s == 16 || s == 48) Hit (4, 0.6, 0.9, 2);
		break;
	case 56: {			// chaos_map
		let x = 0.4;
		for (let j = 0; j < Mod (step, 128) + 1; j++) x = 3.72 * x * (1 - x);
		if (x > 0.55) Hit (Math.floor (x * 16), 0.3 + x * 0.9, 0.7 + x * 0.8);
		} break;
	case 57: s = Mod (step, 16); Hit (s, 0.7, 0.5 + (s / 15.0) * 1.5); break;	// pitch_ladder
	case 58: s = Mod (step, 16);	// inverse_shuffle
		if (IN(s, [2,6,10,14])) Hit (0, 0.9, 1, 2);
		if (s == 0 || s == 8) Hit (8, 0.75);
		if (IN(s, [1,5,9,13])) Hit (12, 0.5, 0.95);
		break;
	case 59: {			// bjorklund_rotate
		const pat = [1,1,0,1,1,0,1,0];
		s = Mod (step, 8);
		if (pat[s]) Hit (s * 2, s == 0 || s == 1 ? 0.95 : 0.7, 0.9 + s * 0.04);
		} break;
	case 60: s = Mod (step, 16);	// binary_count
		if (s & 1) Hit (0, 0.8);
		if (s & 2) Hit (8, 0.75);
		if (s & 4) Hit (12, 0.5, 1.1);
		if (s & 8) Hit (4, 0.4, 0.85);
		break;
	case 61: { s = Mod (step, 16); let g = s ^ (s >> 1);	// gray_code
		if (g & 1) Hit (0, 0.9);
		if (g & 2) Hit (8, 0.7);
		if (g & 4) Hit (12, 0.5, 1.1);
		} break;
	case 62: s = Mod (step, 16);	// canons
		if (IN(s, [0,3,6,10,12])) Hit (0, 0.8);
		if (IN((s + 4) % 16, [0,3,6,10,12])) Hit (4, 0.55, 1.05);
		if (IN((s + 8) % 16, [0,3,6,10,12])) Hit (8, 0.4, 0.95);
		break;
	case 63: s = Mod (step, 32);	// microrhythm
		if (s % 8 == 0) Hit (0, 1.0, 1, 2);
		if (s % 8 == 4) Hit (8, 0.95);
		if (s == 3 || s == 11 || s == 19 || s == 27) Hit (12, 0.3, 1.05);
		if (s == 5 || s == 13 || s == 21 || s == 29) Hit (12, 0.25, 0.95);
		if (s % 2 == 0) Hit (12, 0.35);
		break;
	}

  return out;
}
let lastA = -1, lastS = 0, H = [];
function value(algo, step, stem) {
  if (!(algo === algo) || !(step === step) || step > 1e15 || step < -1e15) return 0;
  let a = Math.floor(algo); a = ((a - 1) % 64 + 64) % 64 + 1;
  step = Math.floor(step); stem = stem | 0;
  if (a !== lastA || step !== lastS) { H = hits(a, step); lastA = a; lastS = step; }
  if (stem >= 0 && stem <= 3) {
    const f = [0, 8, 12, 4][stem]; let d = 0;
    for (const h of H) if (h[0] >= f && h[0] < f + 4 && h[1] > d) d = h[1];
    return d;
  }
  let L = null; for (const h of H) if (!L || h[1] > L[1]) L = h;
  if (stem === 4) return L ? L[2] : 1; if (stem === 5) return L ? L[3] : 0;
  if (stem === 6) return L ? L[0] : -1; if (stem === 7) return L ? L[1] : 0;
  return 0;
}
const KlankDrums = { value, hits, NAMES };
if (typeof module !== "undefined") module.exports = KlankDrums; else root.KlankDrums = KlankDrums;
})(this);
