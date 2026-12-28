// IA do Estudio: recebe {base, pedido, antes} e devolve {texto}. Nao guarda pedidos e nao tem pagina.
// base = JSON {sistema, esquema}. So passam as bases com assinatura em ACEITAS: nao da para usar isto como IA para outra coisa.
import { DurableObject } from 'cloudflare:workers';
const ACEITAS = [/*ASSINATURAS*/];
// A conta divide a cota gratis de IA (10.000 por dia) com outros projetos: isto para na metade.
const TETO = 5000, PRECO = [9091, 27273], MODELO = '@cf/google/gemma-4-26b-a4b-it';
export class Cota extends DurableObject {
  async gasto(mais = 0) { const d = new Date().toISOString().slice(0, 10), v = (await this.ctx.storage.get('v')) || {}, n = (v.d === d ? v.n : 0) + mais; if (mais || v.d !== d) await this.ctx.storage.put('v', { d, n }); return n; }
}
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' };
const sai = (st, o) => Response.json(o, { status: st, headers: H });
const curto = (v, n = 0) => typeof v === 'string' ? v.length <= 400 : v === null || typeof v !== 'object' || (n < 5 && Object.entries(v).every(([k, x]) => k.length <= 40 && curto(x, n + 1)));
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
    if (req.method !== 'POST') return sai(404, { erro: 'nada aqui' });
    if (!(await env.LIMITE.limit({ key: req.headers.get('cf-connecting-ip') || '?' })).success) return sai(429, { cota: 'minuto' });
    if (+(req.headers.get('content-length') || 0) > 40000) return sai(413, { erro: 'grande demais' });
    let b; try { const t = await req.text(); if (t.length > 40000) return sai(413, { erro: 'grande demais' }); b = JSON.parse(t); } catch { return sai(400, { erro: 'pedido inválido' }); }
    if (!b || typeof b.base !== 'string' || typeof b.pedido !== 'string') return sai(400, { erro: 'pedido inválido' });
    const pedido = b.pedido.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 400), antes = b.antes ? JSON.stringify(b.antes) : '';
    if (!pedido || antes.length > 4000 || !curto(b.antes ?? null)) return sai(400, { erro: 'pedido inválido' });
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(b.base)))].map(x => x.toString(16).padStart(2, '0')).join('');
    if (!ACEITAS.includes(h)) return sai(403, { erro: 'versão antiga' });
    const cota = env.COTA.get(env.COTA.idFromName('dia')); if (await cota.gasto() >= TETO) return sai(429, { cota: 'dia' });
    const { sistema, esquema } = JSON.parse(b.base); let r;
    try { r = await env.AI.run(MODELO, { messages: [{ role: 'system', content: sistema }, { role: 'user', content: (antes ? 'Previous answer:\n' + antes + '\n\nChange request: ' : 'Request: ') + pedido }], response_format: { type: 'json_schema', json_schema: esquema }, max_tokens: 3000, temperature: 0.4, chat_template_kwargs: { enable_thinking: false } }); }
    catch (e) { const m = String(e && e.message); console.log(m.slice(0, 300)); return /neuron|allocation/i.test(m) ? sai(429, { cota: 'dia' }) : sai(502, { erro: 'a IA falhou' }); }
    const u = r && r.usage; await cota.gasto(u && u.prompt_tokens ? (u.prompt_tokens * PRECO[0] + (u.completion_tokens || 0) * PRECO[1]) / 1e6 : 130);
    const x = r && (r.response ?? r.choices?.[0]?.message?.content); return x ? sai(200, { texto: typeof x === 'string' ? x : JSON.stringify(x) }) : sai(502, { erro: 'a IA não respondeu' });
  },
};
