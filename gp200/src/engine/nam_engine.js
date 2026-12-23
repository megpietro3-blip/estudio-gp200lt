/* ==== nam_engine.js (gp200_nam_app, sem alteracoes): rede neural do .nam em JS, exporta NamEngine ==== */
/* nam_engine.js — pure-JS forward pass for Neural Amp Modeler (.nam) WaveNet models. No dependencies.
 *
 * Supported:
 *   - "WaveNet" (classic: gated tanh/sigmoid, 1x1 head rechannel, any number of layer arrays)
 *   - "WaveNet" new-style ("A2"): per-layer kernel_sizes / activations / gating_mode, bottleneck, layer1x1, head1x1,
 *     layer-array head convolution with kernel > 1, FiLM blocks present but inactive
 *   - "SlimmableContainer": the LAST submodel (max_value ≥ 1, the full-size one) is used
 * Anything else (LSTM, ConvNet, Linear, active FiLM, grouped convs, post-stack head, slimmable layers, unknown
 * activations) throws NamUnsupported with a message naming the feature.
 *
 * Math follows NeuralAmpModelerCore (NAM/wavenet/model.cpp, detail.h, conv1d.cpp; MIT, (c) 2023 Steven Atkinson):
 *   Conv1D weights are flattened [out][in][k]; tap k multiplies x[t - (K-1-k)*dilation]; bias after all taps.
 *   Conv1x1 weights [out][in] then bias. Per layer-array: rechannel(no bias), layers{conv(+b), mixin(no b),
 *   layer1x1(+b, if active), head1x1(+b, if active)}, head_rechannel conv; finally ONE float = head_scale.
 *   Layer: z = conv(u) + mixin(x_cond); a = act(z) (gated: act(top)*sigmoid(bottom)); head_acc += head1x1(a) or a;
 *   u = u + layer1x1(a). Array output to next array: residual u (layer input) and head_rechannel(head_acc).
 *   y = head_scale * last head output.
 * Processing is offline: the whole signal is processed one layer at a time (zero initial history, like the
 * Python trainer's zero padding).
 */
(function (root) {
  'use strict';

  class NamUnsupported extends Error { constructor(m) { super(m); this.name = 'NamUnsupported'; } }

  // ------------------------------------------------------------------ activations
  function makeAct(spec, where) {
    let type = spec, p = {};
    if (spec && typeof spec === 'object') { type = spec.type || spec.name; p = spec; }
    type = String(type || '');
    switch (type.toLowerCase()) {
      case 'tanh': case 'fasttanh': return Math.tanh;
      case 'relu': return v => v > 0 ? v : 0;
      case 'leakyrelu': { const s = p.negative_slope !== undefined ? +p.negative_slope : 0.01; return v => v > 0 ? v : s * v; }
      case 'sigmoid': return v => 1 / (1 + Math.exp(-v));
      case 'hardtanh': { const lo = p.min_val !== undefined ? +p.min_val : -1, hi = p.max_val !== undefined ? +p.max_val : 1; return v => v < lo ? lo : v > hi ? hi : v; }
      case 'silu': case 'swish': return v => v / (1 + Math.exp(-v));
      case 'softsign': return v => v / (1 + Math.abs(v));
      case 'identity': case 'linear': case '': return v => v;
      default: throw new NamUnsupported('ativação não suportada: ' + type + ' (' + where + ')');
    }
  }

  // ------------------------------------------------------------------ helpers
  const perLayer = (v, n, name) => {
    if (Array.isArray(v)) { if (v.length !== n) throw new NamUnsupported(name + ': lista com ' + v.length + ' itens, esperado ' + n); return v; }
    return new Array(n).fill(v);
  };
  const isActiveFilm = f => f && typeof f === 'object' && f.active;
  const FILM_KEYS = ['conv_pre_film', 'conv_post_film', 'input_mixin_pre_film', 'input_mixin_post_film', 'activation_pre_film',
    'activation_post_film', 'layer1x1_post_film', 'head1x1_post_film', 'head_post_film'];

  class WeightReader {
    constructor(w) { this.w = w; this.i = 0; }
    take(n) {
      if (this.i + n > this.w.length) throw new NamUnsupported('pesos insuficientes: o arquivo tem ' + this.w.length + ', a arquitetura pede mais (lendo ' + (this.i + n) + ')');
      const a = new Float64Array(n); for (let k = 0; k < n; k++) a[k] = +this.w[this.i + k]; this.i += n; return a;
    }
  }

  // conv1d: weights [out][in][k]; tap k ↔ delay (K-1-k)*dil
  function makeConv(R, cin, cout, K, dil, bias) {
    return { cin, cout, K, dil, w: R.take(cin * cout * K), b: bias ? R.take(cout) : null };
  }
  function applyConv(c, X, N, out, accumulate) {
    // X: array of cin Float32Array(N); out: array of cout Float32Array(N)
    for (let o = 0; o < c.cout; o++) {
      const y = out[o];
      if (!accumulate) y.fill(0);
      if (c.b) { const bb = c.b[o]; for (let t = 0; t < N; t++) y[t] += bb; }
    }
    const TB = 2048;                                   // time tiling keeps the working set in cache
    for (let t0 = 0; t0 < N; t0 += TB) {
      const t1 = Math.min(N, t0 + TB);
      for (let o = 0; o < c.cout; o++) {
        const y = out[o];
        for (let i = 0; i < c.cin; i++) {
          const x = X[i];
          for (let k = 0; k < c.K; k++) {
            const w = c.w[(o * c.cin + i) * c.K + k]; if (w === 0) continue;
            const d = (c.K - 1 - k) * c.dil;
            for (let t = Math.max(t0, d); t < t1; t++) y[t] += w * x[t - d];
          }
        }
      }
    }
  }
  const alloc = (n, N) => Array.from({ length: n }, () => new Float32Array(N));

  // ------------------------------------------------------------------ model construction
  function buildWaveNet(model, label) {
    const cfg = model.config || {};
    if (cfg.head) throw new NamUnsupported('WaveNet com "head" pós-pilha (post-stack head) não suportado');
    const arrays = cfg.layers || cfg.layers_configs;
    if (!Array.isArray(arrays) || !arrays.length) throw new NamUnsupported('WaveNet sem "layers"');
    if (!Array.isArray(model.weights)) throw new NamUnsupported('WaveNet sem "weights"');
    const R = new WeightReader(model.weights);
    const A = [];
    let prevChannels = null, prevHeadOut = null, rf = 0;
    arrays.forEach((la, ai) => {
      const where = label + ' layer-array ' + ai;
      if (la.slimmable) throw new NamUnsupported('camadas "slimmable" não suportadas (' + where + ')');
      for (const k of FILM_KEYS) if (isActiveFilm(la[k])) throw new NamUnsupported('FiLM ativo (' + k + ') não suportado (' + where + ')');
      const inSize = la.input_size, cond = la.condition_size, C = la.channels, B = la.bottleneck || C;
      const dil = la.dilations; const nL = dil.length;
      if (!(inSize >= 1 && cond >= 1 && C >= 1 && nL >= 1)) throw new NamUnsupported('configuração incompleta (' + where + ')');
      if ((la.groups_input || 1) !== 1) throw new NamUnsupported('convolução agrupada (groups_input=' + la.groups_input + ') não suportada (' + where + ')');
      if ((la.groups_input_mixin || 1) !== 1) throw new NamUnsupported('mixin agrupado (groups_input_mixin) não suportado (' + where + ')');
      const ks = perLayer(la.kernel_sizes !== undefined ? la.kernel_sizes : la.kernel_size, nL, 'kernel_sizes');
      const acts = perLayer(la.activation, nL, 'activation');
      let gm;
      if (la.gating_mode !== undefined) gm = perLayer(la.gating_mode, nL, 'gating_mode').map(g => String(g || 'none').toLowerCase());
      else gm = new Array(nL).fill(la.gated ? 'gated' : 'none');
      const sec = perLayer(la.secondary_activation === undefined ? null : la.secondary_activation, nL, 'secondary_activation');
      const l1 = la.layer1x1 || { active: true, groups: 1 };
      const h1 = la.head1x1 || { active: false };
      if (l1.active && (l1.groups || 1) !== 1) throw new NamUnsupported('layer1x1 agrupado não suportado (' + where + ')');
      if (h1.active && (h1.groups || 1) !== 1) throw new NamUnsupported('head1x1 agrupado não suportado (' + where + ')');
      if (!l1.active && B !== C) throw new NamUnsupported('layer1x1 inativo com bottleneck≠channels (' + where + ')');
      let head;
      if (la.head && typeof la.head === 'object') head = { K: la.head.kernel_size || 1, out: la.head.out_channels, bias: la.head.bias !== false, dil: la.head.dilation || la.head.head_dilation || 1 };
      else head = { K: 1, out: la.head_size, bias: !!la.head_bias, dil: 1 };
      if (!(head.out >= 1)) throw new NamUnsupported('head sem out_channels/head_size (' + where + ')');
      const headIn = h1.active ? h1.out_channels : B;
      if (ai > 0) {
        if (inSize !== prevChannels) throw new NamUnsupported('input_size ' + inSize + ' ≠ channels do array anterior ' + prevChannels);
        if (prevHeadOut !== headIn) throw new NamUnsupported('head do array anterior (' + prevHeadOut + ') ≠ entrada de head deste (' + headIn + ')');
      } else if (inSize !== 1) throw new NamUnsupported('input_size do primeiro array deve ser 1');
      if (cond !== 1) throw new NamUnsupported('condition_size ≠ 1 não suportado');

      const arr = { C, B, headIn, rechannel: makeConv(R, inSize, C, 1, 1, false), layers: [] };
      for (let l = 0; l < nL; l++) {
        const g = gm[l];
        if (g !== 'none' && g !== 'gated' && g !== 'blended') throw new NamUnsupported('gating_mode "' + g + '" não suportado');
        const zc = g === 'none' ? B : 2 * B;
        const L = {
          gating: g, act: makeAct(acts[l], where + ' camada ' + l),
          sec: g === 'none' ? null : makeAct(sec[l] || 'Sigmoid', where + ' camada ' + l + ' (secundária)'),
          conv: makeConv(R, C, zc, ks[l], dil[l], true),
          mixin: makeConv(R, cond, zc, 1, 1, false),
          l1: l1.active ? makeConv(R, B, C, 1, 1, true) : null,
          h1: h1.active ? makeConv(R, B, h1.out_channels, 1, 1, true) : null,
        };
        rf += (ks[l] - 1) * dil[l];
        arr.layers.push(L);
      }
      arr.head = makeConv(R, headIn, head.out, head.K, head.dil, head.bias);
      rf += (head.K - 1) * head.dil;
      A.push(arr);
      prevChannels = C; prevHeadOut = head.out;
    });
    if (prevHeadOut !== 1) throw new NamUnsupported('o último array precisa ter 1 canal de saída (tem ' + prevHeadOut + ')');
    const headScale = R.take(1)[0];
    if (R.i !== model.weights.length) throw new NamUnsupported('contagem de pesos não bate: arquitetura usa ' + R.i + ', arquivo tem ' + model.weights.length);
    return { arrays: A, headScale, receptiveField: rf + 1, nWeights: R.i, configHeadScale: cfg.head_scale };
  }

  async function runWaveNet(net, x, onProgress) {
    const N = x.length, X = [x instanceof Float32Array ? x : Float32Array.from(x)];
    const total = net.arrays.reduce((s, a) => s + a.layers.length, 0); let done = 0;
    let resid = null, headPrev = null;
    for (let ai = 0; ai < net.arrays.length; ai++) {
      const a = net.arrays[ai];
      const u = alloc(a.C, N);
      applyConv(a.rechannel, ai === 0 ? X : resid, N, u, false);
      const H = ai === 0 ? alloc(a.headIn, N) : headPrev;
      for (const L of a.layers) {
        const zc = L.conv.cout, z = alloc(zc, N);
        applyConv(L.conv, u, N, z, false);
        applyConv(L.mixin, X, N, z, true);
        let act;
        if (L.gating === 'none') { for (const r of z) for (let t = 0; t < N; t++) r[t] = L.act(r[t]); act = z; }
        else {
          act = z.slice(0, a.B);
          for (let c = 0; c < a.B; c++) {
            const top = z[c], bot = z[c + a.B];
            if (L.gating === 'gated') for (let t = 0; t < N; t++) top[t] = L.act(top[t]) * L.sec(bot[t]);
            else for (let t = 0; t < N; t++) { const al = L.sec(bot[t]); top[t] = al * L.act(top[t]) + (1 - al) * top[t]; }
          }
        }
        if (L.h1) applyConv(L.h1, act, N, H, true); else for (let c = 0; c < a.headIn; c++) { const h = H[c], s = act[c]; for (let t = 0; t < N; t++) h[t] += s[t]; }
        if (L.l1) applyConv(L.l1, act, N, u, true); else for (let c = 0; c < a.C; c++) { const v = u[c], s = act[c]; for (let t = 0; t < N; t++) v[t] += s[t]; }
        done++;
        if (onProgress) { const r = onProgress(done / total); if (r && r.then) await r; }
      }
      const ho = alloc(a.head.cout, N);
      applyConv(a.head, H, N, ho, false);
      resid = u; headPrev = ho;
    }
    const y = headPrev[0], s = net.headScale;
    for (let t = 0; t < N; t++) y[t] *= s;
    return y;
  }

  /** Parse a .nam JSON object. Returns {sampleRate, info, receptiveField, process(x, onProgress) -> Promise<Float32Array>}. */
  function loadNam(j) {
    if (typeof j === 'string') j = JSON.parse(j);
    if (!j || typeof j !== 'object') throw new NamUnsupported('não é um .nam');
    let model = j, path = j.architecture;
    if (j.architecture === 'SlimmableContainer') {
      const subs = j.config && j.config.submodels;
      if (!Array.isArray(subs) || !subs.length) throw new NamUnsupported('SlimmableContainer sem submodels');
      model = subs[subs.length - 1].model;   // the full-size model (largest max_value)
      path = 'SlimmableContainer[' + (subs.length - 1) + ' de ' + subs.length + ', max_value=' + subs[subs.length - 1].max_value + '] → ' + model.architecture;
    }
    if (model.architecture !== 'WaveNet') throw new NamUnsupported('arquitetura "' + model.architecture + '" não suportada (só WaveNet)');
    const net = buildWaveNet(model, path);
    const sr = model.sample_rate || j.sample_rate || 48000;
    const la = net.arrays.map(a => a.layers.length + 'L×' + a.C + 'ch');
    return {
      sampleRate: sr, receptiveField: net.receptiveField, net,
      info: { path, arrays: la.join(' + '), weights: net.nWeights, headScale: net.headScale, sampleRate: sr,
        metadata: model.metadata || j.metadata || {}, loudness: (j.metadata || {}).loudness },
      // Like the Python library's pad_start=True: prepend (receptiveField-1) zeros so every internal state starts at
      // its zero-input steady state (biases make that non-zero), then drop those samples from the output.
      process: async (x, onProgress) => {
        const P = net.receptiveField - 1, xp = new Float32Array(P + x.length); xp.set(x, P);
        const y = await runWaveNet(net, xp, onProgress);
        return y.slice(P);
      },
    };
  }

  const api = { loadNam, NamUnsupported };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NamEngine = api;
})(typeof self !== 'undefined' ? self : this);
