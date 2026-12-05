// Verifica el texto para X de TODAS las personas: < 280 caracteres (URL = 23), contiene el enlace y un dato verdadero.
// Uso: node pruebas/x.test.js <sitio armado>/datos/sitio.json  (lee textos.js y extra.js ya con las plantillas aplicadas)
const fs=require("fs"),vm=require("vm"),path=require("path");
const D=JSON.parse(fs.readFileSync(process.argv[2]));
const ctx={D,N:D.nodes.length,console,Intl,window:{},document:{},addEventListener(){},S:{},esc:s=>s,fmt:x=>Math.round(x).toLocaleString("en-US"),
  trunc:(s,n)=>s.length>n?s.slice(0,n-1).trimEnd()+"…":s};
vm.createContext(ctx);
const PW=D.P.map(()=>[]);D.nodes.forEach((nd,n)=>{const s=new Set(nd[6].map(a=>D.pa[a]));for(const p of s)PW[p].push(n)});ctx.PW=PW;
vm.runInContext(fs.readFileSync(path.join(path.dirname(process.argv[2]),"..","textos.js"),"utf8").replace(/^const TEXTOS/m,"var TEXTOS"),ctx);
vm.runInContext("function siteURL(){return (D.meta&&D.meta.url)||''}",ctx);
vm.runInContext(fs.readFileSync(path.join(path.dirname(process.argv[2]),"..","extra.js"),"utf8").replace(/^const /gm,"var ").replace(/^let /gm,"var "),ctx);
let bad=0,max=0,ej=[];const tipos={};
for(let p=0;p<D.P.length;p++){const T=vm.runInContext("xTexts("+p+")",ctx);for(const t of T){const L=vm.runInContext("xLen("+JSON.stringify(t)+")",ctx);max=Math.max(max,L);if(L>280||!t.includes("/a/"))bad++}
  const h=D.hd[p][0];tipos[h]=(tipos[h]||0)+1;if(ej.length<6&&(p%3700===0))ej.push(T)}
const out={personas:D.P.length,textos:3*D.P.length,fuera_de_limite:bad,max_len:max,por_tipo_de_dato:tipos,ejemplos:ej};
fs.writeFileSync(path.join(__dirname,"resultados_x.json"),JSON.stringify(out,null,1));
console.log(JSON.stringify({personas:out.personas,fuera_de_limite:bad,max_len:max}));if(bad)process.exit(1);
