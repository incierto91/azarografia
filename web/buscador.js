// Buscador "Encuéntrate": índice ligero en el cliente. Funciona en navegador y en Node (pruebas).
(function(root){
"use strict";
const DASH=/[\u2010-\u2015\u2212\-_.'’\s]+/g;
function nrm(s,keepOrder){
  s=(s||"").replace(DASH," ");
  s=s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  if(!keepOrder&&s.includes(",")){const i=s.indexOf(",");const a=s.slice(0,i).trim().split(" ").length,b=s.slice(i+1).trim().split(" ").length;
    if(a<=3&&b<=3&&!s.slice(i+1).includes(","))s=s.slice(i+1)+" "+s.slice(0,i)}
  return s.replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
}
const STOP=new Set(["de","del","la","las","los","y","e","van","von","da","dos","das","di"]);
function toks(s,k){return nrm(s,k).split(" ").filter(t=>t&&!STOP.has(t))}
const ALIAS={banxico:"bank of mexico",colmex:"el colegio de mexico",colef:"el colegio de la frontera norte",tec:"tecnologico de monterrey",itesm:"tecnologico de monterrey",udg:"universidad de guadalajara",uam:"universidad autonoma metropolitana",inegi:"national institute of statistics and geography"};
function lev(a,b,max){
  const la=a.length,lb=b.length;if(Math.abs(la-lb)>max)return max+1;
  let p=new Array(lb+1),c=new Array(lb+1),pp=null;for(let j=0;j<=lb;j++)p[j]=j;
  for(let i=1;i<=la;i++){c[0]=i;let mn=c[0];
    for(let j=1;j<=lb;j++){let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
      if(pp&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,pp[j-2]+1);
      c[j]=v;if(v<mn)mn=v}
    if(mn>max)return max+1;pp=p.slice();const t=p;p=c;c=t}
  return p[lb];
}
function build(D){
  const P=D.P,N=D.nodes,inst=D.inst;
  const vocab=new Map();           // token -> [persona,...]
  const pt=[];                     // tokens por persona
  const pinst=[];                  // tokens de institución por persona
  const instTok=inst.map(r=>new Set(toks(r[1]+" "+r[2],1)));
  const instShort=new Map();inst.forEach((r,i)=>{const k=nrm(r[2]||"",1);if(k){if(!instShort.has(k))instShort.set(k,[]);instShort.get(k).push(i)}});
  for(const [a,full] of Object.entries(ALIAS)){const L=inst.map((r,i)=>[r,i]).filter(([r])=>nrm(r[1],1).includes(full)||nrm(r[2]||"",1)===full).map(x=>x[1]);if(L.length)instShort.set(a,(instShort.get(a)||[]).concat(L))}
  const nameKey=new Map();
  const NOPERS=/(comit[eé]|editorial|copyright|redacci[oó]n|anonymous|an[oó]nimo|consejo editorial|editor(es|s)?\b|board|staff|secretar[ií]a|universidad|instituto)/i;
  for(let p=0;p<P.length;p++){
    if(NOPERS.test(P[p][0])){pt.push([]);pinst.push(new Set());continue}
    const S=new Set();for(const v of P[p][6])for(const t of toks(v))S.add(t);
    // apellidos compuestos con guion también como un solo token ("perezsoto")
    for(const v of P[p][6]){const raw=(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
      for(const m of raw.matchAll(/([a-z]+)[\u2010-\u2015\-]([a-z]+)/g))S.add(m[1]+m[2])}
    pt.push([...S]);for(const t of S){let a=vocab.get(t);if(!a)vocab.set(t,a=[]);a.push(p)}
    const I=new Set();for(const i of P[p][5])for(const t of instTok[i]||[])I.add(t);pinst.push(I);
    const k=nrm(P[p][0]);if(!nameKey.has(k))nameKey.set(k,[]);nameKey.get(k).push(p);
  }
  // personas por perfil de OpenAlex, por ORCID
  const byA=new Map(),byO=new Map();
  D.auth.forEach((r,i)=>byA.set(r[0],D.pa[i]));
  P.forEach((r,p)=>{if(r[2])byO.set(r[2].toUpperCase(),p)});
  // obras por persona y por DOI/ID
  const pw=P.map(()=>[]);N.forEach((nd,n)=>{const s=new Set();for(const a of nd[6])s.add(D.pa[a]);for(const p of s)pw[p].push(n)});
  const byDoi=new Map(),byW=new Map();N.forEach((nd,n)=>{if(nd[8])byDoi.set(nd[8].toLowerCase(),n);byW.set(nd[9],n)});
  // índice de títulos (tokens >=4 letras); con la carga en dos tiempos (v1.4.2) se completa con titulos(I) cuando llegan títulos y DOI
  const tvocab=new Map();
  N.forEach((nd,n)=>{for(const t of new Set(toks(nd[0])))if(t.length>=4){let a=tvocab.get(t);if(!a)tvocab.set(t,a=[]);a.push(n)}});
  const instIdx=inst.map((r,i)=>({i,t:instTok[i],n:0}));N.forEach(nd=>{for(const i of nd[5])instIdx[i].n++});
  const vlist=[...vocab.keys()];
  return {P,D,vocab,vlist,pt,pinst,nameKey,byA,byO,pw,byDoi,byW,tvocab,instIdx,instShort};
}
function topWork(I,p){let b=-1,bc=-1;for(const n of I.pw[p]){const c=I.D.nodes[n][4];if(c>bc){bc=c;b=n}}return b}
function tokMatches(I,q,isLast){
  // devuelve Map(token->puntaje)
  const out=new Map();
  const ex=I.vocab.get(q);if(ex)out.set(q,3);
  if(q.length===1){for(const t of I.vlist)if(t[0]===q&&!out.has(t))out.set(t,1.1);return out}
  const maxd=q.length>=8?2:q.length>=4?1:0;
  for(const t of I.vlist){
    if(out.has(t))continue;
    if(isLast&&q.length>=2&&t.startsWith(q)){out.set(t,2.4);continue}
    if(maxd&&Math.abs(t.length-q.length)<=maxd){const d=lev(q,t,maxd);if(d<=maxd)out.set(t,d===1?2:1.5)}
    else if(q.length>=4&&t.length>=4&&(t.startsWith(q)))out.set(t,2.2);
  }
  return out;
}
function search(I,query,lim=10){
  const raw=(query||"").trim();if(!raw)return {tipo:"vacio",personas:[]};
  const P=I.P;
  // ORCID
  const om=raw.match(/(\d{4}-\d{4}-\d{4}-\d{3}[\dXx])/);
  if(om){const p=I.byO.get(om[1].toUpperCase());return {tipo:"orcid",personas:p!=null?[{p,s:99}]:[]}}
  // IDs de OpenAlex (uno o varios)
  const am=raw.match(/A\d{6,}(~\d)?/gi);
  if(am){const ps=[...new Set(am.map(a=>I.byA.get(a.toUpperCase())).filter(x=>x!=null))];return {tipo:"id",personas:ps.map(p=>({p,s:99}))}}
  // DOI o ID de obra
  const dm=raw.match(/10\.\d{4,9}\/\S+/i)||null;
  const wm=raw.match(/\bW\d{6,}\b/i);
  if(dm||wm){const n=dm?I.byDoi.get(dm[0].toLowerCase().replace(/[.,;]$/,"")):I.byW.get(wm[0].toUpperCase());
    if(n==null)return {tipo:"obra",personas:[],obras:[]};
    const ps=[...new Set(I.D.nodes[n][6].map(a=>I.D.pa[a]))];return {tipo:"obra",obras:[n],personas:ps.map(p=>({p,s:50}))}}
  const q0=toks(raw);if(!q0.length)return {tipo:"vacio",personas:[]};
  // instituciones: siglas/alias exactos ("itam", "banxico") o todas las palabras de la consulta en el nombre
  const instHit=new Set();const qInst=new Set();
  for(const t of q0){const L=I.instShort.get(t);if(L){L.forEach(i=>instHit.add(i));qInst.add(t)}}
  if(!instHit.size&&q0.length>=2)for(const it of I.instIdx){if(q0.every(t=>it.t.has(t)))instHit.add(it.i)}
  const instSet=new Set();for(const t of qInst)for(const i of I.instShort.get(t))instSet.add(i);
  const q=q0.filter(t=>!qInst.has(t));
  if(!q.length){ // solo institución: personas con más trabajos ahí
    const ins=[...instHit].sort((a,b)=>I.instIdx[b].n-I.instIdx[a].n).slice(0,3);
    const ps=[];for(let p=0;p<P.length;p++)if(P[p][5].some(i=>instSet.has(i)))ps.push({p,s:P[p][7]});
    ps.sort((a,b)=>b.s-a.s);return {tipo:"institucion",personas:ps.slice(0,lim),obras:[],insts:ins};
  }
  const sc=new Map(),hits=new Map();
  q.forEach((t,k)=>{
    const m=tokMatches(I,t,k===q.length-1);const best=new Map();
    for(const [tok,s] of m)for(const p of I.vocab.get(tok)){if((best.get(p)||0)<s)best.set(p,s)}
    for(const [p,s] of best){sc.set(p,(sc.get(p)||0)+s);hits.set(p,(hits.get(p)||0)+1)}
  });
  if(instSet.size)for(const [p,s] of sc){if(P[p][5].some(i=>instSet.has(i)))sc.set(p,s+2.5)}
  const need=q.length>=3?q.length-1:q.length;
  let res=[];
  for(const [p,s] of sc){const h=hits.get(p);if(h<need)continue;
    // tamaño del nombre principal (no de todas sus variantes: un perfil con muchas variantes no debe perder contra un duplicado de 1 trabajo)
    const nameT=toks(P[p][0]).length;let bonus=Math.log10(1+P[p][7])*0.6+(h>=q.length?1:0);
    // bonificación si el orden coincide con el nombre principal (con una sola palabra no: «Venegas» no debe preferir «Venegas-Martínez Francisco», 1 trabajo)
    const key=nrm(P[p][0]),qs=q.join(" ");if(key===qs||(q.length>=2&&key.split(" ").sort().join(" ")===q.slice().sort().join(" ")))bonus+=1.5;else if(q.length>=2&&key.startsWith(qs))bonus+=0.6;
    res.push({p,s:s+bonus-0.04*Math.max(0,nameT-q.length)})}
  res.sort((a,b)=>b.s-a.s);res=res.slice(0,lim);
  // títulos
  let obras=[];
  const qt=toks(raw,1).filter(t=>t.length>=4);
  if(qt.length>=2){const cnt=new Map();for(const t of qt){const L=I.tvocab.get(t);if(L)for(const n of L)cnt.set(n,(cnt.get(n)||0)+1)}
    const needT=Math.max(2,Math.ceil(qt.length*0.75));
    obras=[...cnt].filter(([n,c])=>c>=needT).sort((a,b)=>b[1]-a[1]||I.D.nodes[b[0]][4]-I.D.nodes[a[0]][4]).slice(0,5).map(x=>x[0])}
  const insts=[...instHit].sort((a,b)=>I.instIdx[b].n-I.instIdx[a].n).slice(0,3);
  return {tipo:"texto",personas:res,obras,insts};
}
function suggest(I,query){ // sugerencias para "no apareces"
  const q=toks(query);const out=new Map();
  for(const t of q){if(t.length<3)continue;for(const v of I.vlist){if(v[0]!==t[0])continue;if(lev(t,v,2)<=2)for(const p of I.vocab.get(v))out.set(p,(out.get(p)||0)+1)}}
  return [...out].sort((a,b)=>b[1]-a[1]||I.P[b[0]][7]-I.P[a[0]][7]).slice(0,5).map(x=>x[0]);
}
function titulos(I){const N=I.D.nodes;I.byDoi.clear();I.tvocab.clear();
  N.forEach((nd,n)=>{if(nd[8])I.byDoi.set(nd[8].toLowerCase(),n);for(const t of new Set(toks(nd[0])))if(t.length>=4){let a=I.tvocab.get(t);if(!a)I.tvocab.set(t,a=[]);a.push(n)}})}
const api={nrm,toks,lev,build,search,suggest,topWork,titulos};
if(typeof module!=="undefined")module.exports=api;else root.Buscador=api;
})(typeof window!=="undefined"?window:globalThis);
