// confere se o ramo "atualizacoes" do GitHub ja anuncia a versao deste codigo. Sem isso o app antigo nao acha a nova (foi o que aconteceu na 2.30).
// so le, nao envia nada. uso, depois de publicar: node test/t_feed.js   (ou --local para conferir dist/atualizacoes antes de enviar)
const fs=require('fs'),path=require('path'),crypto=require('crypto'),R=path.join(__dirname,'..');
const VER=/VER='([\d.]+)'/.exec(fs.readFileSync(R+'/mac/build.py','utf8'))[1],LOCAL=process.argv.includes('--local');
const BASE='https://raw.githubusercontent.com/megpietro3-blip/estudio-gp200lt/atualizacoes/';
const FEEDS=['lt-win.txt','lt-win-exe.txt','gp200-win.txt','gp200-win-exe.txt','lt-mac.txt','gp200-mac.txt'];
const pega=async n=>{ if(LOCAL){ const f=R+'/dist/atualizacoes/'+n; return fs.existsSync(f)?fs.readFileSync(f):null; } const r=await fetch(BASE+n+'?t='+Date.now(),{cache:'no-store'}); return r.ok?Buffer.from(await r.arrayBuffer()):null; };
(async()=>{ let ok=0,bad=0;
  for(const f of FEEDS){ const b=await pega(f); const p=b&&b.toString('utf8').trim().split(/\s+/);
    if(!p||p.length!==4){ bad++; console.log('FALHA '+f+': nao achei ou formato estranho'); continue; }
    if(p[0]!==VER){ bad++; console.log('FALHA '+f+': anuncia '+p[0]+', o codigo e '+VER+'. Rode python mac/pacotes.py e envie dist/atualizacoes para o ramo atualizacoes'); continue; }
    const z=await pega(p[2]); if(!z){ bad++; console.log('FALHA '+f+': falta o arquivo '+p[2]); continue; }
    if(crypto.createHash('sha256').update(z).digest('hex')!==p[3]){ bad++; console.log('FALHA '+f+': SHA-256 de '+p[2]+' nao bate'); continue; }
    ok++; }
  console.log((LOCAL?'local':'GitHub')+' passou '+ok+', falhou '+bad); process.exit(bad?1:0);
})().catch(e=>{ console.log('ERRO',e.message); process.exit(2); });
