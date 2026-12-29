/* leitura de .wav, .nam e .bin (funcoes do editor Estudio-ANLX, sem mudanca de logica) */
(function(){'use strict';
function irAscii(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\x20-\x7E]/g,'').replace(/\s+/g,' ').trim().slice(0,16).trim(); }
function parseWav(buf){
  const dv=new DataView(buf), u8=new Uint8Array(buf), four=o=>String.fromCharCode(u8[o],u8[o+1],u8[o+2],u8[o+3]);
  if(buf.byteLength<12||four(0)!=='RIFF'||four(8)!=='WAVE') throw new Error('não é um WAV (RIFF/WAVE)');
  let p=12, fmt=0,ch=0,rate=0,bits=0,align=0,dataAt=-1,dataSize=0; const end=Math.min(buf.byteLength,dv.getUint32(4,true)+8);
  while(p+8<=end){ const id=four(p), sz=dv.getUint32(p+4,true), b=p+8;
    if(id==='fmt '&&sz>=16){ fmt=dv.getUint16(b,true); ch=dv.getUint16(b+2,true); rate=dv.getUint32(b+4,true); align=dv.getUint16(b+12,true); bits=dv.getUint16(b+14,true); if(fmt===0xFFFE&&sz>=40) fmt=dv.getUint16(b+24,true); }
    else if(id==='data'&&dataAt<0){ dataAt=b; dataSize=Math.min(sz,buf.byteLength-b); }
    p=b+sz+(sz&1); }
  const int=fmt===1&&(bits===16||bits===24||bits===32), flt=fmt===3&&bits===32;
  if(!int&&!flt) throw new Error('formato não suportado ('+(fmt===3?'float':'PCM')+' '+bits+' bits); use PCM 16/24/32 ou float 32');
  if(ch<1||ch>2||rate<1000||rate>768000||align!==bits/8*ch) throw new Error(ch+' canais / '+rate+' Hz não suportado; use mono ou estéreo');
  if(dataAt<0||dataSize<align) throw new Error('WAV sem áudio');
  const frames=Math.floor(dataSize/align);
  const at=i=>dataAt+i*align;   // canal esquerdo
  const raw24=i=>{ const o=at(i); return ((u8[o]|u8[o+1]<<8|u8[o+2]<<16)<<8)>>8; };
  const flo=i=>{ const o=at(i); return flt?dv.getFloat32(o,true): bits===16?dv.getInt16(o,true)/32768: bits===24?raw24(i)/8388608: dv.getInt32(o,true)/2147483648; };
  return {fmt,ch,rate,bits,frames,int,flt,raw24,flo};
}
function irResample(x,from,count){   // sinc com janela Blackman (32 zeros de cada lado)
  const r=from/44100, fc=r>1?0.97/r:1, W=32/fc, y=new Float32Array(count);
  for(let n=0;n<count;n++){ const t=n*r; let s=0; const k0=Math.max(0,Math.ceil(t-W)), k1=Math.min(x.length-1,Math.floor(t+W));
    for(let k=k0;k<=k1;k++){ const d=t-k, u=d/W, w=0.42+0.5*Math.cos(Math.PI*u)+0.08*Math.cos(2*Math.PI*u), a=Math.PI*fc*d; s+=x[k]*fc*(a===0?1:Math.sin(a)/a)*w; }
    y[n]=s; }
  return y;
}
function irQuant(s){ if(!isFinite(s)) throw new Error('amostra inválida no WAV'); const q=s<=-1?-2147483648:s>=1?2147483647:Math.round(s*2147483647); return Math.floor(q/256); }
function irFromWav(buf){
  const w=parseWav(buf), out=new Int32Array(1024); let n;
  if(w.int&&w.bits===24&&w.rate===44100){ n=Math.min(1024,w.frames); for(let i=0;i<n;i++) out[i]=w.raw24(i); }
  else{
    n=w.rate===44100?Math.min(1024,w.frames):Math.min(1024,Math.floor(w.frames*44100/w.rate));
    const need=w.rate===44100?n:Math.min(w.frames,Math.ceil((n+40)*w.rate/44100)+40);
    let x=new Float32Array(need); for(let i=0;i<need;i++) x[i]=w.flo(i);
    if(w.rate!==44100) x=irResample(x,w.rate,n);
    for(let i=0;i<n;i++) out[i]=irQuant(x[i]);
  }
  let peak=0; for(let i=0;i<n;i++) peak=Math.max(peak,Math.abs(out[i]));
  const ms=w.frames/w.rate*1000;
  const info=`${w.rate} Hz · ${w.flt?'float 32':w.bits+' bits'} · ${w.ch===2?'estéreo (usa o canal esquerdo)':'mono'} · ${ms<10?ms.toFixed(1):Math.round(ms)} ms`+(w.rate!==44100?' · <b>convertido para 44,1 kHz</b>':'')+(n>=1024&&ms>23.3?' · <b>a GP-200 usa só os primeiros 23 ms</b>':'')+(peak===0?' · <b>silencioso!</b>':'');
  return {samples:out, n, peak, info};
}
/** Nome de ate 15 letras. O fim do nome do arquivo e o que distingue as capturas de um pacote, entao ele fica; do comeco sobra a primeira palavra abreviada, se couber. */
function namShort(s){ let w=irAsciiLong(String(s||'').replace(/^\s*\[[^\]]*\]/,'').replace(/[_.]+/g,' ')).split(' ').filter(x=>/[A-Za-z0-9]/.test(x)); while(w.length>1&&/^(DI|X*S|X*L|nano|lite|standard)$/i.test(w[w.length-1])&&w.join(' ').length>15) w.pop(); if(w.join(' ').length<=15) return w.join(' '); const t=[w.pop().slice(0,15)]; while(w.length>1&&(w[w.length-1]+' '+t.join(' ')).length<=15) t.unshift(w.pop()); const z=14-t.join(' ').length; return (w.length&&z>=2?w[0].slice(0,z)+' ':'')+t.join(' '); }
const irAsciiLong=s=>String(s||'').normalize('NFD').replace(/[^A-Za-z0-9 _-]/g,c=>/[\u0300-\u036f]/.test(c)?'':' ').replace(/\s+/g,' ').trim();
const namAscii=s=>irAscii(s).replace(/[^A-Za-z0-9 _-]/g,' ').replace(/\s+/g,' ').trim().slice(0,15).trim();
function namPick(text,fileName){
  let j; try{ j=JSON.parse(text); }catch(e){ throw new Error('o arquivo não é um .nam válido (JSON)'); }
  if(!j||typeof j!=='object'||!j.architecture) throw new Error('não parece um .nam (falta "architecture")');
  let v; try{ v=REXXELNamModels.validate(j); }catch(e){
    const subs=j.config&&Array.isArray(j.config.submodels)?j.config.submodels:null, n=Array.isArray(j.weights)?j.weights.length:0, lite=m=>!!m&&Array.isArray(m.weights)&&m.weights.length===1871;
    const sm=subs&&subs.map(x=>x&&x.model).find(lite), sr=+((sm&&sm.sample_rate)||j.sample_rate||0); if(sr&&sr!==48000) throw new Error('esta captura foi feita em '+sr+' Hz; a pedaleira só roda capturas de 48000 Hz (48 kHz)');
    if(j.architecture==='SlimmableContainer') throw new Error(subs&&subs.some(s=>s&&lite(s.model))?'o submodelo Lite deste arquivo está corrompido ou não é A2 Lite de 48 kHz':'este .nam não traz o submodelo A2 Lite. Baixe a versão A2 (com Lite) da captura');
    if(j.architecture!=='WaveNet') throw new Error('arquitetura '+j.architecture+' não roda na pedaleira; é preciso WaveNet A2 Lite');
    throw new Error('este .nam não é A2 Lite ('+(n||'?')+' pesos'+(j.sample_rate?', '+j.sample_rate+' Hz':'')+'); a pedaleira só roda A2 Lite: 1.871 pesos, 48 kHz');
  }
  const md=j.metadata&&typeof j.metadata==='object'?j.metadata:{};
  return { model:v.model, name:namShort(String(fileName||'').replace(/\.[^.]*$/,'')||md.name)||'NAM', sub:v.submodelIndex, file:fileName||'' };
}
function snapValidateNam(text){
  let j; try{ j=JSON.parse(text); }catch(e){ return {kind:'invalid', why:'o arquivo não é JSON válido'}; }
  if(!j || typeof j!=='object' || Array.isArray(j)) return {kind:'invalid', why:'o conteúdo não é um objeto .nam'};
  if(typeof j.architecture!=='string') return {kind:'invalid', why:'sem o campo "architecture"'};
  try{ return {kind:'ok', model:NamEngine.loadNam(j)}; }
  catch(e){ const m=String((e&&e.message)||e);
    const unsup=NamEngine.NamUnsupported && e instanceof NamEngine.NamUnsupported;
    // mensagens do nam_engine que indicam arquivo quebrado/incompleto (o resto é recurso não suportado)
    if(unsup && !/contagem de pesos|pesos insuficientes|não é um \.nam|sem submodels|sem "layers"|sem "weights"|configuração incompleta|itens, esperado|head sem out_channels|weight count does|not enough weights|not a \.nam|without (submodels|"layers"|"weights"|out_channels)|incomplete configuration|items, expected|el conteo de pesos|no es un \.nam|sin (submodels|"layers"|"weights"|out_channels)|configuración incompleta|elementos, se esperaba/.test(m)) return {kind:'unsupported', why:m};
    return {kind:'invalid', why:m}; }
}
async function unzipBin(u8){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  let e=-1; for(let i=u8.length-22;i>=Math.max(0,u8.length-70000);i--){ if(dv.getUint32(i,true)===0x06054b50){e=i;break;} }
  if(e<0) throw new Error('ZIP inválido.');
  let n=dv.getUint16(e+10,true), p=dv.getUint32(e+16,true);
  for(let k=0;k<n;k++){
    const meth=dv.getUint16(p+10,true), csz=dv.getUint32(p+20,true), fnl=dv.getUint16(p+28,true), exl=dv.getUint16(p+30,true), cml=dv.getUint16(p+32,true), lho=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(u8.subarray(p+46,p+46+fnl));
    if(/\.bin$/i.test(name)){
      const ds=lho+30+dv.getUint16(lho+26,true)+dv.getUint16(lho+28,true), comp=u8.subarray(ds,ds+csz);
      if(meth===0) return {name,data:comp}; if(meth!==8) throw new Error('Compressão não suportada.');
      const st=new Blob([comp]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return {name,data:new Uint8Array(await new Response(st).arrayBuffer())};
    }
    p+=46+fnl+exl+cml;
  }
  throw new Error('Não achei .bin dentro do ZIP.');
}
function namsFromBin(b){
  const out=new Array(32).fill(''); let found=0;
  for(let i=0;i+48<=b.length;i++){
    if(b[i]===0x4E&&b[i+1]===0x41&&b[i+2]===0x4D&&b[i+3]===0x31&&b[i+12]===0x31&&b[i+13]===0x4C&&b[i+14]===0x32&&b[i+15]===0x41){
      const slot=b[i+4]|(b[i+5]<<8)|(b[i+6]<<16)|(b[i+7]<<24);
      if(slot>=0&&slot<32){ let n=''; for(let j=16;j<48&&b[i+j];j++) n+=String.fromCharCode(b[i+j]); out[slot]=n; found++; }
      i+=47;
    }
  }
  return {out,found};
}
window.IMP={irAscii,parseWav,irResample,irQuant,irFromWav,namShort,irAsciiLong,namAscii,namPick,snapValidateNam,unzipBin,namsFromBin};
})();
