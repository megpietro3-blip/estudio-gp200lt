// Avisa o Discord e o Fluxer quando uma versao nova sai nos tres idiomas.
// Uso: node avisar.js v2.15 [--simular]. Os enderecos dos canais vem de segredos do GitHub e nunca aparecem no registro.
const REPOS = { PT: 'estudio-gp200lt', EN: 'gp200lt-studio', ES: 'estudio-gp200lt-es' }, DONO = 'megpietro3-blip';
const DESTINOS = [['DISCORD_GP200', 'GP-200'], ['DISCORD_LT', 'GP-200LT'], ['FLUXER_GP200', 'GP-200'], ['FLUXER_LT', 'GP-200LT']];
const CASAS = /^https:\/\/((canary\.|ptb\.)?discord(app)?\.com|([a-z0-9-]+\.)*fluxer\.(app|com))\/\S*webhooks\/\d+\/[\w-]+$/;
const dorme = ms => new Promise(r => setTimeout(r, ms));

function resumo(corpo) {
  const p = String(corpo || '').replace(/\r/g, '').split('\n\n')[0], m = p.match(/^\*\*(.+?)\*\*/);
  return (m ? m[1] : p).slice(0, 200);
}
// so vale quando os quatro programas daquela versao estao no post
function completa(rel, v) {
  if (!rel || rel.draft || rel.prerelease || rel.tag_name !== v) return false;
  const n = v.slice(1), nomes = (rel.assets || []).filter(a => a.state === 'uploaded').map(a => a.name);
  return [`GP-200-Windows-${n}.exe`, `GP-200-Mac-${n}.zip`, `GP-200LT-Windows-${n}.exe`, `GP-200LT-Mac-${n}.zip`].every(x => nomes.includes(x));
}
function mensagem(modelo, v, rels) {
  const l = Object.entries(REPOS).map(([i, r]) => `**${i}** ${resumo(rels[i].body)}\nhttps://github.com/${DONO}/${r}/releases/tag/${v}`);
  return `**${modelo} • ${v.slice(1)}** • Windows / Mac\n\n${l.join('\n\n')}\n\nFaça backup e use por sua conta e risco. · Back up first, use at your own risk. · Haz una copia y úsalo bajo tu propio riesgo.`.slice(0, 1990);
}
async function avisar({ v, env, api, posta, le, grava, simular, espera = 120000, vezes = 25, log = console.log }) {
  if (!/^v\d+\.\d+(\.\d+)?$/.test(v)) throw Error('versao invalida');
  const alvos = DESTINOS.filter(([s]) => env[s]);
  if (!alvos.length && !simular) { log('::warning::Nenhum canal cadastrado: nada foi avisado.'); return { enviados: [], falhas: [] }; }
  const ruins = alvos.filter(([s]) => !CASAS.test(env[s].trim())).map(([s]) => s);
  if (ruins.length) throw Error('endereco invalido em: ' + ruins.join(', '));
  const rels = {};
  for (let t = 0; ; t++) {
    for (const i in REPOS) if (!completa(rels[i], v)) rels[i] = await api(REPOS[i], v);
    const falta = Object.keys(REPOS).filter(i => !completa(rels[i], v));
    if (!falta.length) break;
    if (t + 1 >= vezes) throw Error('versao incompleta em: ' + falta.join(', ') + '. Nada foi avisado.');
    log('esperando: ' + falta.join(', ')); await dorme(espera);
  }
  if (simular) { for (const m of ['GP-200', 'GP-200LT']) log('--- ' + m + '\n' + mensagem(m, v, rels)); return { enviados: [], falhas: [] }; }
  const enviados = [], falhas = [];
  for (const [s, m] of alvos) {
    const feito = await le();
    if (feito[v + ' ' + s]) { log(s + (feito[v + ' ' + s] === 'ok' ? ': ja avisado' : ': ficou em duvida antes, confira o canal')); continue; }
    // marca antes de enviar: se a rede cair no meio, prefere faltar um aviso a repetir
    await grava({ ...feito, [v + ' ' + s]: 'enviando' });
    let st = 0; try { st = await posta(env[s].trim(), { content: mensagem(m, v, rels), allowed_mentions: { parse: [] } }); } catch { st = -1; }
    if (st >= 200 && st < 300) { await grava({ ...await le(), [v + ' ' + s]: 'ok' }); enviados.push(s); log(s + ': avisado'); }
    else { if (st > 0) { const f = await le(); delete f[v + ' ' + s]; await grava(f); } falhas.push(s); log(`::error::${s}: ${st > 0 ? 'recusado, codigo ' + st : 'sem resposta, confira o canal antes de repetir'}`); }
  }
  return { enviados, falhas };
}
module.exports = { avisar, mensagem, resumo, completa, CASAS };

if (require.main === module) (async () => {
  const e = process.env, H = { 'User-Agent': 'avisos', Accept: 'application/vnd.github+json', ...(e.GH_TOKEN ? { Authorization: 'Bearer ' + e.GH_TOKEN } : {}) };
  const G = 'https://api.github.com/repos/' + DONO + '/', A = G + REPOS.PT + '/contents/avisados.json';
  let sha;
  const api = async (r, v) => { const x = await fetch(G + r + '/releases/tags/' + v, { headers: H }); return x.ok ? x.json() : null; };
  const le = async () => {
    const x = await fetch(A + '?ref=avisos', { headers: H, cache: 'no-store' });
    if (x.status === 404) { sha = undefined; return {}; } if (!x.ok) throw Error('nao li o registro de avisos');
    const j = await x.json(); sha = j.sha; return JSON.parse(Buffer.from(j.content, 'base64'));
  };
  const grava = async o => {
    const x = await fetch(A, { method: 'PUT', headers: H, body: JSON.stringify({ message: 'Registro de avisos', branch: 'avisos', content: Buffer.from(JSON.stringify(o, null, 1)).toString('base64'), sha }) });
    if (!x.ok) throw Error('nao gravei o registro de avisos: ' + x.status); sha = (await x.json()).content.sha;
  };
  const posta = async (u, b) => (await fetch(u + '?wait=true', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(20000) })).status;
  const r = await avisar({ v: process.argv[2] || '', env: e, api, posta, le, grava, simular: process.argv.includes('--simular') });
  if (r.falhas.length) process.exit(1);
})().catch(x => { console.log('::error::' + x.message); process.exit(1); });
