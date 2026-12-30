/* helix.js - converte um preset do Line 6 Helix / HX (.hlx, JSON) num preset da pedaleira, so com os blocos dela, e diz o que virou o que. Sem DOM. Igual nos dois programas.
   Formato .hlx: {data:{meta:{name}, tone:{dsp0,dsp1, snapshot0..7, controller, footswitch, global}}}. Em cada dsp: block0..N com '@model', '@enabled', '@path' (0 = A, 1 = B),
   '@position' (ordem no caminho), '@type' e os parametros; inputA/inputB (com o noise gate da entrada), split/join, outputA/outputB; cab0.. (caixa ligada a um bloco amp+caixa por '@cab').
   Unidades do Helix: quase tudo de 0 a 1; tempos em segundos; Speed em Hz; HighCut/LowCut em Hz; Level, Threshold e ganhos de EQ em dB.
   A tabela de modelos diz em que equipamento real cada um se baseia (lista publica da Line 6) e qual modelo da pedaleira chega mais perto. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(require('./timbre.js'),()=>require('../core.js')); else root.HELIX=f(root.TIMBRE,()=>root.GPCORE); })(typeof self!=='undefined'?self:this,function(T,core){
'use strict';
const PRE=0, WAH=1, DST=2, AMP=3, NR=4, CAB=5, EQ=6, MOD=7, DLY=8, RVB=9, VOL=10, FAMN=['PRE','WAH','DST','AMP','NR','CAB','EQ','MOD','DLY','RVB','VOL'];
const norm=s=>String(s==null?'':s).toLowerCase().replace(/\+/g,'plus').replace(/[^a-z0-9]/g,'');
/* Tabelas: [padrao (no nome do Helix, sem prefixo e sem a palavra da categoria), modelos da pedaleira (o primeiro que existir), i = mesmo equipamento / a = parecido, equipamento real do Helix].
   Modelo sem familia (ex.: 'Green OD') fica na familia da tabela; 'PRE:COMP' diz a familia. null = nao tem nada parecido na pedaleira. */
const TAB={
 amp:[['whowatt','UK 50|UK SLP','a','Hiwatt DR-103'],['souppro','SUPDual OD|SUPDual CL','a','Supro S6616'],['stoneage','Tweedy','a','Gibson EH-185'],['voltagequeen','Tweedy','a','Victoria Vintage Queen'],
  ['tweedbluesbrt','Bellman 59B','i','Fender Bassman (bright)'],['tweedblues','Bellman 59N','i','Fender Bassman (normal)'],['fullerton','Tweedy','a','Fender 5C3 Tweed Deluxe'],['grammatico','Tweedy|Dark DLX','a','Grammatico LaGrange/GSG'],
  ['ussmalltweed','Tweedy','a','Fender Champ'],['usprincess','Dark DLX','a','Fender Princeton Reverb'],['ussuper','Dark Vibra|Dark Twin','a','Fender Super Reverb'],['usdeluxe','Dark DLX','i','Fender Deluxe Reverb'],['usdouble','Dark Twin','i','Fender Twin Reverb'],
  ['usdripman','Bellman 59N','a','Fender Bassman (silver panel)'],['mailorder','SUPDual OD','a','Silvertone 1484'],['dividedduo','Match OD','a','Divided by 13 JRT 9/15'],['interstate','Z38 OD','a','Dr. Z Route 66'],['derailed','Bad-KT OD','a','Trainwreck Express'],
  ['jazzrivet','J-120 CL','i','Roland JC-120'],['essexa15','Foxy 15TB','i','Vox AC15'],['essexa30','Foxy 30TB','i','Vox AC30 Top Boost'],['a30fawn','Foxy 30N','a','Vox AC30 Fawn'],['matchstickch1','Match CL','i','Matchless DC30 (ch 1)'],['matchstick','Match OD','i','Matchless DC30'],
  ['mandarinrocker','Juice R100','i','Orange Rockerverb 100'],['mandarin80','Juice30 OD','a','Orange OR80'],['mandarin','Juice R100','a','Orange'],['moo','UK SLP','a','Sunn Model T'],['britj45','UK 45','i','Marshall JTM45'],['brittrem','UK 50','a','Marshall JTM50'],
  ['britplexijump','UK SLP','a','Marshall Super Lead 100 (jumped)'],['britplexi','UK SLP','i','Marshall Super Lead 100'],['britp75','UK 50','a','Park 75'],['brit2203','UK 800','i','Marshall JCM800 2203'],['brit2204','UK 800','a','Marshall JCM800 2204'],
  ['placaterclean','Flagman 1','a','Friedman BE-100 (clean)'],['placater','Flagman 1','i','Friedman BE-100'],['cartographer','Flagman 2','a','Ben Adrian Cartographer'],['germanxtrablue','Bog BlueV','i','Bogner Ecstasy (blue)'],['germanxtrared','Bog RedV','i','Bogner Ecstasy (red)'],
  ['germanmahadeva','BogSV OD','i','Bogner Shiva'],['germanubersonic','Bog RedM','a','Bogner Uberschall'],['calitexasch1','L-Star CL','i','Mesa/Boogie Lone Star (clean)'],['calitexas','L-Star OD','i','Mesa/Boogie Lone Star (drive)'],
  ['caliivlead','Mess4 LD','i','Mesa/Boogie Mark IV (lead)'],['caliiv','Mess4 LD','a','Mesa/Boogie Mark IV (rhythm)'],['calirectifire','Mess DualM','i','Mesa/Boogie Dual Rectifier'],['calibass|cali400','Mess Bass','a','Mesa/Boogie bass'],
  ['archetypeclean','Solo100 CL','a','PRS Archon (clean)'],['archetype','Solo100 LD','a','PRS Archon (lead)'],['anglmeteor','Eagle 120','a','ENGL Fireball 100'],['sololeadclean','Solo100 CL','i','Soldano SLO-100 (clean)'],['sololeadcrunch','Solo100 OD','i','Soldano SLO-100 (crunch)'],
  ['sololead','Solo100 LD','i','Soldano SLO-100 (overdrive)'],['evpanama','EV 51','a','EVH 5150III'],['pvpanama','EV 51','i','Peavey 5150'],['pvvitriolclean','Solo100 CL','a','Peavey Invective (clean)'],['pvvitriol','EV 51','a','Peavey Invective'],
  ['revvgen','Power LD','a','Revv Generator 120'],['dasbenzin','Dizz VH','i','Diezel VH4'],['ampegsvt4','Classic Bass','a','Ampeg SVT-4 PRO'],['ampegsvt|svbeast','Classic Bass','i','Ampeg SVT'],['ampegb15','Classic Bass','a','Ampeg B-15NF'],
  ['mandarin200','Classic Bass','a','Orange AD200'],['woodyblue|aguasledge|agua51|gcougar|delsol|busyone|studiotubepre','Bass Pre','a','bass preamp'],
  ['line6clarity','Dark Twin','a','Line 6 Original'],['line6aristocrat|line6litigator','Match OD','a','Line 6 Original'],['line6carillon','Foxy 30TB','a','Line 6 Original'],['line6voltage','UK 800','a','Line 6 Original'],['line6oblivion','Dizz VH','a','Line 6 Original'],
  ['line6ventoux','Bog BlueV','a','Line 6 Original'],['line6elmsley','Mess2C+ 1','a','Line 6 Original'],['line6elektrik','Power LD','a','Line 6 Original'],['line6doom','Juice R100','a','Line 6 Original'],['line62204','UK 900','a','Line 6 Original'],
  ['line6fatality','Eagle 120','a','Line 6 Original'],['line6kinetic|line6epic|line6badonk','Mess DualM','a','Line 6 Original']],
 cab:[['uber','Bog','a','Bogner Uberkab 4x12'],['xxl','Eagle','a','ENGL XXL 4x12'],['caliv30','Mess','i','Mesa/Boogie 4x12 V30'],['caliiv|caliext','Mess','a','Mesa/Boogie 1x12'],['sololead','Solo','a','Soldano 4x12'],['mandarin','Juice','a','Orange'],
  ['whowatt','UK G12','a','Hiwatt 4x12'],['moo','UK 75','a','Sunn 4x12 T75'],['cartog','Freed','a','Lee Jackson 4x12'],['1960|t75','UK 75','a','Marshall 1960 4x12 T75'],['greenback|blackback','UK GRN 1|UK GRN 2','a','Marshall 4x12 Greenback'],
  ['britv30','UK G12|Mess','a','Marshall 1960AV V30'],['doublec12n|usdouble','Dark Twin','i','Fender Twin 2x12'],['jazzrivet','J-120','i','Roland JC-120 2x12'],['silverbell|bluebell','FOXY 1|FOXY 2','a','Vox'],['match','Match','a','Matchless 2x12'],
  ['interstate','BOUTI','a','Dr. Z 2x12'],['mail','SUP','a','Silvertone 2x12'],['usdeluxe','DARK LUX','a','Fender Deluxe 1x12'],['fullerton|grammatico','TWD LUX','a','Fender Tweed Deluxe 1x12'],['usprincess','DARK VIT|DARK LUX','a','Fender Princeton 1x10'],
  ['smalltweed','TWD CP','a','Fender Champ 1x8'],['p10r','Bellman 1','a','Fender Bassman 4x10'],['ussuper','Bellman 2','a','Fender Super Reverb 4x10'],['souppro|ellipse','SUP ZEP','a','Supro'],['opencast|opencream','BOUTI','a','1x12 open back'],
  ['svt|8x10','AMPG 1','a','Ampeg 8x10'],['b15|ampeg','AMPG 2','a','Ampeg'],['epicenter|brute|dripman|garden|calipower|6x10|1x15|2x15|4x10','US BASS','a','bass cab']],
 dist:[['minotaur','Penesas','i','Klon Centaur'],['scream808','Green OD','i','Ibanez TS808'],['screamer','OD 9','i','Ibanez TS9'],['teemah','Timmy OD','i','Paul Cochrane Timmy'],['stupor','Super OD','i','Boss SD-1'],['hedgehog','Green OD|SM Dist','a','Maxon SD9'],
  ['heirapparent|tonesovereign','Blues Master|Blues OD','a','Analogman Prince/King of Tone'],['compulsive','Super OD','a','Fulltone OCD'],['dhyana','TaiChi OD','a','Hermida Zendrive'],['horizon','Precise OD','a','Horizon Precision Drive'],
  ['valvedriver|tubedrive','Tube','a','Chandler Tube Driver'],['topsecret|^overdrive','Yellow OD','a','DOD OD-250'],['prize','Green OD','a','Nobels ODR-1'],['pillars','Green OD','a','EarthQuaker Plumes'],['deezone','SM Dist','a','Boss DS-1'],['vital','SM Dist','a','EarthQuaker Life'],
  ['ratatouille|vermin|classicdist','Darktale','i','Pro Co RAT'],['kwb','Darktale','a','Kowloon Walled Bunny'],['legendary','Master Dist','a','Carvin VLD1'],['swedish|heavydist|killerz','Master Dist','a','Boss HM-2 / Metal Zone'],
  ['arbitrator|facial','Red Haze','i','Arbiter Fuzz Face'],['pocket','Sora Fuzz','a','Jordan Boss Tone'],['bighorn|triangle|darkdove|fuzzpi','Lazaro','a','Electro-Harmonix Big Muff'],['kinky','Micro Boost|Boost','a','Xotic EP Booster'],
  ['deranged','Boost','a','Dallas Rangemaster'],['alpaca','Yellow OD','a','Way Huge Red Llama'],['ampegscrambler|clawthorn|bronze|zeroamp','Bass OD','a','bass overdrive'],['regal','Bass Hammer','a','bass DI'],['obsidian','Black Bass','a','Darkglass B7K'],
  ['bitcrusher','MOD:Bit Smash','a','bitcrusher'],['megaphone',null,'a','megaphone'],['l6drive','Green OD','a','Line 6 Original'],['l6dist','SM Dist','a','Line 6 Original'],['fuzz|colordrive|buzzsaw','Sora Fuzz','a','fuzz'],['boost','Micro Boost','a','boost'],['dist','SM Dist','a','distortion']],
 comp:[['redsqueeze','PRE:COMP','a','MXR Dyna Comp'],['kinky','PRE:COMP4','a','Xotic SP Compressor'],['swell','PRE:Auto Swell|NR:Auto Swell|MOD:Auto Swell','a','Line 6 Original'],['feedbacker',null,'a','Line 6 Original'],['','PRE:S-Comp','a','compressor']],
 gate:[['swell','PRE:Auto Swell|NR:Auto Swell|MOD:Auto Swell','a','Line 6 Original'],['hard|horizon','NR:Gate 1|NR:Gate 2','a','noise gate'],['','NR:Gate 2|NR:Gate 1','a','noise gate']],
 eq:[['caliq','EQ:Mess EQ','a','Mesa/Boogie Mark IV graphic EQ'],['10band|graphic','EQ:Hyper EQ','a','MXR 10-Band Graphic EQ'],['acoustic','PRE:AC Sim','a','Line 6 Original'],['','EQ:Guitar EQ 1','a','Line 6 Original']],
 mod:[['rotary|leslie','MOD:V-Roto|MOD:G-Roto','a','Leslie / Fender Vibratone'],['optical','MOD:O-Trem','a','Fender optical tremolo'],['60sbias|biastrem','MOD:Bias Trem','a','Vox AC15 tremolo'],['trem|autopan|bleat','MOD:Sine Trem','a','tremolo'],
  ['script','MOD:O-Phase','a','MXR Phase 90'],['pebble','MOD:S-Phase','a','Electro-Harmonix Small Stone'],['phase|phaser','MOD:G-Phase','a','phaser'],['ubiquitous|univibe','MOD:Vibe','a','Shin-ei Uni-Vibe'],['vibe','MOD:M-Vibe','a','vibe'],
  ['bubble|vibrato','MOD:Vibrato','a','Boss VB-2'],['gray','MOD:Jet','a','MXR 117 Flanger'],['flang','MOD:N-Jet','a','flanger'],['trinity','MOD:M-Chorus','a','Dytronics Tri-Stereo Chorus'],['plasti','MOD:B-Chorus','a','Arion SCH-Z'],
  ['70s','MOD:A-Chorus','a','Boss CE-1'],['chorus|liquifier','MOD:A-Chorus|MOD:G-Chorus','a','chorus'],['retroreel|doubletake|detune','MOD:Detune','a','Line 6 Original'],['ring','PRE:Ring Mod','a','ring modulator']],
 delay:[['transistor','Tape','a','Maestro Echoplex EP-3'],['tubeecho','Tube','a','Maestro Echoplex EP-1'],['cosmos','M-Echo|Tape Delay S','a','Roland RE-201 Space Echo'],['adriatic','BBD Delay S|Analog','a','Boss DM-2 (modded)'],
  ['bucket|analog|elephant','Analog|BBD Delay S','a','analog delay'],['dual','Dual Echo','a','Line 6 Original'],['pingpong','Ping Pong','a','Line 6 Original'],['sweep','Sweep Echo','a','Line 6 Original'],['reverse','Rev Echo','a','Line 6 Original'],
  ['simple|ducked|harmony|pitch','Pure','a','digital delay'],['vintagedigital|digital|multitap','Digital Delay S|Pure','a','digital delay'],['swell|multipass|helio','Ambience 1','a','Line 6 Original'],['lores|lofi','Lofi Echo','a','lo-fi delay'],
  ['tape','Tape','a','tape delay'],['mod','Vintage Rack','a','modulated delay'],['','Pure','a','delay']],
 reverb:[['shimmer','Shimmer','a','Line 6 Original'],['plate','Plate','a','Line 6 Original'],['room','Room','a','Line 6 Original'],['hall','Hall','a','Line 6 Original'],['chamber','Studio','a','Line 6 Original'],['spring','Spring|Tube Spring','a','spring reverb'],
  ['cave|tile','Church','a','Line 6 Original'],['ganymede|searchlight|plateaux|bloom|glitz|particle|octo','Sweet Space|Hall','a','Line 6 Original'],['','Hall','a','Line 6 Original']],
 wah:[['chrome','V-Wah','a','Vox V847'],['fassel','C-Wah','a','Dunlop Cry Baby'],['','C-Wah|V-Wah','a','wah']],
 pitch:[['wham','PRE:Hammy|WAH:Hammy','a','DigiTech Whammy'],['harmony','PRE:Harmonizer 1|PRE:Harmony 1','a','harmonizer'],['octa|sub','PRE:OCTA','a','octaver'],['','PRE:Pitch','a','pitch shifter']],
 filter:[['mutant|envelope','PRE:T-Wah','a','Musitronics Mu-Tron III'],['pattern|step','PRE:Step Filter','a','step filter'],['','PRE:A-WAH','a','auto filter']],
 vol:[['','VOL:Volume','a','volume']]};
const FAMTAB={amp:AMP,cab:CAB,dist:DST,comp:PRE,gate:NR,eq:EQ,mod:MOD,delay:DLY,reverb:RVB,wah:WAH,pitch:PRE,filter:PRE,vol:VOL};
// categoria pelo comeco do nome (depois do prefixo HD2_, HX2_...): [categoria, padrao]
const CATS=[['amp',/^(preamp|amp)/],['cab',/^(dualcab|cabmicir|cab)/],['ir',/^(impulseresponse|impulse|ir)/],['dist',/^dist/],['comp',/^(compressor|comp|dynamics|autoswell)/],['gate',/^(gate|noisegate|hardgate)/],['eq',/^eq/],
 ['mod',/^(mod|chorus|flanger|phaser|tremolo|rotary|vibrato|vibe|detune|ringmod)/],['delay',/^delay/],['reverb',/^reverb/],['wah',/^wah/],['pitch',/^(pitch|whammy|octa|harmony|polycapo)/],['filter',/^filter/],['vol',/^(volpan|volume|vol|gain)/],
 ['util',/^(pan|looper|fxloop|send|return|split|merge|join|appdsp|input|output|synth|variax|powercab)/]];
/** {cat, resto, preamp}: categoria do modelo do Helix e o nome sem prefixo nem categoria. */
function categoria(id){ const c=norm(String(id||'').replace(/^[A-Za-z0-9]+_/,'')); for(const [k,re] of CATS){ const m=c.match(re); if(m) return {cat:k,resto:c.slice(m[0].length),preamp:/^preamp/.test(c)}; } return {cat:null,resto:c,preamp:false}; }
/** Nome legivel: HD2_AmpBritPlexiBrt -> Brit Plexi Brt. */
function nomeLegivel(id){ let s=String(id||'').replace(/^[A-Za-z0-9]+_/,'').replace(/^(Preamp|Amp|DualCab|CabMicIr_?|Cab|Dist|Compressor|Comp|Gate|EQ|Eq|Mod|Delay|Reverb|Wah|Pitch|Filter|VolPan|Vol|Chorus(?=[A-Z0-9]))/,'');
  s=s.replace(/^(\dx(?:12|10|15|8))(?=[0-9A-Za-z])/,'$1 ').replace(/WithPan$/,'').replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g,'$1 $2').replace(/([a-wyz])(\d)/g,'$1 $2').replace(/(\d)([A-Z]\d)/g,'$1 $2').replace(/\s+/g,' ').trim();
  return (s||String(id||'?')).slice(0,40); }

// ---- parametros: nome do knob da pedaleira -> nomes do Helix (normalizados), na ordem de preferencia
const SIN={gain:['drive','gain','distortion','fuzz','sustain','boost'],gain1:['drive','gain'],gain2:['drive','gain'],input:['drive','gain'],fuzz:['fuzz','gain','sustain','drive'],sustain:['sustain','sensitivity','compression','fuzz','gain','drive'],
 tone:['tone','treble','filter'],filter:['filter','tone'],bass:['bass','low'],low:['bass','low'],middle:['mid','middle'],contour:['mid','contour'],treble:['treble','high'],high:['treble','high'],presence:['presence'],tonecut:['cut'],
 volume:['chvol','level','output','volume'],master:['chvol','master','level'],mix:['mix','wet','blend'],blend:['blend','mix'],dlymix:['mix'],mixa:['mixl','mix'],mixb:['mixr','mix'],
 time:['time','lefttime','delaytime'],timea:['lefttime','time'],timeb:['righttime','time'],feedback:['feedback','leftfeedback','fdbk'],feedbacka:['leftfeedback','feedback'],feedbackb:['rightfeedback','feedback'],
 rate:['speed','rate'],flgrate:['speed','rate'],trmrate:['speed','rate'],phsrate:['speed','rate'],panrate:['speed','rate'],depth:['depth','intensity'],flgdepth:['depth'],trmdepth:['intensity','depth'],phsdepth:['depth'],pandepth:['depth','intensity'],
 predelay:['predelay'],decay:['decay'],threshold:['threshold','thresh'],ratio:['ratio'],attack:['attack'],release:['release'],position:['position','pedal'],lowcut:['lowcut'],highcut:['highcut'],sens:['sensitivity','sens'],q:['q'],
 spread:['spread'],tightness:['tight'],tight:['tight']};
const SEG=new Set(['time','lefttime','righttime','delaytime','predelay']), VEL=new Set(['speed','rate']), HZ=new Set(['lowcut','highcut']);
const passo=(q,v)=>{ const st=q.st||1; return +Math.min(q.mx,Math.max(q.mn,Math.round(v/st)*st)).toFixed(4); };
const num=v=>typeof v==='number'&&Number.isFinite(v);
/** Valor do Helix (nome h, ja normalizado) -> valor do knob q. Devolve undefined quando nao da para saber. */
function valor(q,h,v,cat){ if(!num(v)) return undefined; const kq=norm(q.n), bip=q.mn<0&&q.mx>0;
  if(SEG.has(h)) return v>10?v:v*1000;                                   // segundos -> ms
  if(VEL.has(h)) return q.mx<=10?v:v*10;                                 // Hz -> Rate (0,1..10 Hz) ou 0..100
  if(HZ.has(h)) return v;
  if(h==='threshold'||h==='thresh') return v<=0?q.mn+(Math.max(-96,v)+96)/96*(q.mx-q.mn):v<=1?q.mn+v*(q.mx-q.mn):undefined;   // dB -> 0..100
  if(h==='decay'&&v>1) v=Math.min(1,v/10);                               // segundos -> 0..1
  if((h==='level'||h==='output')&&cat!=='dist') return undefined;          // Level em dB nos outros blocos
  if(kq==='volume'&&cat!=='dist'&&cat!=='amp') return undefined;
  if(v<0||v>1) return v>=q.mn&&v<=q.mx?v:undefined;
  return bip?v*q.mx:q.mn+v*(q.mx-q.mn); }
// EQ: banda pela frequencia
const HZDE=s=>{ const m=String(s).replace(',','.').match(/^(\d+(?:\.\d+)?)\s*(k?)hz$/i); return m?+m[1]*(m[2]?1000:1):null; };
const HZNOME={bass:100,low:100,lowmid:400,lomid:400,mid:800,middle:800,highmid:1600,himid:1600,treble:4000,high:6000};
function eqBandas(m,P){ const out={}, H=[]; for(const [k,v] of Object.entries(P)){ if(!num(v)) continue; const hz=HZDE(k)||HZDE(k.replace(/^(freq|band)/i,''))||HZNOME[norm(k)]; if(hz) H.push([hz,v]); }
  for(const q of m.p){ if(q.t==='Switch'||q.o) continue; const hz=HZDE(q.n); if(!hz||!H.length) continue; let b=null; for(const x of H){ const d=Math.abs(Math.log(x[0]/hz)); if(d<0.45&&(!b||d<b[0])) b=[d,x[1]]; } if(!b) continue;
    out[q.s]=passo(q,Math.abs(q.mx)<=12.01?b[1]:b[1]*q.mx/12); } return out; }

// ---- modelos da pedaleira
const padrao=m=>{ const a=new Array(15).fill(0); for(const q of m.p) a[q.s]=q.d; return a; };
const usaveis=(cat,f)=>cat.f[f].models.filter(m=>m.snap==null&&m.ir==null&&!m.fora&&!/^(hold|freeze)$/i.test(m.n));
const acha=(cat,f,nome)=>{ const n=norm(nome); return usaveis(cat,f).find(m=>norm(m.n)===n)||null; };
/** Candidatos [familia, modelo] de uma linha da tabela. Um drive tambem serve no PRE quando o PRE tem o mesmo modelo. */
function candidatos(cat,fam0,lista){ const C=[]; for(const s of String(lista).split('|')){ const m=s.match(/^([A-Z]{2,3}):(.*)$/), f=m?FAMN.indexOf(m[1]):fam0, n=m?m[2]:s, x=f>=0&&acha(cat,f,n); if(x) C.push([f,x]); }
  if(fam0===DST) for(const [f,m] of C.slice()) if(f===DST){ const p=acha(cat,PRE,m.n); if(p) C.push([PRE,p]); } return C; }
const linha=(cat,c)=>{ for(const L of TAB[c.cat]||[]){ if(!L[0]||new RegExp(L[0]).test(c.resto)) return L; } return null; };
const PADRAO={amp:['Dark Twin','UK 800'],cab:'UK GRN 1|Dark Twin'};

// ---- leitura do .hlx
const ehHlx=j=>!!(j&&j.data&&typeof j.data==='object'&&j.data.tone&&typeof j.data.tone==='object'&&(j.data.tone.dsp0||j.data.tone.dsp1));
function le(x){ if(x&&typeof x==='object'&&!(x instanceof Uint8Array)) return x; const s=x instanceof Uint8Array?new TextDecoder().decode(x):String(x||''); try{ return JSON.parse(s.replace(/^\uFEFF/,'')); }catch(e){ throw Error('o arquivo do Helix está com defeito'); } }
const params=b=>{ const P={}; for(const [k,v] of Object.entries(b)) if(k[0]!=='@'&&(num(v)||typeof v==='boolean')) P[k]=v; return P; };
/** Blocos de um dsp, na ordem do som: caminho A pela posicao, depois o B. */
function blocosDsp(t,d){ const x=t[d]; if(!x||typeof x!=='object') return []; const L=[];
  for(const k of Object.keys(x)) if(/^block\d+$/.test(k)&&x[k]&&typeof x[k]==='object'&&typeof x[k]['@model']==='string') L.push({dsp:d,chave:k,b:x[k],path:+x[k]['@path']===1?1:0,pos:+x[k]['@position']||0,n:+k.slice(5)});
  return L.sort((a,b)=>a.path-b.path||a.pos-b.pos||a.n-b.n); }

/* Status: igual (mesmo equipamento), aproximado (outro modelo parecido), fora (nao entrou), extra (posto pelo programa para o preset tocar).
   codigo: mesmo, parecido, tipo, paralelo, ir, caminhoB, ocupado, processador, semEquivalente, utilidade, desconhecido, irExtra, semAmp, semCab. */
const MOTIVO={mesmo:'mesmo equipamento de referência',parecido:'o modelo mais próximo que a pedaleira tem',tipo:'modelo que o programa não conhece: usei um do mesmo tipo',paralelo:'no Helix tocava em paralelo; aqui fica em série',
 ir:'o IR do Helix não vem no arquivo: usei a caixa que combina com o amplificador',irExtra:'o IR do Helix não vem no arquivo, e o preset já tem uma caixa',caminhoB:'estava no caminho paralelo B do Helix e o bloco já está em uso',
 ocupado:'o bloco deste tipo já está em uso',processador:'ficou de fora para não pesar no processador',semEquivalente:'a pedaleira não tem um efeito parecido',utilidade:'bloco de ligação do Helix (loop, envio, looper), sem equivalente',
 desconhecido:'bloco do Helix que o programa não conhece',semAmp:'o Helix não tinha amplificador: pus um desligado, porque a pedaleira precisa dele',semCab:'o Helix não tinha caixa: pus uma desligada, que combina com o amplificador'};

/** Converte. j: o .hlx (objeto, texto ou bytes). cat: catalogo da pedaleira (core.js Catalog). o: {modelo:'lt'|'gp200', livre, C (core.js)}.
    -> {nome, preset, prst, timbre, relatorio, snapshots, controles, contagem, avisos} */
function converte(j,cat0,o){ o=o||{}; j=le(j); if(!ehHlx(j)) throw Error('este arquivo não é um preset do Helix');
  const cat=cat0.fabrica?cat0.fabrica():cat0, t=j.data.tone, rel=[], usados=[], PES=T.PESADO||{}; let pesados=0;
  const ocupa=f=>usados.some(u=>u.f===f), livreSlot=f=>{ if(!o.livre||f===AMP||f===CAB||f===NR) return false; return true; };
  /* cabe: familia livre, ou (com blocos livres) algum lugar sobrando. Simula o T.montar para nao prometer o que ele recusa. */
  const cabe=f=>{ if(!ocupa(f)) return true; if(!livreSlot(f)) return false; const quer=new Set([...usados.map(u=>u.f),f]), uso=[]; for(const u of [...usados,{f}]){ let k=u.f; if(uso.includes(k)) k=[10,1,7,0,6,4,2].find(z=>!quer.has(z)&&!uso.includes(z)); if(k===undefined) return false; uso.push(k); } return true; };
  const entra=(f,m)=>{ if(!cabe(f)) return 'ocupado'; if(f!==AMP&&(PES[FAMN[f]]||[]).includes(m.i)){ if(pesados>=2) return 'processador'; } return null; };
  function bloco(e,P,c,origem){ // e: {id,nome,ligado,dsp,chave,path}
    const r={id:e.id,nome:e.nome,real:'',status:'fora',codigo:'',motivo:'',vira:'',f:null,i:null,ligado:!!e.ligado,dsp:e.dsp||'',caminho:e.path?'B':'A'}; rel.push(r);
    const fora=cd=>{ r.status='fora'; r.codigo=cd; r.motivo=MOTIVO[cd]; return r; };
    if(!c.cat) return fora('desconhecido'); if(c.cat==='util') return fora('utilidade');
    let L=c.cat==='ir'?null:linha(cat,c), C, igual=false, cod;
    if(c.cat==='ir'){ if(ocupa(CAB)) return fora('irExtra'); C=candidatos(cat,CAB,cabDoAmp()); cod='ir'; }
    else if(L&&L[1]===null){ r.real=L[3]; return fora('semEquivalente'); }
    else if(L){ r.real=L[3]; C=candidatos(cat,FAMTAB[c.cat],L[1]); cod=L[2]==='i'?'mesmo':'parecido'; igual=L[2]==='i'; }
    if(!C||!C.length){ const f=FAMTAB[c.cat]; if(f===undefined) return fora('desconhecido'); const pd=c.cat==='amp'?PADRAO.amp[num(P.Drive)&&P.Drive>=0.6?1:0]:c.cat==='cab'?PADRAO.cab:null; C=pd?candidatos(cat,f,pd):[]; if(!C.length){ const u=usaveis(cat,f); if(u.length) C=[[f,u[0]]]; } cod='tipo'; igual=false; if(!C.length) return fora('semEquivalente'); }
    let esc=null, prob=null; for(const [f,m] of C){ const x=entra(f,m); if(!x){ esc=[f,m]; break; } prob=prob||x; }
    if(!esc) return fora(e.path&&prob!=='processador'?'caminhoB':prob||'ocupado');
    const [f,m]=esc; if(igual&&m!==C[0][1]&&norm(m.n)!==norm(C[0][1].n)) igual=false; if(f!==AMP&&(PES[FAMN[f]]||[]).includes(m.i)) pesados++;
    // valores: padrao do modelo, depois o que o Helix diz
    const fl=padrao(m), Pn={}; for(const [k,v] of Object.entries(P)) Pn[norm(k)]=v;
    if(f===EQ) Object.assign(fl,eqBandas(m,P));
    for(const q of m.p){ if(q.t==='Switch'){ if(/sync/i.test(q.n)) fl[q.s]=0; else if(/^bright$/i.test(q.n)) fl[q.s]=/brt|bright/.test(c.resto)?1:0; else if(/^trail$/i.test(q.n)&&typeof e.trails==='boolean') fl[q.s]=e.trails?1:0; continue; }
      if(q.o||f===EQ&&HZDE(q.n)) continue; const kq=norm(q.n), S=SIN[kq]||[kq]; let v;
      for(const h of S){ if(Pn[h]===undefined) continue; v=valor(q,h,Pn[h],c.cat); if(v!==undefined) break; }
      if(v===undefined) continue; if(f===AMP&&/^(volume|master)$/.test(kq)) v=Math.min(v,75); fl[q.s]=passo(q,v); }
    usados.push({f,m,fl,on:!!e.ligado,r}); r.f=f; r.i=m.i; r.vira=FAMN[f]+' · '+m.n; r.status=e.path?'aproximado':igual?'igual':'aproximado'; r.codigo=e.path?'paralelo':cod; r.motivo=MOTIVO[r.codigo]; if(origem) r.origem=origem; return r; }
  // caixa que combina com o amplificador ja escolhido (o catalogo da LT diz qual; o da GP-200 comum nao)
  function cabDoAmp(){ const a=usados.find(u=>u.f===AMP); if(a&&a.m.cab!==undefined){ const c=cat.dec(CAB,a.m.cab); const m=c&&c.f===CAB&&!c.none&&cat.model(CAB,c.i); if(m&&m.ir==null) return m.n; }
    if(a&&a.r&&a.r.id){ const L=linha(cat,{cat:'cab',resto:norm(a.r.id).replace(/^[a-z0-9]*?(preamp|amp)/,'')}); if(L&&L[1]) return L[1]; } return PADRAO.cab; }
  // 1) noise gate da entrada
  for(const d of ['dsp0','dsp1']){ const x=t[d]; if(!x||typeof x!=='object') continue; for(const k of ['inputA','inputB']){ const g=x[k]; if(g&&g.noiseGate===true){ bloco({id:d+'.'+k,nome:'Input Noise Gate',ligado:true,dsp:d},{Threshold:num(g.threshold)?g.threshold:-48},{cat:'gate',resto:''},'entrada'); break; } } }
  // 2) os blocos, caminho A primeiro
  const todos=[...blocosDsp(t,'dsp0'),...blocosDsp(t,'dsp1')], A=todos.filter(z=>!z.path), B=todos.filter(z=>z.path);
  const lista=[...A,...B];
  for(const z of lista){ const b=z.b, id=b['@model'], c=categoria(id), e={id,nome:nomeLegivel(id),ligado:b['@enabled']!==false,dsp:z.dsp,chave:z.chave,path:z.path,trails:typeof b['@trails']==='boolean'?b['@trails']:undefined};
    const r=bloco(e,params(b),c); r.chave=z.chave;
    // bloco amp+caixa: a caixa esta em dspN.cabN
    if(c.cat==='amp'&&typeof b['@cab']==='string'&&t[z.dsp]&&t[z.dsp][b['@cab']]&&typeof t[z.dsp][b['@cab']]['@model']==='string'){ const cb=t[z.dsp][b['@cab']], cid=cb['@model'], cc=categoria(cid);
      if(cc.cat==='cab'){ const rc=bloco({id:cid,nome:nomeLegivel(cid),ligado:e.ligado,dsp:z.dsp,path:z.path},params(cb),cc,'amp+cab'); rc.chave=z.chave+'.'+b['@cab']; } } }
  // 3) a pedaleira precisa de AMP e CAB: o que falta entra desligado
  if(!ocupa(AMP)){ const m=acha(cat,AMP,PADRAO.amp[0])||usaveis(cat,AMP)[0]; usados.push({f:AMP,m,fl:padrao(m),on:false,extra:true}); rel.push({id:null,nome:'',real:'',status:'extra',codigo:'semAmp',motivo:MOTIVO.semAmp,vira:'AMP · '+m.n,f:AMP,i:m.i,ligado:false,dsp:'',caminho:'A'}); }
  if(!ocupa(CAB)){ const C=candidatos(cat,CAB,cabDoAmp()), m=C.length?C[0][1]:usaveis(cat,CAB)[0]; usados.push({f:CAB,m,fl:padrao(m),on:false,extra:true}); rel.push({id:null,nome:'',real:'',status:'extra',codigo:'semCab',motivo:MOTIVO.semCab,vira:'CAB · '+m.n,f:CAB,i:m.i,ligado:false,dsp:'',caminho:'A'}); }
  // ordem: a do Helix; a caixa logo depois do amplificador quando vinha antes dele; o noise gate da entrada no comeco
  let ord=usados.slice(); const ia=ord.findIndex(u=>u.f===AMP), ic=ord.findIndex(u=>u.f===CAB); if(ic>=0&&ia>=0&&ic<ia){ const [cb]=ord.splice(ic,1); ord.splice(ord.findIndex(u=>u.f===AMP)+1,0,cb); }
  // confere com a mesma regra do T.montar (que recebe a lista inteira): o que nao couber sai, com o motivo
  for(let n=0;n<12;n++){ const quer=new Set(ord.map(u=>u.f)), uso=[]; let ruim=-1; ord.forEach((u,j)=>{ if(ruim>=0) return; let k=u.f; if(uso.includes(k)) k=o.livre&&k!==AMP&&k!==CAB&&k!==NR?[10,1,7,0,6,4,2].find(z=>!quer.has(z)&&!uso.includes(z)):undefined; if(k===undefined) ruim=j; else uso.push(k); });
    if(ruim<0) break; const [u]=ord.splice(ruim,1); usados.splice(usados.indexOf(u),1); if(u.r) Object.assign(u.r,{status:'fora',codigo:'ocupado',motivo:MOTIVO.ocupado,vira:'',f:null,i:null}); }
  const nome=T.nomeCurto(j.data.meta&&typeof j.data.meta.name==='string'?j.data.meta.name:'')||'Helix';
  const timbre={nome,explicacao:'',blocos:ord.map(u=>({f:u.f,i:u.m.i,m:u.m,fl:u.fl.slice(),on:u.on})),avisos:[]};
  // snapshots e controles: ficam no relatorio (a pedaleira recebe o estado atual de cada bloco)
  const snaps=[]; for(let s=0;s<8;s++){ const x=t['snapshot'+s]; if(!x||typeof x!=='object'||x['@valid']===false) continue; const bl=x.blocks||{}; let muda=0;
    for(const u of usados){ const r=u.r; if(!r||!r.chave||!r.dsp) continue; const v=bl[r.dsp]&&bl[r.dsp][r.chave.split('.')[0]]; if(typeof v==='boolean'&&v!==u.on) muda++; }
    snaps.push({n:s,nome:typeof x['@name']==='string'?x['@name'].slice(0,16):'',muda}); }
  let controles=0; for(const sec of ['controller','footswitch']){ const x=t[sec]; if(!x||typeof x!=='object') continue; for(const d of Object.values(x)) if(d&&typeof d==='object') for(const b of Object.values(d)) if(b&&typeof b==='object') controles+=sec==='controller'?Object.keys(b).length:1; }
  const contagem={igual:0,aproximado:0,fora:0,extra:0}; for(const r of rel) contagem[r.status]++;
  const out={nome,timbre,relatorio:rel,snapshots:{total:snaps.length,lista:snaps,convertidos:false},controles,contagem,livre:!!o.livre,modelo:o.modelo||'lt'};
  const C=o.C||(o.semPreset?null:core()); if(C){ out.preset=preset(C,cat,out); out.prst=prst(C,cat0,out.preset,out.modelo); }
  return out; }
/** Preset (o objeto do core.js) a partir da conversao. */
function preset(C,cat,r){ const fab=cat.fabrica?cat.fabrica():cat, p=C.parseData(C.fromPrst(T.branco()).data), av=T.montar(fab,p,r.timbre,r.livre);
  if(av.length) throw Error('o preset convertido não coube na pedaleira');
  r.timbre.blocos.forEach((b,j)=>{ p.blocks[p.chain[j]].on=b.on; }); p.note='Convertido do Helix'; return p; }
/** Bytes do .prst, para abrir pelo mesmo caminho de um arquivo. */
function prst(C,cat,p,modelo){ const d=C.buildData(p,cat); return modelo==='gp200'?C.toPrst(d):C.toPrst(d,T.branco()); }
/** Linhas da tabela sem nenhum modelo neste catalogo (para os testes: a tabela tem de servir nas duas pedaleiras). */
const faltam=cat0=>{ const cat=cat0.fabrica?cat0.fabrica():cat0, L=[]; for(const [c,T2] of Object.entries(TAB)) for(const x of T2) if(x[1]!==null&&!candidatos(cat,FAMTAB[c],x[1]).length) L.push(c+':'+x[0]); return L; };
return {converte,preset,prst,categoria,nomeLegivel,ehHlx,faltam,TAB,MOTIVO};
});
