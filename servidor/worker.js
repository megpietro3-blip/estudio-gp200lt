// IA de timbres: recebe {aparelho, pedido, antes} e devolve {timbre}. Nao guarda nada e nao tem pagina.
// O texto de instrucoes e a lista de efeitos moram aqui: quem chama nao consegue usar isto como IA para outra coisa.
import TIMBRE from '../src/engine/timbre.js';
import CORE_LT from '../src/core.js';
import CORE_GP from '../gp200/src/core.js';
import lt from '../src/catalog.json';
import gp from '../gp200/src/catalog.json';
const CAT = { lt: new CORE_LT.Catalog(lt), gp: new CORE_GP.Catalog(gp) };
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' };
const sai = (st, o) => Response.json(o, { status: st, headers: H });
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
    if (req.method !== 'POST') return sai(404, { erro: 'nada aqui' });
    if (+(req.headers.get('content-length') || 0) > 6000) return sai(413, { erro: 'pedido grande demais' });
    const ip = req.headers.get('cf-connecting-ip') || '?';
    if (!(await env.LIMITE.limit({ key: ip })).success) return sai(429, { cota: 'minuto' });
    let b; try { const t = await req.text(); if (t.length > 6000) return sai(413, { erro: 'pedido grande demais' }); b = JSON.parse(t); } catch { return sai(400, { erro: 'pedido inválido' }); }
    const cat = b && Object.hasOwn(CAT, b.aparelho) ? CAT[b.aparelho] : null, pedido = b ? TIMBRE.limpa(b.pedido) : '';
    if (!cat || !pedido) return sai(400, { erro: 'pedido inválido' });
    // o timbre anterior volta conferido: so sobra o que existe na pedaleira
    let antes = null; if (b.antes) try { antes = TIMBRE.curto(TIMBRE.conferir(cat, b.antes)); } catch { return sai(400, { erro: 'timbre anterior inválido' }); }
    for (let n = 0; n < 2; n++) {
      let r; try { r = await env.AI.run(env.MODELO, { messages: TIMBRE.mensagens(cat, pedido, antes), response_format: { type: 'json_schema', json_schema: TIMBRE.ESQ }, max_tokens: 2500, temperature: 0.4 }); }
      catch (e) { const m = String(e && e.message); if (/neuron|quota|allocation|429/i.test(m)) return sai(429, { cota: 'dia' }); continue; }
      try { const x = r && (r.response ?? r.choices?.[0]?.message?.content), t = TIMBRE.conferir(cat, TIMBRE.ler(x)); return sai(200, { timbre: TIMBRE.curto(t) }); } catch {}
    }
    return sai(502, { erro: 'a IA não respondeu direito' });
  },
};
