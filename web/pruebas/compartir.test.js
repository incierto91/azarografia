// Verifica el texto del botón único «Compartir» (VIVO.textoX) para TODAS las personas y TODOS los trabajos, con y sin «por debajo»:
// ≤ 280 caracteres (URL = 23), lleva el enlace con ?ref=x, cierra con la frase no causal y nunca dice «por debajo» si la persona no lo eligió.
// Uso: node pruebas/compartir.test.js <sitio armado>/datos/sitio.json
const fs=require("fs"),vm=require("vm"),path=require("path");
const dir=path.join(path.dirname(process.argv[2]),"..");const D=JSON.parse(fs.readFileSync(process.argv[2]));
const VER=JSON.parse(fs.readFileSync(path.join(dir,"datos","veredicto.json")));
const nada={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,addEventListener(){},createElement:()=>({})};
const ctx={D,N:D.nodes.length,console,Intl,window:{},document:nada,location:{href:"",origin:"",search:""},URLSearchParams,URL,navigator:{},addEventListener(){},setTimeout,setInterval:()=>0,clearInterval(){},S:{},esc:s=>s,
  fmt:x=>Math.round(x).toLocaleString("en-US"),trunc:(s,n)=>s.length>n?s.slice(0,n-1).trimEnd()+"…":s,localStorage:{getItem:()=>null,setItem(){}},
  fetch:async u=>({ok:/veredicto/.test(u),json:async()=>VER})};
vm.createContext(ctx);
const PW=D.P.map(()=>[]);D.nodes.forEach((nd,n)=>{const s=new Set(nd[6].map(a=>D.pa[a]));for(const p of s)PW[p].push(n)});ctx.PW=PW;
vm.runInContext(fs.readFileSync(path.join(dir,"textos.js"),"utf8").replace(/^const TEXTOS/m,"var TEXTOS"),ctx);
vm.runInContext("function siteURL(){return (D.meta&&D.meta.url)||''}",ctx);
vm.runInContext(fs.readFileSync(path.join(dir,"extra.js"),"utf8").replace(/^const /gm,"var ").replace(/^let /gm,"var "),ctx);
vm.runInContext(fs.readFileSync(path.join(dir,"vivo.js"),"utf8").replace(/^const VIVO/m,"var VIVO"),ctx);
(async()=>{await vm.runInContext("VIVO.cargarVer()",ctx);
  const CIERRE="Lo visible al publicar atina a un tercio de las citas. El resto llega sin avisar";let bad=0,max=0,n=0,ej=[],tacto=0;
  const mira=(t,debajo,inc,url)=>{n++;const L=vm.runInContext("xLen("+JSON.stringify(t)+")",ctx);max=Math.max(max,L);
    if(L>280||!t.includes(url)||!t.includes("?ref=x")||!t.includes(CIERRE)||/azar pesa|suerte|merece/i.test(t))bad++;if(debajo&&!inc&&/por debajo/.test(t))tacto++};
  for(let p=0;p<D.P.length;p++){const c=vm.runInContext("(VIVO.vPersona(["+p+"],false)||{}).c",ctx);for(const inc of c==="b"?[false,true]:[false]){const t=vm.runInContext("VIVO.textoX('p',["+p+"],"+inc+")",ctx);mira(t,c==="b",inc,"/a/");if(ej.length<4&&p%5000===0)ej.push(t)}}
  for(let i=0;i<D.nodes.length;i++){const c=vm.runInContext("(VIVO.vTrabajo("+i+")||{}).c",ctx);for(const inc of c==="b"?[false,true]:[false]){const t=vm.runInContext("VIVO.textoX('t',"+i+","+inc+")",ctx);mira(t,c==="b",inc,"/t/W");if(ej.length<8&&i%6000===0)ej.push(t)}}
  const out={textos:n,fuera_de_regla:bad,por_debajo_sin_elegir:tacto,max_len:max,ejemplos:ej};
  fs.writeFileSync(path.join(__dirname,"resultados_compartir.json"),JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));if(bad||tacto)process.exit(1)})();
