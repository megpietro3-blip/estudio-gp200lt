// troca de efeito e knobs pelo USB: valores de partida e faixas sao os do efeito novo; salva e reabre
const {P25,E,t,fim,pronto,mod,limpo,id,cat}=require('./base.js');const P=new P25();P.settle();P.write(3,limpo(P,[]));P.load(3);P.settle(80);
const fl=(p,k)=>{const d=P.read(0,true),v=new DataView(d.buffer,d.byteOffset);return [...Array(6)].map((_,s)=>+v.getFloat32(0x74+72*k+12-4-4+4*s+4-0,true).toFixed(3));};
const raw=k=>{const d=P.read(0,true);const v=new DataView(d.buffer,d.byteOffset);const o=0x78+72*k;return {id:v.getUint32(o+4,true).toString(16),fl:[...Array(6)].map((_,s)=>+v.getFloat32(o+12+4*s,true).toFixed(3))};};
for(const [nome,f,i,k] of [['Fita Gasta',8,20,8],['Boca Aberta',0,8,0]]){const r=E.conferir(E.PRONTOS.find(p=>p.nome===nome));t('poe',P.poe(f<<8|i,E.montar(r)).status===0);P.effect(k,id(f,i));P.settle(80);const a=raw(k);console.log(nome,JSON.stringify(a),JSON.stringify(r.knobs.map(q=>[q.nome,q.min,q.max,q.valor])),'fabrica',JSON.stringify(cat[f].models[i].p.map(q=>[q.n,q.mn,q.mx,q.d])));
 t('partida',r.knobs.every((q,s)=>Math.abs(a.fl[s]-q.valor)<=Math.max(.011,(q.max-q.min)*.006)),a.fl);
 r.knobs.forEach((q,s)=>{P.param(k,s,q.max);P.settle(20);});let b=raw(k);t('maximos',r.knobs.every((q,s)=>Math.abs(b.fl[s]-q.max)<1e-2),b.fl);r.knobs.forEach((q,s)=>{P.param(k,s,q.min);P.settle(20);});b=raw(k);t('minimos',r.knobs.every((q,s)=>Math.abs(b.fl[s]-q.min)<1e-2),b.fl);t('carregado',P.state(k).loaded===i&&P.state(k).map===f,P.state(k));}
P.save();fim();
