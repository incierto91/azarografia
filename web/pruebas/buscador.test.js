// Batería de pruebas del buscador. Uso: node pruebas/buscador.test.js [ruta sitio_datos.json]
const fs=require("fs"),path=require("path");
const B=require("../buscador.js");
const F=process.argv[2]||path.join(__dirname,"../../datos/sitio_datos.json");
const D=JSON.parse(fs.readFileSync(F));const I=B.build(D);const P=D.P;
let seed=20261205;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
const pick=a=>a[Math.floor(rnd()*a.length)];
const strip=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function typo(w){if(w.length<5)return w;const i=1+Math.floor(rnd()*(w.length-2));const k=Math.floor(rnd()*3);
  if(k===0)return w.slice(0,i)+w.slice(i+1);if(k===1)return w.slice(0,i)+w[i+1]+w[i]+w.slice(i+2);return w.slice(0,i)+"x"+w.slice(i+1)}
function parts(nm){const t=nm.replace(/[,]/g," ").split(/\s+/).filter(Boolean);return t}
// población: personas con >=2 trabajos y nombre de >=2 palabras
const pop=[];P.forEach((p,i)=>{if(p[7]>=2&&parts(p[0]).length>=2&&!/copyright|^\W/i.test(p[0]))pop.push(i)});
const hard={acento:pop.filter(i=>/[áéíóúÁÉÍÓÚ]/.test(P[i][0])),enie:pop.filter(i=>/ñ/i.test(P[i][0])),guion:pop.filter(i=>/[-‐]/.test(P[i][0])),
  dos_apellidos:pop.filter(i=>parts(P[i][0]).length>=3),homonimo:pop.filter(i=>(I.nameKey.get(B.nrm(P[i][0]))||[]).length>1),orcid:pop.filter(i=>P[i][2])};
const cases=[];
function add(tipo,q,p,extra){cases.push({tipo,q,p,...(extra||{})})}
const used=new Set();
for(let k=0;k<16;k++){for(const g of ["acento","enie","guion","dos_apellidos"]){const L=hard[g];if(!L.length)continue;const p=pick(L);used.add(p);
  const t=parts(P[p][0]);
  const kind=k%8;
  if(kind===0)add(g+"/exacto",P[p][0],p);
  if(kind===1)add(g+"/sin_acentos_minusculas",strip(P[p][0]).toLowerCase(),p);
  if(kind===2)add(g+"/apellidos_coma_nombre",t.slice(t.length>=4?2:1).join(" ")+", "+t.slice(0,t.length>=4?2:1).join(" "),p);
  if(kind===3)add(g+"/nombre_y_un_apellido",t[0]+" "+t[t.length>=3?t.length-2:1],p);
  if(kind===4){const s=t.length>=3?t.length-2:1;const tt=t.slice();tt[s]=typo(strip(tt[s]));add(g+"/error_de_dedo",tt.join(" "),p)}
  if(kind===5)add(g+"/inicial_y_apellidos",t[0][0]+". "+t.slice(1).join(" "),p);
  if(kind===6)add(g+"/orden_invertido_sin_coma",t.slice(1).join(" ")+" "+t[0],p);
  if(kind===7){const ins=P[p][5][0];add(g+"/nombre_mas_institucion",t[0]+" "+t[t.length>=3?t.length-2:1]+" "+(ins!=null?(D.inst[ins][2]||""):""),p)}
}}
for(let k=0;k<12;k++){const p=pick(hard.orcid);add("orcid",P[p][2],p)}
for(let k=0;k<12;k++){const p=pick(pop);const w=B.topWork(I,p);if(D.nodes[w][8])add("doi","https://doi.org/"+D.nodes[w][8],p,{w})}
for(let k=0;k<12;k++){const p=pick(pop);const w=B.topWork(I,p);const ti=D.nodes[w][0].split(/\s+/).slice(0,7).join(" ");if(ti.split(" ").length>=4)add("titulo",ti,p,{w})}
for(let k=0;k<12;k++){const p=pick(hard.homonimo);add("homonimo/exacto",P[p][0],p,{homon:true})}
for(let k=0;k<8;k++){const p=pick(pop);add("id_openalex",D.auth[P[p][1][0]][0],p)}
// casos de "no existe" (deben devolver vacío o pocas coincidencias débiles)
const nadie=["Zxqwerty Plokmijn","Aurelio Quetzalcóatl Xibalbá","Persona Inexistente Total","Wolfgang Amadeus Mozart","0000-0000-0000-0000","10.9999/no.existe.123"];
const R={},det=[];let n=0;
for(const c of cases){const r=B.search(I,c.q,10);const ps=r.personas.map(x=>x.p);
  let rank=ps.indexOf(c.p);
  // para DOI/título: válido si la persona está entre los autores de la obra encontrada
  if((c.tipo==="titulo")&&rank<0&&r.obras&&r.obras.includes(c.w))rank=0.5;
  // homónimos: válido en top-1 si el primero tiene exactamente el mismo nombre normalizado (la interfaz muestra ambos)
  const same=ps.length&&B.nrm(P[ps[0]][0])===B.nrm(P[c.p][0]);
  const t=c.tipo.split("/").pop();R[t]=R[t]||{n:0,top1:0,top5:0,top1_mismo_nombre:0};
  R[t].n++;if(rank===0||rank===0.5)R[t].top1++;if(rank>=0&&rank<5)R[t].top5++;if(rank===0||rank===0.5||same)R[t].top1_mismo_nombre++;n++;
  if(!(rank>=0&&rank<5))det.push({tipo:c.tipo,q:c.q,esperado:P[c.p][0],obtenido:ps.slice(0,3).map(p=>P[p][0])});
}
const tot={n:0,top1:0,top5:0,top1_mismo_nombre:0};for(const v of Object.values(R))for(const k in tot)tot[k]+=v[k];
const vac=nadie.map(q=>{const r=B.search(I,q);return {q,resultados:r.personas.length,sugerencias:B.suggest(I,q).length}});
// tiempo por consulta
const t0=Date.now();for(const c of cases)B.search(I,c.q);const ms=(Date.now()-t0)/cases.length;
const out={fecha:new Date().toISOString(),consultas:n,por_tipo:R,total:{...tot,top1_pct:+(100*tot.top1/tot.n).toFixed(1),top5_pct:+(100*tot.top5/tot.n).toFixed(1),top1_mismo_nombre_pct:+(100*tot.top1_mismo_nombre/tot.n).toFixed(1)},ms_por_consulta:+ms.toFixed(1),sin_resultado:vac,fallos:det};
fs.writeFileSync(path.join(__dirname,"resultados_buscador.json"),JSON.stringify(out,null,1));
fs.writeFileSync(path.join(__dirname,"casos_buscador.json"),JSON.stringify(cases.map(c=>({tipo:c.tipo,q:c.q,esperado:P[c.p][0],id:D.auth[P[c.p][1][0]][0]})),null,1));
console.log(JSON.stringify({consultas:n,total:out.total,ms:out.ms_por_consulta,por_tipo:R},null,0));
console.log("fallos:",det.length);det.slice(0,40).forEach(d=>console.log(" ",d.tipo,"|",d.q,"→",d.obtenido.join("; "),"(esperado",d.esperado+")"));
console.log("sin resultado:",JSON.stringify(vac));
const okMin=out.total.top5_pct>=90;process.exitCode=okMin?0:1;
