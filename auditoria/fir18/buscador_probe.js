// FIR-18: ¿la búsqueda abre el perfil principal? Sonda sobre sitio/datos/sitio.json (solo lectura)
const fs=require("fs");const B=require(process.argv[3]||"../../web/buscador.js");
const D=JSON.parse(fs.readFileSync(process.argv[2]||"sitio/datos/sitio.json"));const I=B.build(D),P=D.P;
const sk=s=>B.nrm(s).split(" ").filter(Boolean).sort().join(" ");
// duplicados por mismo conjunto de palabras del nombre principal
const G=new Map();P.forEach((r,p)=>{const k=sk(r[0]);if(!G.has(k))G.set(k,[]);G.get(k).push(p)});
const dups=[...G.values()].filter(a=>a.length>1);
let res={grupos_mismo_nombre_reordenado:dups.length,personas_en_grupos:dups.reduce((s,a)=>s+a.length,0)};
// consultas: nombre principal exacto, apellido(s), "Apellido Nombre" para personas con >=5 trabajos
const strip=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const pop=[];P.forEach((r,p)=>{if(r[7]>=5&&r[0].split(/\s+/).length>=2)pop.push(p)});
let tot=0,okTop=0,dupGana=0,ej=[];const tipos={};
function prueba(tipo,q,p){const r=B.search(I,q,10).personas.map(x=>x.p);const t=(tipos[tipo]=tipos[tipo]||{n:0,top1:0,top5:0,dup_arriba:0});t.n++;
  if(r[0]===p)t.top1++;if(r.slice(0,5).includes(p))t.top5++;
  const g=G.get(sk(P[p][0]))||[];const i=r.indexOf(p);if(r.slice(0,i<0?10:i).some(x=>g.includes(x)&&x!==p)){t.dup_arriba++;if(ej.length<12)ej.push([tipo,q,P[r[0]][0],P[r[0]][7],"principal:",P[p][0],P[p][7]])}}
for(const p of pop){const g=G.get(sk(P[p][0]));if(g&&g.length>1&&g.some(x=>P[x][7]>P[p][7]))continue; // solo el principal de su grupo
  const t=P[p][0].split(/\s+/);prueba("exacto",P[p][0],p);prueba("sin_acentos",strip(P[p][0]).toLowerCase(),p);
  prueba("apellido_nombre",t.slice(1).join(" ")+" "+t[0],p);if(t.length>=3)prueba("sin_materno",t.slice(0,t.length-1).join(" "),p);
  prueba("inicial",t[0][0]+". "+t.slice(1).join(" "),p)}
res.tipos=tipos;res.ejemplos_duplicado_arriba=ej;
for(const q of ["Venegas","Venegas Martínez","Francisco Venegas","Esquivel","Urzúa","Gerardo Esquivel","Villarreal Ríos","Lobato"]){const r=B.search(I,q,3).personas;res["q:"+q]=r.map(x=>P[x.p][0]+" ("+P[x.p][7]+")")}
console.log(JSON.stringify(res,null,1));
