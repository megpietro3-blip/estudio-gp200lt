/* instala.js - poe um efeito proprio (.fxlab) na pedaleira pelo USB. Servico 6 da extensao do firmware (FX Lab). Sem DOM. Igual nos dois programas.
   mx(servico, operacao, {r,a,b,payload}, ms) devolve {status,r,a,b,p} ou null se a pedaleira nao respondeu. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(require('./efeito.js')); else root.INSTALA=f(root.EFEITO); })(typeof self!=='undefined'?self:this,function(E){
'use strict';
const PERFIL=0x52333238, NV=124, MAX=57344, BLOCO=128, BLOCO_LT=160, CAT=0x31435846;
// lugares: [f, i, kB] na ordem da pedaleira (chave = posicao + 1). Tirado do firmware; o efeito de fabrica desse lugar sai para o novo entrar.
const VAGAS='0.2.4 0.4.4 0.8.4 0.12.4 0.13.4 0.15.8 0.16.4 0.23.4 0.24.16 0.25.12 0.30.32 1.5.4 2.1.4 2.3.4 2.4.4 2.5.4 2.7.4 2.8.4 2.10.4 2.11.8 2.14.8 2.15.4 2.16.8 2.20.4 2.22.4 2.23.8 2.25.4 2.26.4 2.27.4 2.28.8 2.29.8 2.30.8 2.32.4 2.33.4 2.36.4 3.1.8 3.2.4 3.3.4 3.4.4 3.5.4 3.6.8 3.8.4 3.9.4 3.10.8 3.11.4 3.13.8 3.14.8 3.15.4 3.16.8 3.17.8 3.18.4 3.19.8 3.20.8 3.21.4 3.22.8 3.23.4 3.24.4 3.25.4 3.26.4 3.27.4 3.28.4 3.29.8 3.30.8 3.31.4 3.32.8 3.33.4 3.34.8 3.35.8 3.36.8 3.37.4 3.38.4 3.39.4 3.40.4 3.41.4 3.42.8 3.43.8 3.44.12 3.45.8 3.46.4 3.47.8 3.48.8 3.49.4 3.50.8 3.51.4 3.52.4 3.53.8 3.54.4 3.55.4 3.56.8 3.57.4 3.58.4 3.59.8 3.60.4 3.61.8 3.62.8 3.63.4 3.64.4 3.65.4 3.66.4 3.69.4 3.70.4 4.2.4 6.1.4 6.5.4 7.27.32 8.2.4 8.4.4 8.14.4 8.20.4 9.0.4 9.1.4 9.2.4 9.3.4 9.4.4 9.5.8 9.6.8 9.7.4 9.8.4 9.9.8 9.10.4 9.11.4 9.12.4 9.13.4 9.14.8'.split(' ').map((s,n)=>{ const [f,i,k]=s.split('.').map(Number); return {k:n+1,f,i,cabe:k*1024-16}; });
const VAGAS0=VAGAS;
// ordem em que o programa sugere os lugares: primeiro o que faz menos falta. Amplificadores nunca.
const IDEIA={eco:[109,107,108,106],sala:[122,121,117,118,123,120,112,113,114,111,110,124,119,116,115],livre:[9,10,6,11,105,32,31,30,21,23,20,26,116,115,119,124],pedal:[32,31,30,21,23,20,26,35,34,33,25,24,29],grave:[9,6,11,105,10,32,31,20,26],copia:[23,30,31,20,26,32,21,35,34,33,25,24,29]};
// pedal: so lugares de DST, os de 8 KB antes (neles cabe a versao que gasta menos)
/** Lugares que servem para um efeito que ocupa n bytes, na ordem sugerida. */
const lugares=(motor,n)=>{ const v=(IDEIA[motor]||IDEIA.livre).map(k=>VAGAS[k-1]).filter(x=>x.cabe>=n); return v.concat(VAGAS.filter(x=>x.f!==3&&x.cabe>=n&&!v.includes(x))); };
const erro=(c,m)=>Object.assign(Error(m),{code:c}), MOTIVO={2:'o envio foi interrompido',4:'a pedaleira está ocupada, ou o efeito desse lugar está no preset aberto. Abra outro preset e tente de novo',5:'a pedaleira recusou o efeito',8:'a memória de efeitos da pedaleira não está disponível',9:'a gravação falhou no meio. Tente de novo'};
async function okGP(mx,op,x,ms){ const r=await mx(6,op,x||{},ms||4000); if(!r) throw erro('timeout','a pedaleira não respondeu'); if(r.status) throw Object.assign(erro('fx',MOTIVO[r.status]||'a pedaleira recusou (código '+r.status+')'),{status:r.status}); return r; }
const ok=okGP;
/* Um pedido por quadro. A pedaleira le o USB em caixas de 512 bytes, e um quadro cheio ocupa 508. Um pedido dividido em varios quadros so chega inteiro se
   cada um cair numa caixa; se o computador junta dois, o resto se perde e ela nunca responde (era a falha "byte 0"). Bloco pequeno + espera da resposta = nunca ha dois na fila.
   Se mesmo assim faltar resposta, o envio recomeca do inicio: ate a operacao 6 tudo fica so na memoria da pedaleira. */
async function envia(ok,mx,k,bytes,crc,bloco,libera,prog){ for(let n=1;;n++){ let at=0; try{ const b=await ok(mx,1,{r:crc,a:bytes.length}); if(!b.b||b.a!==bytes.length) throw erro('fx','a pedaleira não abriu o envio');
      for(;at<bytes.length;at+=bloco){ const x=bytes.slice(at,at+bloco), r=await ok(mx,2,{r:crc,a:at,b:b.b,payload:x},2500); if(r.a!==at+x.length||r.b!==b.b) throw erro('fx','envio fora de ordem'); prog(.05+.75*(at+x.length)/bytes.length,'Enviando…'); }
      const c=await ok(mx,3,{r:crc,b:b.b}); if(c.r!==crc||c.a!==bytes.length) throw erro('fx','a pedaleira recebeu outro conteúdo'); return; }
    catch(e){ if(e.code!=='timeout') throw e; if(n===3) throw erro('timeout','a pedaleira parou de responder no envio do efeito (byte '+at+' de '+bytes.length+', '+n+' tentativas). O efeito antigo continua lá'); await mx(...(ok===okGP?[6,5]:[5]),{},1000).catch(()=>null); libera(k,bytes); prog(.05,'Tentando de novo…'); } } }
/** A pedaleira aceita efeitos proprios? So leitura. */
async function tem(mx){ const r=await mx(6,9,{},900); return !!r&&!r.status&&r.a===PERFIL&&r.b===NV; }
async function ficha(mx,a,b){ const r=await ok(mx,8,{a,b}), d=r.p.length===96?new DataView(r.p.buffer,r.p.byteOffset,96):null; if(!d||d.getUint32(0,true)!==CAT||d.getUint32(12,true)!==a) throw erro('fx','lista de efeitos fora do formato'); return {p:r.p,d}; }
/** Efeitos proprios que estao na pedaleira: [{k,f,i,nome,knobs}]. perdido = o lugar esta marcado, mas o efeito nao abre. */
async function lista(mx,prog){ const {p}=await ficha(mx,0,0), L=[], bit=(o,n)=>p[o+(n>>3)]>>(n&7)&1, mk=VAGAS.filter(v=>bit(0x28,v.k-1)||bit(0x38,v.k-1)); for(const v of mk){ if(prog) prog(L.length+1,mk.length); if(!bit(0x28,v.k-1)){ L.push({...v,nome:'',knobs:[],perdido:true}); continue; }
    const c=await ficha(mx,v.k,0), nome=txt(c.p), n=c.d.getUint32(0x20,true), kn=[]; if(c.d.getUint32(8,true)!==1||n>15){ L.push({...v,nome:'',knobs:[],perdido:true}); continue; } for(let j=1;j<=n;j++){ const x=await ficha(mx,v.k,j), g=o=>x.d.getFloat32(o,true); kn.push({nome:txt(x.p),min:g(0x2c),max:g(0x30),passo:g(0x34),valor:g(0x38)}); } L.push({...v,nome,knobs:kn}); } return L; }
const txt=p=>{ let s=''; for(let i=0x40;i<0x5f&&p[i];i++) s+=String.fromCharCode(p[i]); return s; };
/** Grava. libera(k,bytes) avisa o porteiro antes; prog(0..1, texto). O pedido de salvar sai uma vez so. */
async function grava(mx,k,bytes,crc32,libera,prog){ prog=prog||(()=>{}); const v=VAGAS[k-1], f=E.ler(bytes); if(!v) throw erro('fx','lugar inválido'); if(f.ocupa>v.cabe) throw erro('fx','este efeito não cabe nesse lugar'); if(bytes.length>MAX) throw erro('fx','efeito grande demais'); if(!await tem(mx)) throw erro('velho','esta pedaleira não aceita efeitos próprios. Instale o nosso firmware');
  const crc=crc32(bytes); libera(k,bytes); let aberto=false; try{ prog(0,'Conferindo…'); const i=await ok(mx,0); if(i.a!==MAX) throw erro('fx','a pedaleira respondeu fora do formato');
    aberto=true; await envia(ok,mx,k,bytes,crc,BLOCO,libera,prog); prog(.85,'Gravando…'); let ce=null; try{ await ok(mx,6,{r:crc,a:k},15000); }catch(e){ if(e.status) throw e; ce=e; }
    prog(.95,'Conferindo…'); const z=await ficha(mx,k,0).catch(()=>null); if(!z||z.d.getUint32(8,true)!==1||txt(z.p)!==f.nome) throw ce||erro('fx','não consegui confirmar a gravação. Desconecte, ligue de novo e veja se o efeito aparece'); aberto=false; prog(1,'Pronto'); return {...v,nome:f.nome,knobs:f.knobs}; }
  finally{ if(aberto) await mx(6,5,{},1500).catch(()=>null); } }
// ---- GP-200LT: receptor nosso (firmware/lt-efeitos). chave = familia*256 + indice; 8 lugares na memoria, e o de fabrica volta ao tirar.
const LT=(()=>{ const PF=0x3130544c, NV=8, MAX=12240, cabe=MAX-16, FAM=[[0,31],[1,6],[2,38],[6,6],[7,28],[8,22],[9,15]];
  const VAGAS=[].concat(...FAM.map(([f,n])=>[...Array(n).keys()].map(i=>({k:f<<8|i,f,i,cabe})))), vaga=k=>VAGAS.find(v=>v.k===k);
  const de=m=>IDEIA[m].map(k=>VAGAS0[k-1]).filter(v=>v.f!==3).map(v=>v.f<<8|v.i), I={eco:de('eco'),sala:de('sala'),livre:de('livre'),pedal:de('pedal'),grave:de('grave'),copia:de('copia')};
  const lugares=(motor,n)=>{ const v=(I[motor]||I.livre).map(vaga).filter(x=>x&&x.cabe>=n); return v.concat(VAGAS.filter(x=>x.cabe>=n&&!v.includes(x))); };
  const MT=Object.assign({},MOTIVO,{10:'já há 8 efeitos seus na pedaleira. Tire um antes de colocar outro'});
  async function ok(mx,op,x,ms){ const r=await mx(op,x||{},ms||4000); if(!r) throw erro('timeout','a pedaleira não respondeu'); if(r.status) throw Object.assign(erro('fx',MT[r.status]||'a pedaleira recusou (código '+r.status+')'),{status:r.status}); return r; }
  async function tem(mx){ const r=await mx(9,{},900)||await mx(9,{},900); return r&&!r.status&&r.a===PF&&r.b===NV?(r.r||25):false; }   // versao do nosso firmware: 25, 27...
  function ficha(p){ const v=new DataView(p.buffer,p.byteOffset,p.length), t=o=>{ let s=''; for(let i=o;i<1020&&p[i]&&s.length<32;i++) s+=String.fromCharCode(p[i]); return s; }, n=v.getUint32(68,true); if(p.length!==1024||n>15) throw erro('fx','lista de efeitos fora do formato'); return {cod:v.getUint32(12,true),nome:t(v.getUint32(56,true)),knobs:[...Array(n).keys()].map(i=>{ const q=76+24*i, f=j=>v.getFloat32(q+4+4*j,true); return {nome:t(v.getUint32(q,true)),min:f(0),max:f(1),passo:f(2),valor:f(3)}; })}; }
  async function lista(mx,prog){ const L=[]; for(let s=0;s<=NV;s++){ if(prog) prog(s+1,NV+1); const r=await ok(mx,8,{a:s}); if(!r.r) continue; const v=vaga(r.r-1); if(!v) throw erro('fx','lista de efeitos fora do formato'); L.push({...v,...ficha(r.p)}); } return L.sort((a,b)=>a.k-b.k); }
  async function grava(mx,k,bytes,crc32,libera,prog){ prog=prog||(()=>{}); const v=vaga(k), f=E.ler(bytes); if(!v) throw erro('fx','lugar inválido'); if(bytes.length>MAX) throw erro('fx','este efeito é grande demais para a GP-200LT'); if(!await tem(mx)) throw erro('velho','esta pedaleira não aceita efeitos próprios. Instale o nosso firmware');
    const crc=crc32(bytes); libera(k,bytes); let aberto=false; try{ prog(0,'Conferindo…'); aberto=true; await envia(ok,mx,k,bytes,crc,BLOCO_LT,libera,prog); prog(.85,'Gravando…'); let ce=null; try{ await ok(mx,6,{r:crc,a:k},15000); }catch(e){ if(e.status) throw e; ce=e; }
      prog(.95,'Conferindo…'); const z=await lista(mx).catch(()=>null), g=z&&z.find(y=>y.k===k); if(!g||g.nome!==f.nome) throw ce||erro('fx','não consegui confirmar a gravação. Desligue, ligue de novo e veja se o efeito aparece'); aberto=false; prog(1,'Pronto'); return g; }
    finally{ if(aberto) await mx(5,{},1500).catch(()=>null); } }
  /** Devolve o efeito de fabrica ao lugar k. */
  async function tira(mx,k){ await ok(mx,7,{a:k},15000); const L=await lista(mx); if(L.some(y=>y.k===k)) throw erro('fx','a pedaleira não tirou o efeito'); return L; }
  return {VAGAS,IDEIA:I,vaga,lugares,tem,lista,grava,tira,ficha,NV,MAX,PERFIL:PF}; })();
return {VAGAS,IDEIA,lugares,tem,lista,grava,NV,MAX,PERFIL,LT};
});
