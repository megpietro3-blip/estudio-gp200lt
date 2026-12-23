/* ==== dsp_fit.js (gp200_nam_app, sem alteracoes): ajuste NAM -> estrutura da captura SnapTone, exporta GP200Fit ==== */
/* dsp_fit.js — fit the GP-200 SnapTone Wiener-Hammerstein structure to a NAM model. No dependencies.
 *
 * Pedal structure (see gp200_nam_import_research/REPORT.md, A.2):
 *     x → pre biquad → FIR A (≤1024) → static NL y=A+(1-e^{-k+x}) | -A-(1-e^{k-x}) at 4x OS → post biquad → FIR B (≤1024)
 * Our parameterisation (v2, 2026-12-21; v1 kept in test/legacy/dsp_fit_v1.js):
 *     pre biquad = RESONANT 2nd-order high-pass (fc and Q free, Q ≤ 8), FIR A = 990-tap min-phase "graphic EQ"
 *     (gains at 25 nodes, 1/3 octave 50 Hz..12.8 kHz), NL: A+=k+=1 (unity slope; drive lives in FIR A gain), k- and A- free,
 *     post biquad = DC blocker (fixed, 10 Hz), FIR B = 1024-tap least-squares solution (re-solved at every evaluation),
 *     then a partial 1/3-octave spectral-envelope correction when the fit is poor. 990 + 1024 = all 2014 taps of the blob.
 * Method: synthetic stimuli (pink noise at 5 levels, Karplus-Strong guitar notes/chords, a sweep) at 44.1 kHz →
 *     resampled to the model rate → NAM (nam_engine.js) → back to 44.1 kHz = target. Then (variable projection: FIR B
 *     solved in closed form via Toeplitz/Levinson at every evaluation, error = segment-weighted ESR):
 *     1. global scan of drive × EQ shape × resonant-HPF corner/Q on 8 octave nodes (the error surface is multi-modal);
 *     2. multi-start Levenberg-Marquardt from the 4 best distinct candidates (finite-difference Jacobian of the residual);
 *     3. the 2 best re-expressed on the 25-node grid, LM refine, winner to convergence;
 *     4. FIR B = least squares (+ envelope correction, see step 3 in fitTargets).
 *     Finally the blob parameters are simulated on a SEPARATE validation set and compared with the NAM output
 *     (ESR per segment + 1/3-octave spectral error). REPORT.md has the before/after numbers.
 */
(function (root) {
  'use strict';
  const FS = 44100;                      // pedal DSP rate (LIKELY, see research REPORT A.5)
  const TWO_PI = 2 * Math.PI;

  // ================================================================== FFT (radix-2, in place, complex)
  const fftCache = new Map();
  function fftPlan(n) {
    let p = fftCache.get(n); if (p) return p;
    const lg = Math.round(Math.log2(n)); if (1 << lg !== n) throw new Error('FFT size must be a power of 2');
    const rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) { let r = 0, v = i; for (let b = 0; b < lg; b++) { r = (r << 1) | (v & 1); v >>= 1; } rev[i] = r; }
    const cs = new Float64Array(n / 2), sn = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { cs[i] = Math.cos(TWO_PI * i / n); sn[i] = Math.sin(TWO_PI * i / n); }
    p = { n, rev, cs, sn }; fftCache.set(n, p); return p;
  }
  function fft(re, im, inverse) {
    const n = re.length, { rev, cs, sn } = fftPlan(n);
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    const sgn = inverse ? 1 : -1;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const wr = cs[k], wi = sgn * sn[k];
          const a = i + j, b = a + half;
          const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  const nextPow2 = n => { let m = 1; while (m < n) m <<= 1; return m; };
  /** FFT of a real signal zero-padded to M. Returns {re, im}. */
  function rfftPad(x, M) { const re = new Float64Array(M), im = new Float64Array(M); re.set(x.length > M ? x.subarray(0, M) : x); fft(re, im, false); return { re, im }; }
  /** Linear convolution, first N output samples (N = x.length). */
  function convolve(x, h) {
    const N = x.length, M = nextPow2(N + h.length);
    const X = rfftPad(x, M), H = rfftPad(h, M);
    for (let i = 0; i < M; i++) { const r = X.re[i] * H.re[i] - X.im[i] * H.im[i]; X.im[i] = X.re[i] * H.im[i] + X.im[i] * H.re[i]; X.re[i] = r; }
    fft(X.re, X.im, true);
    return Float64Array.from(X.re.subarray(0, N));
  }

  // ================================================================== resampling (windowed sinc, arbitrary ratio)
  function besselI0(x) { let s = 1, t = 1; for (let k = 1; k < 50; k++) { t *= (x / (2 * k)) ** 2; s += t; if (t < 1e-14 * s) break; } return s; }
  function resample(x, fsIn, fsOut, zeros = 32) {
    if (fsIn === fsOut) return Float64Array.from(x);
    const ratio = fsOut / fsIn, cut = Math.min(1, ratio) * 0.94, beta = 9, i0b = besselI0(beta);
    const nOut = Math.floor(x.length * ratio), y = new Float64Array(nOut);
    const halfW = zeros / cut;                                   // half-width in input samples
    const OS = 256, tab = new Float64Array(Math.ceil(halfW * OS) + 2);
    for (let i = 0; i < tab.length; i++) {
      const t = i / OS; if (t > halfW) { tab[i] = 0; continue; }
      const s = t === 0 ? 1 : Math.sin(Math.PI * cut * t) / (Math.PI * cut * t);
      tab[i] = cut * s * besselI0(beta * Math.sqrt(Math.max(0, 1 - (t / halfW) ** 2))) / i0b;
    }
    const kern = d => { d = Math.abs(d) * OS; const i = d | 0; if (i + 1 >= tab.length) return 0; const f = d - i; return tab[i] * (1 - f) + tab[i + 1] * f; };
    const W = Math.ceil(halfW);
    for (let n = 0; n < nOut; n++) {
      const t = n / ratio, c = Math.floor(t); let acc = 0;
      for (let k = c - W + 1; k <= c + W; k++) if (k >= 0 && k < x.length) acc += x[k] * kern(t - k);
      y[n] = acc;
    }
    return y;
  }

  // ================================================================== biquads (firmware form)
  function biquadRun(c, x) {           // firmware DF-II with its 0.001 / 1000 scaling (numerically ≈ plain DF-II)
    const [b0, b1, b2, a1, a2] = c, y = new Float64Array(x.length); let w1 = 0, w2 = 0;
    for (let n = 0; n < x.length; n++) { const w = 0.001 * x[n] - a1 * w1 - a2 * w2; y[n] = 1000 * (b0 * w + b1 * w1 + b2 * w2); w2 = w1; w1 = w; }
    return y;
  }
  function biquadHP(fc, Q, fs = FS) {   // RBJ cookbook, normalised a0 = 1
    const w = TWO_PI * fc / fs, cw = Math.cos(w), al = Math.sin(w) / (2 * Q), a0 = 1 + al;
    return [(1 + cw) / 2 / a0, -(1 + cw) / a0, (1 + cw) / 2 / a0, -2 * cw / a0, (1 - al) / a0];
  }
  function biquadResp(c, f, fs = FS) {   // complex response at frequency f
    const w = TWO_PI * f / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
    const nr = c[0] + c[1] * c1 + c[2] * c2, ni = -(c[1] * s1 + c[2] * s2), dr = 1 + c[3] * c1 + c[4] * c2, di = -(c[3] * s1 + c[4] * s2);
    const d = dr * dr + di * di; return [(nr * dr + ni * di) / d, (ni * dr - nr * di) / d];
  }

  // ================================================================== min-phase FIR from a dB curve
  const NODE_F = [90, 180, 360, 720, 1440, 2880, 5760, 11520];
  function curveDb(gains, f, nodes = NODE_F) {
    const lf = Math.log(Math.max(f, 1)), l0 = Math.log(nodes[0]), l1 = Math.log(nodes[nodes.length - 1]);
    if (lf <= l0) return gains[0]; if (lf >= l1) return gains[gains.length - 1];
    const p = (lf - l0) / (l1 - l0) * (nodes.length - 1), i = Math.floor(p), t = p - i;
    const s = t * t * (3 - 2 * t);                               // smooth step between nodes
    return gains[i] * (1 - s) + gains[i + 1] * s;
  }
  function minPhaseFir(dbAt, L, nfft = 8192, fs = FS) {
    const re = new Float64Array(nfft), im = new Float64Array(nfft);
    for (let k = 0; k <= nfft / 2; k++) { const v = dbAt(k * fs / nfft) * Math.LN10 / 20; re[k] = v; if (k > 0 && k < nfft / 2) re[nfft - k] = v; }
    fft(re, im, true);                                            // real cepstrum (log|H| is real & even)
    for (let n = 1; n < nfft / 2; n++) { re[n] *= 2; im[n] = 0; } im[0] = 0; im[nfft / 2] = 0;
    for (let n = nfft / 2 + 1; n < nfft; n++) { re[n] = 0; im[n] = 0; }
    fft(re, im, false);
    for (let k = 0; k < nfft; k++) { const m = Math.exp(re[k]), ph = im[k]; re[k] = m * Math.cos(ph); im[k] = m * Math.sin(ph); }
    fft(re, im, true);
    const h = new Float64Array(L), fade = Math.max(8, L >> 3);
    for (let n = 0; n < L; n++) h[n] = re[n] * (n >= L - fade ? 0.5 + 0.5 * Math.cos(Math.PI * (n - (L - fade)) / fade) : 1);
    return h;
  }

  // ================================================================== static NL at 4x oversampling
  function kaiserLowpass(N, fc, beta) {     // fc in cycles/sample (at the filter's own rate)
    const h = new Float64Array(N), M = (N - 1) / 2, i0b = besselI0(beta);
    for (let n = 0; n < N; n++) { const t = n - M; const s = t === 0 ? 2 * fc : Math.sin(TWO_PI * fc * t) / (Math.PI * t); h[n] = s * besselI0(beta * Math.sqrt(1 - (t / M) ** 2)) / i0b; }
    return h;
  }
  const OSF = 4, OS_TAPS = 129, OS_DELAY = (OS_TAPS - 1) / OSF;   // 2 × 64 samples @4x = 32 samples @1x, compensated
  const OS_H = (() => { const h = kaiserLowpass(OS_TAPS, 20500 / (FS * OSF), 9); let s = 0; for (const v of h) s += v; return h.map(v => v / s); })();
  const OS_POLY = Array.from({ length: OSF }, (_, p) => { const a = []; for (let k = p; k < OS_TAPS; k += OSF) a.push(OS_H[k] * OSF); return Float64Array.from(a); });
  function nlCurve(Ap, An, kp, kn) {
    return v => v > 0 ? Ap * (1 - Math.exp(-kp * v)) : -An * (1 - Math.exp(kn * v));
  }
  /** NL at 4x: upsample (polyphase Kaiser FIR) → curve → lowpass+decimate. Output aligned with input (delay removed). */
  // Same filters/math as before, restructured for speed (1.3-2.7x; results equal to ~1e-15): the 4 polyphase branches share one
  // pass over the input, the linear-phase decimator uses its symmetry, and exp() is skipped where the curve is flat to 1 ulp.
  const OS_HALF = OS_H.slice(0, (OS_TAPS - 1) / 2), OS_MID = OS_H[(OS_TAPS - 1) / 2];
  function nlOversampled(u, nl) {
    const N = u.length, [Ap, An, kp, kn] = nl, PAD = Math.ceil(OS_TAPS / OSF);
    const pin = new Float64Array(N + 2 * PAD); pin.set(u, PAD);   // zero padding → no bounds checks in the loops
    const NU = N + PAD, up = new Float64Array(NU * OSF), satP = 40 / kp, satN = -40 / kn;
    const c0 = OS_POLY[0], c1 = OS_POLY[1], c2 = OS_POLY[2], c3 = OS_POLY[3], L0 = c0.length, L1 = c1.length;   // 33, 32, 32, 32 taps
    const f = a => a > 0 ? (a > satP ? Ap : Ap - Ap * Math.exp(-kp * a)) : (a < satN ? -An : An * Math.exp(kn * a) - An);
    for (let n = 0; n < NU; n++) {
      const base = n + PAD; let a0 = 0, a1 = 0, a2 = 0, a3 = 0;
      for (let j = 0; j < L1; j++) { const x = pin[base - j]; a0 += c0[j] * x; a1 += c1[j] * x; a2 += c2[j] * x; a3 += c3[j] * x; }
      for (let j = L1; j < L0; j++) a0 += c0[j] * pin[base - j];
      const o = n * OSF; up[o] = f(a0); up[o + 1] = f(a1); up[o + 2] = f(a2); up[o + 3] = f(a3);
    }
    const y = new Float64Array(N), H = OS_HALF, HL = H.length, T1 = OS_TAPS - 1, D = OS_DELAY * OSF;   // decimate with the same lowpass, drop the 2-filter delay
    for (let n = 0; n < N; n++) {
      const m = n * OSF + D, e = m - T1; let acc = OS_MID * up[m - HL];
      for (let j = 0; j < HL; j++) acc += H[j] * (up[m - j] + up[e + j]);
      y[n] = acc;
    }
    return y;
  }

  // ================================================================== full pedal simulation from blob parameters
  function simulate(P, x) {
    let s = biquadRun(P.pre, x);
    s = convolve(s, Float64Array.from(P.firA));
    s = nlOversampled(s, P.nl);
    s = biquadRun(P.post, s);
    return convolve(s, Float64Array.from(P.firB));
  }

  // ================================================================== least-squares FIR (Toeplitz normal equations)
  function levinson(rho, c, L) {          // same recursion as before, preallocated (no per-order allocations)
    let f = new Float64Array(L), nf = new Float64Array(L); const x = new Float64Array(L);
    f[0] = 1 / rho[0]; x[0] = c[0] / rho[0];
    for (let n = 1; n < L; n++) {
      let ef = 0; for (let i = 0; i < n; i++) ef += rho[n - i] * f[i];
      const den = 1 - ef * ef; if (!(den > 1e-12)) break;
      nf[0] = f[0] / den; for (let i = 1; i < n; i++) nf[i] = (f[i] - ef * f[n - i]) / den; nf[n] = -ef * f[0] / den;
      const t = f; f = nf; nf = t;
      let ex = 0; for (let i = 0; i < n; i++) ex += rho[n - i] * x[i];
      const g = c[n] - ex;
      for (let i = 0; i < n; i++) x[i] += g * f[n - i];
      x[n] = g * f[0];
    }
    return x;
  }
  /** Solve min ||y - h*v||² for causal h of length L. Y = precomputed rfftPad(y, M). Returns {h, err, yy}. */
  function lsFir(v, Y, yy, L, M, ridge = 1e-7) {
    const V = rfftPad(v, M), Z = { re: new Float64Array(M), im: new Float64Array(M) };
    for (let i = 0; i < M; i++) {
      const a = V.re[i] * V.re[i] + V.im[i] * V.im[i];             // |V|² → autocorrelation
      const cr = V.re[i] * Y.re[i] + V.im[i] * Y.im[i];            // conj(V)·Y → cross-correlation r_vy[k] = Σ v[n] y[n+k]
      const ci = V.re[i] * Y.im[i] - V.im[i] * Y.re[i];
      Z.re[i] = a - ci; Z.im[i] = cr;                               // both results are real: one IFFT of (A + i·C)
    }
    fft(Z.re, Z.im, true);
    const rho = Z.re.subarray(0, L).slice(), c = Z.im.subarray(0, L);
    rho[0] *= 1 + ridge; if (!(rho[0] > 0)) return { h: new Float64Array(L), err: yy, yy, V };
    const h = levinson(rho, c, L);
    let hc = 0; for (let i = 0; i < L; i++) hc += h[i] * c[i];
    return { h, err: Math.max(yy - hc, 0), yy, V };
  }

  // ================================================================== stimuli
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function gauss(r) { const u = Math.max(r(), 1e-12), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TWO_PI * v); }
  function pinkNoise(n, seed) {                // Paul Kellet pink filter, then 60 Hz high-pass / 9 kHz low-pass, unit RMS
    const r = rng(seed), y = new Float64Array(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = gauss(r);
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      y[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926;
    }
    let s = biquadRun(biquadHP(60, 0.707), y);
    const w = TWO_PI * 9000 / FS, cw = Math.cos(w), al = Math.sin(w) / (2 * 0.707), a0 = 1 + al;
    s = biquadRun([(1 - cw) / 2 / a0, (1 - cw) / a0, (1 - cw) / 2 / a0, -2 * cw / a0, (1 - al) / a0], s);
    return normRms(s, 1);
  }
  function normRms(x, target) { let e = 0; for (const v of x) e += v * v; const g = target / Math.sqrt(e / x.length || 1); for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
  function normPeak(x, target) { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); const g = target / (p || 1); for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
  /** Karplus-Strong plucked string with pick brightness and body-ish damping. */
  function pluck(out, start, f0, amp, dur, r, bright = 0.5) {
    const P = Math.max(2, Math.round(FS / f0)), buf = new Float64Array(P);
    let lp = 0; for (let i = 0; i < P; i++) { lp = lp + bright * (gauss(r) - lp); buf[i] = lp; }
    let m = 0; for (const v of buf) m += v; m /= P; for (let i = 0; i < P; i++) buf[i] -= m;
    const decay = Math.pow(0.001, 1 / (dur * f0)), n = Math.min(out.length - start, Math.round(dur * FS));
    let idx = 0, prev = 0;
    for (let i = 0; i < n; i++) {
      const cur = buf[idx], nxt = (cur + prev) * 0.5 * decay; prev = cur; buf[idx] = nxt; idx = (idx + 1) % P;
      out[start + i] += amp * cur * (i < 32 ? i / 32 : 1);
    }
  }
  const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
  function guitarPhrase(seconds, seed, peakDb) {
    const r = rng(seed), x = new Float64Array(Math.round(seconds * FS));
    const chords = [[40, 47, 52], [43, 50, 55], [45, 52, 57], [38, 45, 50, 54], [40, 47, 52, 55, 59, 64]];
    let t = 0;
    while (t < seconds - 0.3) {
      const kind = r();
      if (kind < 0.45) {                                   // power chord, palm-muted or ringing
        const ch = chords[Math.floor(r() * chords.length)], mute = r() < 0.5, dur = mute ? 0.18 : 0.9;
        ch.forEach((m, i) => pluck(x, Math.round((t + i * 0.008) * FS), midiHz(m), 0.6, dur, r, mute ? 0.25 : 0.6));
        t += mute ? 0.14 + r() * 0.06 : 0.45 + r() * 0.3;
      } else {                                             // single notes (lead)
        const m = 52 + Math.floor(r() * 24); pluck(x, Math.round(t * FS), midiHz(m), 0.5 + 0.5 * r(), 0.6, r, 0.4 + 0.4 * r());
        t += 0.12 + r() * 0.2;
      }
    }
    return normPeak(x, Math.pow(10, peakDb / 20));
  }
  function logSweep(seconds, rmsDb, f0 = 50, f1 = 10000) {
    const n = Math.round(seconds * FS), x = new Float64Array(n), k = Math.log(f1 / f0), a = Math.SQRT2 * Math.pow(10, rmsDb / 20);
    for (let i = 0; i < n; i++) { const t = i / FS, w = Math.min(1, t / 0.01, (seconds - t) / 0.01); x[i] = a * w * Math.sin(TWO_PI * f0 * seconds / k * (Math.exp(t / seconds * k) - 1)); }
    return x;
  }
  /** Concatenate segments with silence gaps. Returns {x, segs:[{name,start,end}]}. */
  function assemble(list, gapS = 0.16) {
    const gap = Math.round(gapS * FS); let n = gap; list.forEach(s => n += s.x.length + gap);
    const x = new Float64Array(n), segs = []; let p = gap;
    list.forEach(s => { x.set(s.x, p); segs.push({ name: s.name, start: p, end: p + s.x.length + gap }); p += s.x.length + gap; });
    return { x, segs };
  }
  const dbAmp = d => Math.pow(10, d / 20);
  function stimuli(kind) {
    // training set is kept ≤ 2.94 s so its FFTs are 2^17 points (speed); validation is longer, other seeds/levels.
    const v = kind === 'valid', sd = v ? 1000 : 0, T = v ? 0.3 : 0.18;
    const noise = (db, dur, seed) => normRms(pinkNoise(Math.round(dur * FS), seed + sd), dbAmp(db));
    return assemble([
      { name: 'ruído rosa ' + (v ? -62 : -58) + ' dBFS', x: noise(v ? -62 : -58, T, 10) },
      { name: 'ruído rosa ' + (v ? -42 : -46) + ' dBFS', x: noise(v ? -42 : -46, T, 11) },
      { name: 'ruído rosa ' + (v ? -30 : -34) + ' dBFS', x: noise(v ? -30 : -34, T, 12) },
      { name: 'ruído rosa ' + (v ? -18 : -22) + ' dBFS', x: noise(v ? -18 : -22, T, 13) },
      { name: 'ruído rosa ' + (v ? -8 : -10) + ' dBFS', x: noise(v ? -8 : -10, T, 14) },
      { name: 'guitarra sintética (pico ' + (v ? -6 : -10) + ' dBFS)', x: guitarPhrase(v ? 2.2 : 0.8, 21 + sd, v ? -6 : -10) },
      { name: 'guitarra sintética (pico ' + (v ? -24 : -20) + ' dBFS)', x: guitarPhrase(v ? 1.2 : 0.45, 31 + sd, v ? -24 : -20) },
      { name: 'varredura log ' + (v ? -20 : -28) + ' dBFS', x: logSweep(v ? 0.6 : 0.3, v ? -20 : -28) },
    ], v ? 0.12 : 0.05);
  }

  // ================================================================== target rendering through the NAM model
  async function renderTarget(model, x, onProg) {
    const sr = model.sampleRate;
    const xin = Float32Array.from(resample(x, FS, sr));
    const y = await model.process(xin, onProg);
    let out = resample(y, sr, FS);
    if (out.length < x.length) { const z = new Float64Array(x.length); z.set(out); out = z; } else out = out.slice(0, x.length);
    return out;
  }

  // ================================================================== metrics
  function thirdOctaveSpectrum(x, a, b) {               // long-term power per 1/3-octave band, 50 Hz .. 16 kHz
    const N = 4096, win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(TWO_PI * i / N);
    const P = new Float64Array(N / 2 + 1); let cnt = 0;
    for (let s = a; s + N <= b; s += N / 2) {
      const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[s + i] * win[i];
      fft(re, im, false); for (let k = 0; k <= N / 2; k++) P[k] += re[k] * re[k] + im[k] * im[k]; cnt++;
    }
    const bands = []; for (let fc = 50; fc <= 16000; fc *= Math.pow(2, 1 / 3)) {
      const lo = fc / Math.pow(2, 1 / 6), hi = fc * Math.pow(2, 1 / 6); let e = 0;
      for (let k = Math.ceil(lo * N / FS); k <= Math.min(N / 2, Math.floor(hi * N / FS)); k++) e += P[k];
      bands.push({ fc, db: 10 * Math.log10(e / Math.max(cnt, 1) + 1e-30) });
    }
    return bands;
  }
  function metrics(yT, yF, segs) {
    const rows = []; let E = 0, S = 0;
    for (const sg of segs) {
      let e = 0, s = 0, sf = 0;
      for (let n = sg.start; n < sg.end; n++) { const d = yT[n] - yF[n]; e += d * d; s += yT[n] * yT[n]; sf += yF[n] * yF[n]; }
      E += e; S += s;
      const bt = thirdOctaveSpectrum(yT, sg.start, sg.end), bf = thirdOctaveSpectrum(yF, sg.start, sg.end);
      const peak = Math.max(...bt.map(b => b.db)); let d2 = 0, nb = 0;
      bt.forEach((b, i) => { if (b.db > peak - 40) { const d = bf[i].db - b.db; d2 += d * d; nb++; } });   // bands within 40 dB of the peak
      const len = sg.end - sg.start;
      rows.push({ name: sg.name, esr: e / (s || 1e-30), specDb: Math.sqrt(d2 / Math.max(nb, 1)),
        levelT: 10 * Math.log10(s / len + 1e-30), levelF: 10 * Math.log10(sf / len + 1e-30), bandsT: bt, bandsF: bf });
    }
    return { esr: E / (S || 1e-30), rows };
  }

  // ================================================================== Nelder-Mead (adaptive coefficients, Gao & Han 2012 — better than
  // the textbook 1/2/0.5/0.5 set once the dimension is > ~5; the old fitter used the textbook set in 11 dimensions)
  async function nelderMead(f, x0, step, opts) {
    const n = x0.length, maxEval = opts.maxEval || 400, tick = opts.tick || (() => {}), ftol = opts.ftol || 1e-5;
    const aE = 1 + 2 / n, aC = 0.75 - 1 / (2 * n), aS = 1 - 1 / n;
    let pts = [x0.slice()]; for (let i = 0; i < n; i++) { const p = x0.slice(); p[i] += step[i]; pts.push(p); }
    let vals = []; for (let i = 0; i < pts.length; i++) { vals.push(i === 0 && opts.f0 != null ? opts.f0 : f(pts[i])); await tick(); }
    let evals = n + (opts.f0 != null ? 0 : 1);
    while (evals < maxEval) {
      const ord = vals.map((v, i) => i).sort((a, b) => vals[a] - vals[b]); pts = ord.map(i => pts[i]); vals = ord.map(i => vals[i]);
      if (Math.abs(vals[n] - vals[0]) <= ftol * Math.abs(vals[0]) + 1e-12) break;
      const c = new Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += pts[i][j] / n;
      const lin = (a, t) => c.map((v, j) => v + t * (a[j] - v));
      const xr = lin(pts[n], -1), fr = f(xr); evals++; await tick();
      if (fr < vals[0]) { const xe = lin(pts[n], -aE), fe = f(xe); evals++; await tick(); if (fe < fr) { pts[n] = xe; vals[n] = fe; } else { pts[n] = xr; vals[n] = fr; } }
      else if (fr < vals[n - 1]) { pts[n] = xr; vals[n] = fr; }
      else {
        const xc = fr < vals[n] ? lin(pts[n], -aC) : lin(pts[n], aC), fc = f(xc); evals++; await tick();
        if (fc < Math.min(fr, vals[n])) { pts[n] = xc; vals[n] = fc; }
        else { for (let i = 1; i <= n && evals < maxEval; i++) { pts[i] = pts[i].map((v, j) => pts[0][j] + aS * (v - pts[0][j])); vals[i] = f(pts[i]); evals++; await tick(); } }
      }
    }
    let bi = 0; for (let i = 1; i < vals.length; i++) if (vals[i] < vals[bi]) bi = i;
    return { x: pts[bi], f: vals[bi], evals };
  }

  // ================================================================== the fitter
  const POST_DC = biquadHP(10, 0.5);
  const LEN_A = 990, LEN_B = 1024;        // 990 + 1024 = 2014 taps = the whole 8 KB blob (the old fitter left 478 taps unused)
  const NODES_COARSE = NODE_F;            // 8 octave nodes: global search
  const NODES_FINE = Array.from({ length: 25 }, (_, i) => Math.round(50 * Math.pow(2, i / 3)));   // 1/3-octave 50 Hz..12.8 kHz: final fit
  const Q_MIN = 0.35, Q_MAX = 8;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  // parameter vector p: [log(hpfHz), log(hpfQ), node gains dB ×K, log(k-), log(A-)]
  //   pre biquad = RESONANT 2nd-order high-pass (fc AND Q free, Q up to 8 → can be a sharp presence peak + tight low cut);
  //   FIR A = min-phase curve through K node gains (smooth-step in log f); NL A+=k+=1 (scale lives in FIR A/B), A−, k− free.
  function paramsToBlob(p, firB, cfg) {
    cfg = cfg || {}; const nodes = cfg.nodes || NODES_FINE, K = nodes.length, lenA = cfg.lenA || LEN_A, u = unpack(p, nodes);
    return { pre: biquadHP(u.hpfHz, u.hpfQ), firA: minPhaseFir(f => curveDb(u.nodeDb, f, nodes), lenA, 16384), nl: [1, u.Aneg, 1, u.kneg], post: POST_DC, firB: firB || [1] };
  }
  function unpack(p, nodes) {
    const K = nodes.length;
    return { hpfHz: clamp(Math.exp(p[0]), 10, 2000), hpfQ: clamp(Math.exp(p[1]), Q_MIN, Q_MAX), nodeHz: nodes, nodeDb: p.slice(2, 2 + K),
      kneg: clamp(Math.exp(p[2 + K]), 0.02, 60), Aneg: clamp(Math.exp(p[3 + K]), 0.02, 50) };
  }
  /** Same pre-EQ curve re-expressed on another node set (coarse → fine). */
  function regrid(p, from, to) {
    const K = from.length, g = p.slice(2, 2 + K);
    return [p[0], p[1]].concat(to.map(f => curveDb(g, f, from)), [p[2 + K], p[3 + K]]);
  }

  /** log-frequency smoothed power spectrum ratio → dB correction curve (function of Hz). */
  function spectralCorrection(yRef, yMod, M, octWidth, maxUp, maxDown) {
    const A = rfftPad(yRef, M), B = rfftPad(yMod, M), half = M / 2;
    const ca = new Float64Array(half + 2), cb = new Float64Array(half + 2);           // cumulative sums → O(1) band power
    for (let k = 0; k <= half; k++) { ca[k + 1] = ca[k] + A.re[k] * A.re[k] + A.im[k] * A.im[k]; cb[k + 1] = cb[k] + B.re[k] * B.re[k] + B.im[k] * B.im[k]; }
    const grid = [], gdb = [], r = Math.pow(2, octWidth / 2);
    for (let f = 25; f <= 20000; f *= Math.pow(2, 1 / 24)) {
      const k0 = Math.max(1, Math.floor(f / r * M / FS)), k1 = Math.min(half, Math.max(k0 + 1, Math.ceil(f * r * M / FS)));
      const ea = ca[k1 + 1] - ca[k0], eb = cb[k1 + 1] - cb[k0];
      grid.push(Math.log(f)); gdb.push(clamp(10 * Math.log10((ea + 1e-30) / (eb + 1e-30)), -maxDown, maxUp));
    }
    return f => {
      const lf = Math.log(Math.max(f, 1)); if (lf <= grid[0]) return gdb[0]; if (lf >= grid[grid.length - 1]) return gdb[gdb.length - 1];
      const p = (lf - grid[0]) / (grid[grid.length - 1] - grid[0]) * (grid.length - 1), i = Math.floor(p), t = p - i;
      return gdb[i] * (1 - t) + gdb[Math.min(i + 1, gdb.length - 1)] * t;
    };
  }
  function truncFade(h, L, fade = 64) {
    const o = new Float64Array(L); for (let n = 0; n < Math.min(L, h.length); n++) o[n] = h[n] * (n >= L - fade ? 0.5 + 0.5 * Math.cos(Math.PI * (n - (L - fade) + 1) / (fade + 1)) : 1);
    return o;
  }

  /** NAM renders of the training and validation stimuli (the slow, model-dependent part). */
  async function renderTargets(model, say) {
    say = say || (() => {}); const yieldUI = () => new Promise(r => setTimeout(r, 0));
    const tr = stimuli('train'), va = stimuli('valid');
    say(0.01, 'rodando a rede neural (treino)…'); await yieldUI();
    const yTr = await renderTarget(model, tr.x, async f => { say(0.01 + 0.13 * f, 'rede neural: sinais de treino ' + Math.round(f * 100) + '%'); await yieldUI(); });
    say(0.14, 'rodando a rede neural (validação)…'); await yieldUI();
    const yVa = await renderTarget(model, va.x, async f => { say(0.14 + 0.16 * f, 'rede neural: sinais de validação ' + Math.round(f * 100) + '%'); await yieldUI(); });
    // the model's constant output offset (zero input) cannot be represented by the pedal → remove it from the targets
    const dc = yTr[Math.max(0, tr.segs[0].start - 200)];
    for (let i = 0; i < yTr.length; i++) yTr[i] -= dc; for (let i = 0; i < yVa.length; i++) yVa[i] -= dc;
    return { tr, va, yTr, yVa };
  }

  /** Gaussian elimination with partial pivoting (small dense systems). */
  function solveDense(A, b) {
    const n = b.length, a = A.map((row, i) => row.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[piv][c])) piv = r;
      const t = a[c]; a[c] = a[piv]; a[piv] = t; const d = a[c][c] || 1e-300;
      for (let r = c + 1; r < n; r++) { const m = a[r][c] / d; if (m) for (let k = c; k <= n; k++) a[r][k] -= m * a[c][k]; }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / (a[r][r] || 1e-300); }
    return x;
  }

  /**
   * fitTargets({tr, va, yTr, yVa}, opts) → fit result.
   * opts: onProgress(fraction 0..1 of the fit stage, text), maxEval (evaluation budget, default 1100), starts (default 4),
   *       specMatch (0..1: strength of the FIR-B spectral-envelope correction; default 'auto' = 0 when the
   *       least-squares fit is good, rising to 0.5 when its weighted ESR is ≥ 0.2, see step 3), nodes (final node set), lenA,
   *       betaSweep (array of specMatch values: extra validation metrics for each, for tests).
   */
  async function fitTargets(T, opts = {}) {
    const say = opts.onProgress || (() => {}), yieldUI = () => new Promise(r => setTimeout(r, 0));
    const t0 = Date.now(), { tr, va, yTr, yVa } = T;
    const fine = opts.nodes || NODES_FINE, coarse = opts.coarseNodes || (fine.length > NODES_COARSE.length ? NODES_COARSE : fine), lenA = opts.lenA || LEN_A;
    const maxEval = opts.maxEval || 1100, nStarts = opts.starts || 4, specOpt = opts.specMatch == null ? 'auto' : opts.specMatch;
    const deadband = opts.specDeadband == null ? 0 : opts.specDeadband, smooth = opts.smooth == null ? 0 : opts.smooth, specRef = opts.specRef || 'all';

    // ---- segment weights (sqrt-equalised so quiet segments still count), weighted target spectrum
    const N = tr.x.length, M = nextPow2(N + LEN_B), half = M / 2;
    const wts = new Float64Array(N).fill(1); let totE = 0; for (const v of yTr) totE += v * v; const rmsAll = Math.sqrt(totE / N);
    for (const sg of tr.segs) { let e = 0; for (let n = sg.start; n < sg.end; n++) e += yTr[n] * yTr[n]; const r = Math.sqrt(e / (sg.end - sg.start)) || rmsAll; const w = Math.sqrt(rmsAll / r); for (let n = sg.start; n < sg.end; n++) wts[n] = w; }
    const yW = yTr.map((v, i) => v * wts[i]); let yy = 0; for (const v of yW) yy += v * v;
    const Yw = rfftPad(yW, M), X = rfftPad(tr.x, M);
    const C1 = new Float64Array(half + 1), S1 = new Float64Array(half + 1), C2 = new Float64Array(half + 1), S2 = new Float64Array(half + 1);
    for (let k = 0; k <= half; k++) { const w = TWO_PI * k / M; C1[k] = Math.cos(w); S1[k] = Math.sin(w); C2[k] = Math.cos(2 * w); S2[k] = Math.sin(2 * w); }

    // ---- objective: pre(biquad+FIR A) → NL(4x) → DC block → weighted → LS FIR B (variable projection) → weighted ESR
    const Hre = new Float64Array(M), Him = new Float64Array(M);
    let ev = 0, best = { p: null, e: Infinity, nodes: null }, phase = '';
    const evalP = (p, nodes) => {
      const P = paramsToBlob(p, null, { nodes, lenA }), A = rfftPad(P.firA, M), [b0, b1, b2, a1, a2] = P.pre;
      for (let k = 0; k <= half; k++) {
        const nr = b0 + b1 * C1[k] + b2 * C2[k], ni = -(b1 * S1[k] + b2 * S2[k]), dr = 1 + a1 * C1[k] + a2 * C2[k], di = -(a1 * S1[k] + a2 * S2[k]);
        const d = dr * dr + di * di, br = (nr * dr + ni * di) / d, bi = (ni * dr - nr * di) / d;
        const hr = A.re[k] * br - A.im[k] * bi, hi = A.re[k] * bi + A.im[k] * br;
        Hre[k] = X.re[k] * hr - X.im[k] * hi; Him[k] = X.re[k] * hi + X.im[k] * hr;
        if (k > 0 && k < half) { Hre[M - k] = Hre[k]; Him[M - k] = -Him[k]; }
      }
      fft(Hre, Him, true);
      let v = nlOversampled(Hre.subarray(0, N), P.nl); v = biquadRun(P.post, v);
      for (let i = 0; i < N; i++) v[i] *= wts[i];
      const r = lsFir(v, Yw, yy, LEN_B, M), e = r.err / yy;
      ev++; if (e < best.e) best = { p: p.slice(), e, nodes };
      return { e: e >= 0 ? e : 10, h: r.h, v, V: r.V };
    };
    const tStart = Date.now();
    const tick = async (force) => {
      if (!force && ev % 3) return;
      const frac = Math.min(1, ev / maxEval), dt = (Date.now() - tStart) / 1000, eta = ev > 15 ? Math.max(0, dt / ev * (maxEval - ev)) : null;
      say(0.02 + 0.88 * frac, phase + ' · ' + ev + '/~' + maxEval + ' avaliações · ESR(treino, ponderado) = ' + best.e.toFixed(4) + (eta != null ? ' · faltam ~' + Math.ceil(eta) + ' s' : ''));
      await yieldUI();
    };

    // ---- 1. coarse global scan (8 octave nodes): drive level, then pre-EQ shape × resonant-HPF corner/Q. The error surface of a
    // saturated amp is MULTI-MODAL (which frequencies dominate the clipping decides the zero crossings), so a single local
    // search from a flat EQ (what the v1 fitter did) lands in whatever basin is nearest.
    phase = 'ajuste: varredura global (drive, EQ, ressonância)'; say(0.01, phase + '…'); await yieldUI();
    const K0 = coarse.length;
    const mk = (drive, shape, hpf, Q) => { const p = [Math.log(hpf), Math.log(Q)]; for (let i = 0; i < K0; i++) p.push(drive + shape(coarse[i])); p.push(0, 0); return p; };
    const lg = f => Math.log2(f / 800);
    const shapes = [f => 0, f => -5 * lg(f), f => 12 * Math.exp(-lg(f) * lg(f) / 1.5) - 4];
    const cands = [];
    const tryP = async p => { const e = evalP(p, coarse).e; cands.push({ p, e }); await tick(); return e; };
    for (let d = -12; d <= 84; d += 6) await tryP(mk(d, shapes[0], 60, 0.707));
    const eInit = Math.min(...cands.map(c => c.e));
    const drives = cands.map((c, i) => ({ e: c.e, d: -12 + 6 * i })).sort((a, b) => a.e - b.e).slice(0, 2).map(c => c.d);
    for (const d of drives) for (const shape of shapes) for (const hpf of [40, 150, 400, 800, 1200, 1800]) for (const Q of [0.707, 2, 4]) {
      if (shape === shapes[0] && hpf === 60) continue; await tryP(mk(d, shape, hpf, Q));
    }
    cands.sort((a, b) => a.e - b.e);
    const starts = [];
    const dist = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i]) / (i >= 2 && i < 2 + K0 ? 6 : 0.4)); return d; };
    for (const c of cands) { if (starts.length >= nStarts) break; if (starts.every(s => dist(c.p, s.p) >= 1)) starts.push(c); }

    // ---- 2. Levenberg-Marquardt on the variable-projection residual r(p) = y − FIR_B*(p)·v(p) (Golub-Pereyra). The residual is
    // smooth in p, so a forward-difference Jacobian (one evaluation per parameter) + damped Gauss-Newton steps converge in
    // ~5-15 iterations — far fewer evaluations than Nelder-Mead, and it keeps working with 25+ parameters.
    const bounds = K => ({
      lo: [Math.log(10), Math.log(Q_MIN)].concat(new Array(K).fill(-40), [Math.log(0.02), Math.log(0.02)]),
      hi: [Math.log(2000), Math.log(Q_MAX)].concat(new Array(K).fill(120), [Math.log(60), Math.log(50)]),
      dstep: [0.01, 0.01].concat(new Array(K).fill(0.1), [0.01, 0.01]),
      maxStep: [0.6, 0.6].concat(new Array(K).fill(10), [0.6, 0.6]) });
    // optional roughness penalty on the node gains (2nd differences, dB): extra residual rows, keeps the fine EQ from over-fitting
    const wSm = Math.sqrt(smooth * yy);
    const resid = (p, nodes) => {
      const K = nodes.length, nReg = wSm > 0 && K > 2 ? K - 2 : 0;
      const o = evalP(p, nodes), Hb = rfftPad(o.h, M), V = o.V;      // ŷ = v * h via the spectrum lsFir already computed
      for (let k = 0; k < M; k++) { const t = V.re[k] * Hb.re[k] - V.im[k] * Hb.im[k]; Hb.im[k] = V.re[k] * Hb.im[k] + V.im[k] * Hb.re[k]; Hb.re[k] = t; }
      fft(Hb.re, Hb.im, true);
      const yh = Hb.re, r = new Float64Array(N + nReg); let s = 0;
      for (let i = 0; i < N; i++) { const d = yW[i] - yh[i]; r[i] = d; s += d * d; }
      for (let i = 0; i < nReg; i++) { const d = wSm * (p[2 + i] - 2 * p[3 + i] + p[4 + i]); r[N + i] = d; s += d * d; }
      return { r, f: s / yy };
    };
    const lm = async (p0, nodes, maxIt, evEnd, label) => {
      const nP = nodes.length + 4, { lo, hi, dstep, maxStep } = bounds(nodes.length), proj = p => p.map((v, i) => clamp(v, lo[i], hi[i]));
      let p = proj(p0), R = resid(p, nodes), lam = 1e-3, J = new Array(nP);
      for (let it = 0; it < maxIt && ev + nP + 2 <= evEnd; it++) {
        phase = label + ', iteração ' + (it + 1);
        for (let j = 0; j < nP; j++) {                 // forward-difference Jacobian (float32 columns to save memory)
          const q = p.slice(); q[j] = p[j] + dstep[j] <= hi[j] ? p[j] + dstep[j] : p[j] - dstep[j];
          const Rj = resid(q, nodes), inv = 1 / (q[j] - p[j]), NR = R.r.length, col = new Float32Array(NR);
          for (let i = 0; i < NR; i++) col[i] = (Rj.r[i] - R.r[i]) * inv;
          J[j] = col; await tick();
        }
        const A = Array.from({ length: nP }, () => new Array(nP).fill(0)), g = new Array(nP).fill(0);
        for (let a = 0; a < nP; a++) {
          const ja = J[a], NR = ja.length; let s = 0; for (let i = 0; i < NR; i++) s += ja[i] * R.r[i]; g[a] = s;
          for (let b = a; b < nP; b++) { const jb = J[b]; let t = 0; for (let i = 0; i < NR; i++) t += ja[i] * jb[i]; A[a][b] = A[b][a] = t; }
        }
        let accepted = false, rel = 0;
        for (let tries = 0; tries < 6 && ev < evEnd + 4; tries++) {
          const Ad = A.map((row, i) => row.map((v, j) => i === j ? v * (1 + lam) + 1e-9 * (Math.abs(A[i][i]) + 1e-30) : v));
          let d = solveDense(Ad, g.map(v => -v)), sc = 1;
          for (let j = 0; j < nP; j++) if (Number.isFinite(d[j])) sc = Math.max(sc, Math.abs(d[j]) / maxStep[j]); else d[j] = 0;
          const q = proj(p.map((v, j) => v + d[j] / sc)), Rq = resid(q, nodes); await tick(true);
          if (Rq.f < R.f) { rel = (R.f - Rq.f) / R.f; p = q; R = Rq; lam = Math.max(lam / 4, 1e-7); accepted = true; break; }
          lam *= 6;
        }
        if (!accepted || rel < 3e-4) break;
      }
      J = null; return { x: p, f: R.f, nodes };
    };
    // 2a. every start, coarse nodes, a few iterations
    const budgetB = ev + Math.round((maxEval - ev) * 0.38), resB = [];
    for (let i = 0; i < starts.length; i++)
      resB.push(await lm(starts[i].p, coarse, 6, ev + Math.floor((budgetB - ev) / (starts.length - i)), 'Levenberg-Marquardt, partida ' + (i + 1) + '/' + starts.length));
    resB.sort((a, b) => a.f - b.f);
    // 2b. the two best basins re-expressed on the fine (1/3-octave) node grid, a few iterations each, then the winner to convergence
    let resC = [];
    if (fine !== coarse) {
      const top = resB.slice(0, 2), budgetC = ev + Math.round((maxEval - ev) * 0.4);
      for (let i = 0; i < top.length; i++)
        resC.push(await lm(regrid(top[i].x, coarse, fine), fine, 3, ev + Math.floor((budgetC - ev) / (top.length - i)), 'refino 1/3 de oitava, candidato ' + (i + 1) + '/' + top.length));
    } else resC = resB.slice(0, 1);
    resC.sort((a, b) => a.f - b.f);
    const final = await lm(resC[0].x, fine, 30, maxEval, 'refino final 1/3 de oitava');
    const pBest = final.x;                              // LM only ever accepts improvements of its (regularised) objective
    say(0.91, 'ajuste: FIR B (mínimos quadrados + correção de envelope espectral)…'); await yieldUI();

    // ---- 3. FIR B. The least-squares (Wiener) FIR is the minimum-ESR choice, but where the pedal's single saturator is only
    // partially coherent with the amp (fizz above ~4 kHz, sub-bass of a high-gain amp) the Wiener solution SHRINKS that band by
    // the coherence γ²: the capture comes out dull and quiet. A correction of the long-term 1/3-octave envelope towards the NAM's,
    // in dB × β (min-phase, Wiener phase kept), trades a little ESR for a much closer tone/level (see REPORT.md).
    const fin = evalP(pBest, fine), eLS = fin.e;
    const guitarMask = new Float64Array(N); for (const sg of tr.segs) if (/guitarra/.test(sg.name)) guitarMask.fill(1, sg.start, sg.end);
    const masked = (x, mk) => mk ? x.map((v, i) => v * mk[i]) : x;
    const firBfor = (b, db, ref) => {
      let hB = fin.h; const mk = (ref || specRef) === 'guitar' ? guitarMask : null, yRef = masked(yW, mk);
      if (b > 0) for (let it = 0; it < 2; it++) {     // dead band: envelope errors smaller than ±db dB are left to the least-squares FIR
        const g = spectralCorrection(yRef, masked(convolve(fin.v, hB), mk), M, 1 / 3, 18, 12), gc = f => { const v = g(f), a = Math.abs(v) - db; return a > 0 ? b * Math.sign(v) * a : 0; };
        hB = truncFade(convolve(hB, minPhaseFir(gc, 2048, 16384)), LEN_B);   // first LEN_B samples = L2-optimal truncation
        db = 0.5 * db;
      }
      return Array.from(hB, v => Math.fround(v));
    };
    // Strength: the Wiener shrinkage is only significant when the least-squares fit leaves a lot of error energy (coherence well
    // below 1). For a good fit (weighted ESR ≲ 0.1, e.g. Randall SATAN) the correction would mostly add ESR for ~0.3 dB of envelope,
    // so 'auto' ramps β from 0 at ESR 0.10 to 0.5 at ESR 0.20 (MudKiller: halves the dB deficit, see REPORT.md for the trade-off).
    const beta = specOpt === 'auto' ? 0.5 * clamp((eLS - 0.10) / 0.10, 0, 1) : +specOpt;
    const params = paramsToBlob(pBest, firBfor(beta, deadband), { nodes: fine, lenA });
    params.firA = Array.from(params.firA, v => Math.fround(v));

    // ---- 4. simulate the packed parameters on train + validation; compare with NAM
    say(0.93, 'simulando a captura da pedaleira (validação)…'); await yieldUI();
    const fTr = simulate(params, tr.x), fVa = simulate(params, va.x);
    const mTr = metrics(yTr, fTr, tr.segs), mVa = metrics(yVa, fVa, va.segs);
    let eFin = 0; for (let i = 0; i < N; i++) { const d = (yTr[i] - fTr[i]) * wts[i]; eFin += d * d; }
    const betaSweep = (opts.betaSweep || []).map(b => { b = typeof b === 'number' ? { beta: b, deadband: 0 } : b; const P2 = Object.assign({}, params, { firB: firBfor(b.beta, b.deadband || 0, b.ref) }), m = metrics(yVa, simulate(P2, va.x), va.segs); return { beta: b.beta, deadband: b.deadband || 0, ref: b.ref || specRef, valid: m }; });
    say(1, 'pronto'); await yieldUI();
    return {
      params,
      fit: Object.assign(unpack(pBest, fine), { p: pBest, lenA, lenB: LEN_B, starts: starts.length, specMatch: beta,
        trainWeightedEsrInit: eInit, trainWeightedEsr: best.e, trainWeightedEsrLS: eLS, trainWeightedEsrFinal: eFin / yy,
        evals: ev, seconds: (Date.now() - t0) / 1000 }),
      metrics: { train: mTr, valid: mVa }, betaSweep,
      audio: { fs: FS, x: va.x, yNam: yVa, yFit: fVa, segs: va.segs },
    };
  }

  /**
   * fitNam(model, {onProgress(fraction, text), maxEval, starts, specMatch}) → {params, fit, metrics:{train, valid}, audio:{x, yNam, yFit}}
   * model = nam_engine loadNam() result.
   */
  async function fitNam(model, opts = {}) {
    const say = opts.onProgress || (() => {});
    const T = await renderTargets(model, (f, t) => say(f, t));
    return fitTargets(T, Object.assign({}, opts, { onProgress: (f, t) => say(0.30 + 0.70 * f, t) }));
  }

  const api = { FS, fft, convolve, resample, biquadRun, biquadHP, biquadResp, minPhaseFir, curveDb, nlOversampled, nlCurve, simulate,
    levinson, lsFir, stimuli, renderTarget, renderTargets, metrics, nelderMead, fitNam, fitTargets, paramsToBlob, regrid, thirdOctaveSpectrum,
    spectralCorrection, LEN_A, LEN_B, NODE_F, NODES_COARSE, NODES_FINE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GP200Fit = api;
})(typeof self !== 'undefined' ? self : this);
