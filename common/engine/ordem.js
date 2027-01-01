/* ordem.js - reorganizar presets na lista (arrastar), igual para a GP-200 e a GP-200LT.
   Semantica: soltar no meio do preset de destino TROCA os dois de lugar; soltar na borda de cima
   poe o arrastado ANTES dele e soltar na borda de baixo poe DEPOIS, empurrando os do meio um
   lugar para o lado. Nos dois casos e uma permutacao: nenhum preset e sobrescrito nem some.
   mixin(): a operacao na pedaleira. Cada core.js diz o que so ele sabe:
     _ordPreflight(p,pc)  recusa antes de gravar o que esta pedaleira nao aceita de volta
     _ordCenasOk(pc)      true = as cenas deste slot foram lidas (ou nao existem neste firmware)
     _ordAntes(pc,data)   avisa que o slot vai ser substituido (na GP-200 quem avisa e o _write) */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.GPORDEM=f(); })(typeof self!=='undefined'?self:this,function(){
'use strict';
const pcOk=x=>Number.isInteger(x)&&x>=0&&x<256;
/** Plano de uma arrastada. modo: 'troca' | 'antes' | 'depois'. null = nada muda.
    Devolve {modo,de,para,moves:[{de,para}]}; para = onde o arrastado termina. */
function plano(de,para,modo){
  if(!pcOk(de)||!pcOk(para)||de===para) return null;
  if(modo==='troca') return {modo,de,para,moves:[{de,para},{de:para,para:de}]};
  if(modo!=='antes'&&modo!=='depois') return null;
  const fim=modo==='antes'?(de<para?para-1:para):(de<para?para:para+1);
  if(fim===de||fim<0||fim>255) return null;
  const moves=[{de,para:fim}], passo=fim>de?-1:1;
  for(let i=Math.min(de,fim);i<=Math.max(de,fim);i++) if(i!==de) moves.push({de:i,para:i+passo});
  moves.sort((a,b)=>a.para-b.para);
  return {modo,de,para:fim,moves};
}
/** O plano que desfaz outro (mesmos presets, caminho de volta). */
const inverso=pl=>pl&&{modo:pl.modo,de:pl.para,para:pl.de,moves:pl.moves.map(m=>({de:m.para,para:m.de}))};
/** moves e uma permutacao fechada de slots? (cada origem e cada destino uma vez so) */
function permutacao(moves){
  if(!Array.isArray(moves)||moves.length<2||moves.length>256) return false;
  const de=new Set(), para=new Set();
  for(const m of moves){ if(!m||!pcOk(m.de)||!pcOk(m.para)||m.de===m.para||de.has(m.de)||para.has(m.para)) return false; de.add(m.de); para.add(m.para); }
  return [...de].every(x=>para.has(x));
}

function mixin(Pedal,PedalError,{parseData,slot,SC}){
  Object.assign(Pedal.prototype,{
    /** Reorganiza os presets do plano, com as cenas de cada um. Le todos os envolvidos (abertos,
        que e a unica leitura fiel) e confere tudo antes de gravar o primeiro; grava um a um
        conferindo; no fim relê todos. Se algo falhar no meio, tenta por a ordem anterior de
        volta e diz se conseguiu. Termina com o preset arrastado aberto. prog(fracao,texto). */
    reordenar(pl,prog){
      return this.job(null,async()=>{
        const moves=pl&&pl.moves;
        if(!permutacao(moves)) throw new PedalError('arg','plano de reorganização inválido');
        this._need();
        if(!this.isLive) throw new PedalError('gone','conecte a pedaleira e abra um preset primeiro');
        if(this.dirty) throw new PedalError('dirty','o preset aberto tem mudanças não salvas; salve ou descarte antes de reorganizar');
        const inicio=this.p.pc, orig=new Map(), diz=(f,t)=>{ if(prog) prog(f,t); };
        this.busy='reorganizando'; this.emit('state');
        const abre=async pc=>{ await this._go(pc); await this._load(); if(!this.p||this.p.pc!==pc) throw new PedalError('sel','a pedaleira não abriu o slot '+slot(pc)); };
        try{
          // 1) ler todos, sem gravar nada: e aqui que qualquer recusa tem de acontecer
          for(const [i,m] of moves.entries()){
            diz(.4*i/moves.length,'Lendo '+slot(m.de)+'…');
            await abre(m.de);
            if(!this.orig||this.orig.pc!==m.de) throw new PedalError('badread','não consegui ler o preset gravado em '+slot(m.de));
            const data=Uint8Array.from(this.orig.data), p=parseData(data);
            this._ordPreflight(p,m.de);
            if(!this._ordCenasOk(m.de)) throw new PedalError('cena','não consegui ler as cenas de '+slot(m.de)+'; nada foi reorganizado');
            const s=this.scn, scn=s&&s.have?{st:s.st.map(x=>Uint8Array.from(x)),keys:(s.keys||[]).slice(),masks:s.masks&&s.masks.slice(),base:s.base&&Uint8Array.from(s.base),lim:s.lim}:null;
            if(scn&&scn.masks&&scn.base){ const n=SC.size(scn.masks,scn.base,scn.st,scn.lim?2:18);
              if(n>SC.LIM&&(scn.lim||scn.st.length<=4)) throw new PedalError('cheio','as cenas de '+slot(m.de)+' não cabem no preset ('+n+' de '+SC.LIM+'); nada foi reorganizado'); }
            orig.set(m.de,{data,p,scn});
          }
          // grava em para o preset que veio de fonte (com as cenas dele) e confere
          const grava=async(para,fonte)=>{
            this._ordAntes(para,orig.get(para).data);
            const r=await this._write(para,fonte.data);
            if(r.bad&&r.bad.length) throw new PedalError('verify','a pedaleira não carregou todos os blocos em '+slot(para));
            if(this._adoptAll) this._adoptAll(r.now);   // a tela passa a ser o slot gravado: sem isto, a gravacao das cenas usa o nome e o slot de antes
            if(fonte.scn){
              await this._scCarry(fonte.scn); await this._scRefresh();
              if(!this.scn||!this.scn.have||this.scn.st.length!==fonte.scn.st.length) throw new PedalError('verify','as cenas não voltaram em '+slot(para));
              const u=this.undo[para]; await this._scStore(()=>this._store0()); this.undo[para]=u;
            }else{
              await this._scRefresh();
              if(this.scn&&this.scn.have) throw new PedalError('verify','as cenas antigas de '+slot(para)+' continuaram lá');
            }
          };
          try{
            // 2) gravar a permutacao: os originais ja estao todos na memoria
            for(const [i,m] of moves.entries()){ diz(.4+.45*i/moves.length,'Gravando '+slot(m.para)+'…'); await grava(m.para,orig.get(m.de)); }
            // 3) reler todos: nome, blocos, ordem, CTRL e cenas tem de ser os da origem
            for(const [i,m] of moves.entries()){
              diz(.85+.15*i/moves.length,'Conferindo '+slot(m.para)+'…');
              await abre(m.para);
              const f=orig.get(m.de), p=parseData(Uint8Array.from(this.orig.data));
              const igual=p.name===f.p.name&&p.chain.join()===f.p.chain.join()&&p.blocks.every((b,k)=>b.id===f.p.blocks[k].id)&&p.ctrl.every((c,k)=>c.mask===f.p.ctrl[k].mask);
              const cenasOk=f.scn?!!(this.scn&&this.scn.have&&this.scn.st.length===f.scn.st.length):!(this.scn&&this.scn.have);
              if(!igual||!cenasOk) throw new PedalError('verify','o preset em '+slot(m.para)+' não ficou igual ao que saiu de '+slot(m.de));
            }
          }catch(e){
            if(e.code==='gone') throw e;
            // volta atras com os originais guardados; se nem isso der, diz os dois erros
            let voltou=true;
            try{ for(const m of moves) await grava(m.para,orig.get(m.para)); await abre(inicio); }
            catch(e2){ voltou=false; e.message+=' Também não consegui restaurar a ordem anterior ('+e2.message+'). Confira os slots '+moves.map(m=>slot(m.para)).join(', ')+' antes de tocar.'; }
            if(voltou) e.message+=' A ordem anterior foi restaurada e conferida.';
            e.restaurado=voltou;
            throw e;
          }
          await abre(pl.para);
          this.dirty=false;
          for(const m of moves) this.undo[m.para]=orig.get(m.para).data;
          diz(1,'Pronto');
          return {moves,nomes:Object.fromEntries(moves.map(m=>[m.para,orig.get(m.de).p.name]))};
        }finally{ this.busy=''; this.emit('state'); }
      });
    }
  });
}
return {plano,inverso,permutacao,mixin};
});
