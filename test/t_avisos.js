// Aviso automatico nas comunidades: nada sai incompleto, repetido ou para endereco estranho. Sem rede.
const assert = require('assert'), { avisar, mensagem, completa, CASAS } = require('../.github/avisos/avisar.js');
const v = 'v9.1', rel = (t = v, n = 4) => ({ tag_name: t, draft: false, prerelease: false, body: '**Novidade ' + 'x'.repeat(500) + '.** resto\n\nmais', assets: ['GP-200-Windows-9.1.exe', 'GP-200-Mac-9.1.zip', 'GP-200LT-Windows-9.1.exe', 'GP-200LT-Mac-9.1.zip'].slice(0, n).map(name => ({ name, state: 'uploaded' })) });
const U = 'https://discord.com/api/webhooks/123/abc_DEF-1', env = { DISCORD_GP200: U, DISCORD_LT: U + '2', FLUXER_GP200: 'https://api.fluxer.app/v1/webhooks/9/tok', FLUXER_LT: 'https://api.fluxer.app/v1/webhooks/8/tok' };
function base(o = {}) { let reg = {}; const env2 = [], linhas = []; return { env2, linhas, reg: () => reg, a: { v, env, espera: 1, vezes: 3, api: async () => rel(), le: async () => ({ ...reg }), grava: async x => { reg = x; }, posta: async (u, b) => { env2.push([u, b]); return 200; }, log: x => linhas.push(x), ...o } }; }
(async () => {
  let b = base(), r = await avisar(b.a); assert.equal(r.enviados.length, 4); assert.equal(b.env2.length, 4);
  assert(b.env2[0][1].content.startsWith('**GP-200 •') && b.env2[1][1].content.startsWith('**GP-200LT •')); assert.deepEqual(b.env2[0][1].allowed_mentions, { parse: [] });
  assert(b.env2.every(x => x[1].content.length <= 1990 && ['estudio-gp200lt/', 'gp200lt-studio/', 'estudio-gp200lt-es/'].every(y => x[1].content.includes(y))));
  assert(!b.linhas.join().includes('webhooks'), 'endereco no registro');
  await avisar(b.a); assert.equal(b.env2.length, 4, 'repetiu');
  b = base({ api: async x => rel(v, x === 'gp200lt-studio' ? 3 : 4) }); await assert.rejects(avisar(b.a), /incompleta em: EN/); assert.equal(b.env2.length, 0);
  let n = 0; b = base({ api: async x => x === 'estudio-gp200lt-es' && n++ < 1 ? null : rel() }); assert.equal((await avisar(b.a)).enviados.length, 4);
  let q = 0; b = base({ posta: async () => ++q === 2 ? 500 : 200 }); r = await avisar(b.a); assert.deepEqual(r.falhas, ['DISCORD_LT']); r = await avisar(b.a); assert.deepEqual(r.enviados, ['DISCORD_LT']);
  q = 0; b = base({ posta: async () => { if (++q === 1) throw Error('rede'); return 200; } }); r = await avisar(b.a); assert.deepEqual(r.falhas, ['DISCORD_GP200']); r = await avisar(b.a); assert.equal(q, 4, 'repetiu depois de queda de rede');
  for (const m of ['http://discord.com/api/webhooks/1/a', 'https://discord.com.mal.com/api/webhooks/1/a', 'https://mal.com/webhooks/1/a', 'https://discord.com@mal.com/webhooks/1/a']) { b = base({ env: { DISCORD_LT: m } }); await assert.rejects(avisar(b.a), e => /endereco invalido em: DISCORD_LT$/.test(e.message)); assert.equal(b.env2.length, 0); }
  b = base({ env: {} }); assert.equal((await avisar(b.a)).enviados.length, 0);
  b = base({ v: 'v1;rm' }); await assert.rejects(avisar(b.a), /versao invalida/);
  b = base({ simular: true }); await avisar(b.a); assert.equal(b.env2.length, 0);
  assert(!completa({ ...rel(), draft: true }, v) && !completa(rel('v9.0'), v));
  console.log('avisos: tudo certo');
})().catch(e => { console.log(e); process.exit(1); });
