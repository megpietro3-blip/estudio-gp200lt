// O programa so pode dizer "gravado" quando ha prova. Tambem confere que os erros da pedaleira estao no idioma do programa. Sem MIDI.
const path=require('path'),fs=require('fs'),R=path.join(__dirname,'..');let ok=0,ruim=0;const t=(n,c,x)=>{if(c)ok++;else{ruim++;console.log('FALHOU',n,x===undefined?'':JSON.stringify(x));}};
(async()=>{for(const d of ['src','gp200/src']){const U=require(path.join(R,d,'engine/gp200usb.js')),novo=()=>{const L=new U.MidiLink({log(){}});L.inp={};L.sleep=()=>new Promise(r=>setTimeout(r,1));return L;},A=new Int32Array(1024).map((_,i)=>i*7),soma=new DataView(U.buildIrRecord(3,'Meu IR',A).value.buffer).getUint32(4,true);
  // IR: s0 = slot antes, s1 = slot depois
  const ir=async(s0,s1)=>{const L=novo();let foi=0;L.irSend=async()=>{foi=1;};L.irSlot=async()=>{const s=foi?s1:s0;if(!s)throw Error('mudo');return{index:3,...s};};return L.irUpload(3,'Meu IR',A,{confirmMs:20});};
  const S=(name,checksum=0,state=0)=>({name,checksum,state});let r;
  r=await ir(S('Outro'),S('Meu IR'));t(d+' ir nome novo',r.confirmed&&r.prova===true,r);
  r=await ir(S('',0,1),S('Meu IR'));t(d+' ir slot vazio',r.confirmed&&r.prova===true,r);
  r=await ir(S('Meu IR'),S('Meu IR'));t(d+' ir mesmo nome sem soma nao e prova',r.confirmed&&r.prova===false,r);
  r=await ir(S('Meu IR',111),S('Meu IR',111));t(d+' ir envio perdido nao e prova',r.confirmed&&r.prova===false,r);
  r=await ir(S('Meu IR',111),S('Meu IR',soma));t(d+' ir soma certa e prova',r.prova===true,r);
  r=await ir(null,S('Meu IR'));t(d+' ir sem leitura antes nao e prova',r.confirmed&&r.prova===false,r);
  r=await ir(S('Outro'),S('Outro'));t(d+' ir nao confirmado',r.confirmed===false&&r.prova===false,r);
  // SnapTone: a resposta 0x1014 e a prova
  const B=U.buildSnapBlob({pre:[1,0,0,0,0],firA:[1,.5],nl:[1,1,1,1],post:[1,0,0,0,0],firB:[1]}),sn=async(s0,s1,ack)=>{const L=novo();let foi=0;L.snapSend=async()=>{foi=1;return{frames:45,ack:ack&&{value:Uint8Array.from(ack)}};};L.snapSlot=async()=>({index:1,...(foi?s1:s0)});return L.snapUpload(1,'Amp',B,{confirmMs:20});};
  r=await sn(S('Amp'),S('Amp'),null);t(d+' snap perdido nao e prova',r.confirmed&&r.prova===false&&r.ackOk===null,r);
  r=await sn(S('Amp'),S('Amp'),[1,0,1,0,0,0,0,0]);t(d+' snap com resposta e prova',r.prova===true&&r.ackOk,r);
  r=await sn(S('Amp'),S('Amp'),[1,0,0,0,0,0,0,0]);t(d+' snap recusado',r.prova===false&&r.ackOk===false,r);
  r=await sn(S('Velho'),S('Amp'),null);t(d+' snap nome novo',r.prova===true,r);
  // a tela usa as tres respostas
  const app=fs.readFileSync(path.join(R,d,'app.js'),'utf8');t(d+' tela le a prova',/r\.prova!==false/.test(app)&&/r\.ackOk===false\?/.test(app));t(d+' good sempre esperado',!/[^t] good\(await|[&(]good\(await/.test(app));
  // nada de frances nas mensagens
  const m=[...fs.readFileSync(path.join(R,d,'engine/gp200usb.js'),'utf8').matchAll(/new (?:Usb)?Error\((.+?)\)/g)].map(x=>x[1]).filter(x=>/pedale\b|sortie|entree|repondu|introuvable|octets|doit\b|envoi\b|recu\b|lecture|invalide\b/i.test(x));t(d+' sem frances',!m.length,m);}
 console.log(ok+' certos, '+ruim+' errados');process.exit(ruim?1:0);})().catch(e=>{console.log(e.stack);process.exit(2);});
