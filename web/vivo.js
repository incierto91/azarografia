// vivo.js: veredicto, seguir, «lo nuevo de lo que sigues», novedades por correo y buzón. Todo plegado y en contexto (fichas y pie).
// Sin dependencias. Datos: datos/veredicto.json y datos/novedades.json (se cargan solo cuando hacen falta).
const VIVO=(()=>{
const R=typeof RAIZ!=="undefined"?RAIZ:"",ge=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F=n=>Number(n).toLocaleString("es-MX");
const api=()=>(window.EXT_API||(typeof D!=="undefined"&&D&&D.meta&&D.meta.api)||"").replace(/\/$/,"");
const SITEKEY=()=>(typeof D!=="undefined"&&D&&D.meta&&D.meta.turnstile)||"1x00000000000000000000AA";
let VER=null,verP=null,NOV=null,novP=null;
function cargarVer(){if(!verP)verP=fetch(R+"datos/veredicto.json").then(r=>r.ok?r.json():null).catch(()=>null).then(j=>VER=j&&j.ok?j:{v:"",lo:[],hi:[],p:{},ok:false});return verP}
function cargarNov(){if(!novP)novP=fetch(R+"datos/novedades.json").then(r=>r.ok?r.json():null).catch(()=>null).then(j=>NOV=j);return novP}
const FR={e:"por encima de lo que se podía anticipar al publicar",i:"dentro de lo que se podía anticipar al publicar",b:"por debajo de lo que se podía anticipar al publicar"};
const aidDe=p=>D.auth[D.P[p][1][0]][0];
// ---------- veredicto ----------
function vTrabajo(i){if(!VER)return null;const c=VER.v[i];if(!c||c===" ")return null;const nd=D.nodes[i],g=D.g;
  const pct=g&&g.l[i]>=0?Math.round(100*g.pct[i]):null,n=g&&g.l[i]>=0?g.n[i]:0,lo=VER.lo[i],hi=VER.hi[i];
  if(c==="s")return {c,txt:"Sin al menos 10 gemelos no hay veredicto para este trabajo. Con menos, sería anécdota."};
  if(c==="p")return {c,txt:"Todavía es pronto para un veredicto: tiene menos de 3 años. Opinar antes sería adivinar."};
  if(c==="n")return {c,txt:"Sin información suficiente: su rango posible de citas es tan amplio que cualquier resultado cabría."};
  const rango="rango del 80 %: "+F(lo)+"–"+F(hi)+" citas",gem=pct!=null?" Supera al "+pct+" % de sus "+F(n)+" gemelos.":"";
  if(c==="b"){const pos=pct>0?"Supera al "+pct+" % de sus "+F(n)+" gemelos y lo han citado "+veces(nd[4])+".":"Lo han citado "+veces(nd[4])+".";
    return {c,txt:pos+" Con todo, quedó "+FR.b+" ("+rango+"). Las citas se mueven con los años."}}
  return {c,txt:"Con "+F(nd[4])+((nd[4])===1?" cita":" citas")+", quedó "+FR[c]+" ("+rango+")."+gem}}
function vPersona(ps,tu){if(!VER)return null;const v=VER.p[aidDe(ps[0])];const T=tu?["Tus","tus","Te"]:["Sus","sus","Le"];
  if(!v)return {c:"p",txt:"Todavía es pronto para un veredicto: hacen falta al menos 3 trabajos con 3 años o más y con gemelos. Con menos, sería anécdota."};
  const base=T[0]+" "+F(v.n3)+" trabajos con 3 años o más suman "+F(v.obs)+((v.obs)===1?" cita":" citas")+"",rango="rango del 80 %: "+F(v.lo)+"–"+F(v.hi),gan=F(v.ganan)+" de "+F(v.n3)+" superan a su gemelo mediano";
  if(v.v==="debajo")return {c:"b",v,pos:(v.ganan>0?gan.charAt(0).toUpperCase()+gan.slice(1)+".":base+"."),txt:(v.ganan>0?gan.charAt(0).toUpperCase()+gan.slice(1)+". ":"")+base+": en conjunto, "+FR.b+" ("+rango+")."};
  const c=v.v==="encima"?"e":"i";return {c,v,txt:base+": "+FR[c]+" ("+rango+"). "+gan.charAt(0).toUpperCase()+gan.slice(1)+"."}}
const FUENTE_V="Intervalo del 80 % del modelo de lo que se ve al publicar, calibrado fuera de muestra. Fuente: OpenAlex.";
// ---------- veredicto a simple vista: insignia en cada resultado y línea grande al inicio de la ficha ----------
// Solo se muestra si la calibración pasó (el rango del 80 % cubre ~80 % fuera de muestra: VER.ok, calculado al armar el sitio).
// «Por debajo» se muestra en tono neutro y solo se comparte si la persona lo decide (ver compartir). Nunca causal.
const ETQ={e:"Más de lo que se veía venir",i:"Lo que se veía venir",b:"Menos de lo que se veía venir",p:"Aún es pronto",n:"Sin información suficiente",s:"Sin veredicto"};
const AYUDA="«Lo que se veía venir» = el intervalo del 80 % que da lo visible al publicar, calibrado fuera de muestra. No es un juicio: es una cuenta.";
function clase(tipo,x){if(!VER||!VER.ok)return null;
  if(tipo==="t"){const c=VER.v[x];return !c||c===" "?"s":c}
  const v=VER.p[aidDe(Array.isArray(x)?x[0]:x)];return !v||!v.v?"p":(v.v==="encima"?"e":v.v==="debajo"?"b":"i")}
function insigniaHTML(tipo,x){const c=clase(tipo,x);return c?'<span class="vbadge vb-'+c+'" title="'+E(AYUDA)+'">'+ETQ[c]+'</span>':""}
function insignias(root){cargarVer().then(()=>{root.querySelectorAll("[data-vt]").forEach(e=>{if(e.dataset.vok)return;e.dataset.vok="1";e.innerHTML=insigniaHTML(e.dataset.vt,e.dataset.vt==="t"?+e.dataset.vx:+e.dataset.vx)})})}
function subtitulo(tipo,x,c){const ps=Array.isArray(x)?x:null;
  if(tipo==="t"){const g=D.g,n=g&&g.l[x]>=0?g.n[x]:0;
    if(c==="s")return "Con menos de 10 gemelos sería anécdota.";if(c==="p")return "Menos de 3 años: opinar sería adivinar.";if(c==="n")return "Su rango posible de citas es tan amplio que cualquier resultado cabría.";
    return "rango del 80\u00a0%: "+F(VER.lo[x])+"–"+F(VER.hi[x])+" citas · "+F(D.nodes[x][4])+((D.nodes[x][4])===1?" cita":" citas")+" hasta hoy"+(n?" · "+F(n)+" gemelos":"")}
  const v=VER.p[aidDe(ps[0])];if(c==="p")return "Hacen falta 3 trabajos con 3 años o más y con gemelos.";
  return F(v.n3)+" trabajos con 3 años o más · "+F(v.obs)+((v.obs)===1?" cita":" citas")+" · rango del 80\u00a0%: "+F(v.lo)+"–"+F(v.hi)+" citas"+(c==="b"&&v.ganan>0?" · "+F(v.ganan)+" de "+F(v.n3)+" superan a su gemelo mediano":"")}
// «A muchos de tus casi gemelos, con lo mismo, les fue muy distinto.» Solo si la dispersión de sus gemelos lo sostiene:
// un trabajo la sostiene si tiene al menos 10 gemelos, su p90 es al menos 3 veces su p10 (p10 mínimo 1) y la diferencia es de 10 citas o más;
// una persona, si al menos la mitad de sus trabajos con gemelos la sostiene. Sin datos, se omite.
function dispersa(i){const g=D.g;return !!(g&&g.l[i]>=0&&g.p90[i]>=3*Math.max(g.p10[i],1)&&g.p90[i]-g.p10[i]>=10)}
function frGemelos(tipo,x){if(tipo==="t")return dispersa(x)?"A muchos de sus casi gemelos, con lo mismo, les fue muy distinto.":"";
  if(typeof PW==="undefined"||!PW)return "";const ws=[...new Set(x.flatMap(p=>PW[p]||[]))].filter(i=>D.g&&D.g.l[i]>=0);if(!ws.length)return "";
  return ws.filter(dispersa).length*2>=ws.length?"A muchos de tus casi gemelos, con lo mismo, les fue muy distinto.":""}
function cabecera(tipo,x){const k=(tipo==="t"?"t":"p")+(Array.isArray(x)?x.join(","):x);
  const pinta=()=>{const c=clase(tipo,x);if(!c)return "";return '<div class="vbig vb-'+c+'" data-vk="'+k+'" title="'+E(AYUDA)+'"><div class="vb1">'+ETQ[c]+'</div><div class="vb2">'+E(subtitulo(tipo,x,c))+'</div>'+(frGemelos(tipo,x)?'<div class="vb2 vbg">'+E(frGemelos(tipo,x))+'</div>':'')+(c==="p"||c==="s"||c==="n"?'':'<div class="vb3">'+(tipo==="t"?'':'Solo trabajos del mapa · ')+'Intervalo del 80\u00a0% calibrado fuera de muestra · Fuente: OpenAlex · <a href="'+R+'metodos/#veredicto">Cómo se calcula</a></div>')+'</div>'};
  if(VER)return pinta();
  cargarVer().then(()=>{document.querySelectorAll('[data-vk="'+k+'"]').forEach(e=>{e.outerHTML=pinta()})});
  return '<div class="vbig vbig-pend" data-vk="'+k+'"><div class="vb1">Veredicto…</div></div>'}
// ---------- seguir (localStorage, sin cuenta) ----------
const LS="azr_sigue";
function sig(){try{return JSON.parse(localStorage.getItem(LS))||{p:[],t:[],visto:null}}catch(e){return {p:[],t:[],visto:null}}}
function guardar(s){try{localStorage.setItem(LS,JSON.stringify(s))}catch(e){}barra()}
function sigo(tipo,k){return sig()[tipo].includes(k)}
function alternar(tipo,k){const s=sig();const a=s[tipo];const j=a.indexOf(k);if(j>=0)a.splice(j,1);else{a.push(k);if(!s.visto)s.visto=hace30()}guardar(s);return j<0}
function hace30(){const d=new Date((NOV&&NOV.fecha)||Date.now());d.setDate(d.getDate()-30);return d.toISOString().slice(0,10)}
// ---------- HTML plegado en las fichas 3D y en el perfil ----------
function fichaHTML(tipo,x){cargarVer();const key=tipo==="t"?"t"+x:"p"+x.join(",");
  return '<details class="vv" data-k="'+key+'"><summary>Veredicto · seguir</summary><div class="vvb">'+cuerpo(tipo,x)+'</div></details>'}
function cuerpo(tipo,x){if(!VER)return '<p class="vvs">Cargando…</p>';
  if(tipo==="t"){const i=x,v=vTrabajo(i),t=D.ct?D.ct[i]:null,tn=t!=null&&D.clT?D.clT[0][t]:"";
    return (v?'<p class="vvt vv'+v.c+'">'+E(v.txt)+'</p><p class="vvs">'+FUENTE_V+' <a href="'+R+'metodos/#veredicto">Cómo se calcula</a></p>':'')+
      (tn?'<p class="vva"><button class="vvbtn" data-sig="t" data-x="'+t+'">'+(sigo("t",t)?"✓ Sigues":"Seguir")+' el tema «'+E(tn)+'»</button></p>':'')}
  const ps=x,aid=aidDe(ps[0]),v=vPersona(ps,true);
  return (v?'<p class="vvt vv'+v.c+'">'+E(v.txt)+'</p><p class="vvs">'+FUENTE_V+' <a href="'+R+'metodos/#veredicto">Cómo se calcula</a></p>':'')+
    '<p class="vva"><button class="vvbtn" data-sig="p" data-x="'+aid+'">'+(sigo("p",aid)?"✓ Sigues":"Seguir")+'</button>'+
    '<button class="vvbtn" data-avisos="'+aid+'">Avisos de mis citas</button></p>'}
function ganchos(el){const d=el.querySelector("details.vv");if(!d)return;
  const pintar=()=>{const k=d.dataset.k,b=d.querySelector(".vvb");b.innerHTML=k[0]==="t"?cuerpo("t",+k.slice(1)):cuerpo("p",k.slice(1).split(",").map(Number));enlazar(b)};
  if(!VER)cargarVer().then(pintar);else enlazar(d)}
function enlazar(b){b.querySelectorAll("[data-sig]").forEach(x=>x.onclick=()=>{const t=x.dataset.sig,k=t==="t"?+x.dataset.x:x.dataset.x;const on=alternar(t,k);x.textContent=(on?"✓ Sigues":"Seguir")+(t==="t"?x.textContent.replace(/^(✓ Sigues|Seguir)/,""):"")});
  b.querySelectorAll("[data-share-k]").forEach(x=>x.onclick=()=>{const k=x.dataset.shareK;compartir(k[0],k[0]==="t"?+k.slice(2):k.slice(2).split(",").map(Number))});
  b.querySelectorAll("[data-avisos]").forEach(x=>x.onclick=()=>abrir("novedades",{citas:true}))}
// ---------- un solo «Compartir» (perfil y trabajo): tarjeta 1200×630 con la ego-red 3D, texto para X ≤ 280, imagen y ficha PDF ----------
// Tacto: si el veredicto es «por debajo», la tarjeta y el texto usan el dato positivo más fuerte, salvo que la persona elija incluirlo.
const CIERRE_X="Lo visible al publicar atina a un tercio de las citas. El resto llega sin avisar";
const xLargo=t=>t.replace(/https?:\/\/\S+/g,"x".repeat(23)).length;   // X cuenta cada enlace como 23 caracteres
const conRef=u=>u+(u.includes("?")?"&":"?")+"ref=x";
const veces=n=>n===1?"1 vez":F(n)+" veces";
const urlT=i=>(typeof siteURL==="function"?siteURL():location.origin+"/")+"t/"+D.nodes[i][9]+"/";
function posT(i){const nd=D.nodes[i],g=D.g,pct=g&&g.l[i]>=0?Math.round(100*g.pct[i]):0,n=g&&g.l[i]>=0?g.n[i]:0;
  return pct>0?"Supera al "+pct+"\u00a0% de sus "+F(n)+" gemelos y lo han citado "+veces(nd[4])+".":"Lo han citado "+veces(nd[4])+"."}
function datoTarjeta(tipo,x,inc){
  if(tipo==="t"){const v=vTrabajo(x),nd=D.nodes[x];
    if(!v||v.c==="s")return "Lo han citado "+veces(nd[4])+".";if(v.c==="p")return "Lo han citado "+veces(nd[4])+". Todavía es pronto para un veredicto.";if(v.c==="n")return "Lo han citado "+veces(nd[4])+". No hay suficiente información para un veredicto.";
    if(v.c==="b"&&!inc)return posT(x);
    return "Con "+F(nd[4])+((nd[4])===1?" cita":" citas")+", quedó "+FR[v.c]+" (rango del 80\u00a0%: "+F(VER.lo[x])+"–"+F(VER.hi[x])+" citas)."}
  const v=vPersona(x,false),hd=typeof hdText==="function"?hdText(x[0],"mi",64):"";
  if(!v||!v.v)return hd||"Todavía es pronto para un veredicto.";
  if(v.c==="b"&&!inc)return hd||v.pos;
  return "Mis citas quedaron "+FR[v.c]+" ("+F(v.v.lo)+"–"+F(v.v.hi)+" citas, intervalo del 80\u00a0%)."}
function textoX(tipo,x,inc){if(Array.isArray(tipo)){inc=x;x=tipo;tipo="p"}
  const u=conRef(tipo==="t"?urlT(x):(typeof profileURL==="function"?profileURL(x[0]):location.href));
  const arma=mx=>{let ver;
    if(tipo==="t"){const v=vTrabajo(x),nd=D.nodes[x];let ti=nd[0];if(ti.length>mx)ti=ti.slice(0,mx-1).replace(/\s+\S*$/,"")+"…";
      ver=(!v||v.c==="s"||v.c==="p"||v.c==="n")?"lo han citado "+veces(nd[4])+"":(v.c==="b"&&!inc?posT(x).replace(/\.$/,"").replace(/^S/,"s").replace(/^L/,"l"):"quedó "+FR[v.c]);
      return "Un trabajo de la economía hecha en México: «"+ti+"», "+ver+". "+CIERRE_X+": "+u}
    const v=vPersona(x,false),hd=typeof hdText==="function"?hdText(x[0],"mi",mx):"";
    ver=(!v||!v.v)?(hd||"Todavía es pronto para un veredicto."):(v.c==="b"&&!inc?(hd||v.pos):"Mis citas quedaron "+FR[v.c]+".");
    return "Me busqué en el mapa de la economía hecha en México. "+ver+" "+CIERRE_X+": "+u};
  let mx=110,t=arma(mx);while(xLargo(t)>280&&mx>30){mx-=10;t=arma(mx)}
  if(xLargo(t)>280)t=CIERRE_X+": "+u;return t}
function boton(tipo,x){if(!VER)cargarVer();return '<button class="big vshare" data-share-k="'+tipo+":"+(Array.isArray(x)?x.join(","):x)+'">Compartir</button>'}
function secundarios(tipo,x){cargarVer();
  if(tipo==="t"){const t=D.ct?D.ct[x]:null,tn=t!=null&&D.clT?D.clT[0][t]:"";return tn?'<button class="vvbtn" data-sig="t" data-x="'+t+'">'+(sigo("t",t)?"✓ Sigues":"Seguir")+' el tema «'+E(tn)+'»</button>':''}
  const aid=aidDe(x[0]);return '<button class="vvbtn" data-sig="p" data-x="'+aid+'">'+(sigo("p",aid)?"✓ Sigues":"Seguir")+'</button><button class="vvbtn" data-avisos="'+aid+'">Avisos de mis citas</button>'}
// ---------- tarjeta: veredicto primero, luego los hallazgos con su n, intervalo, método y fuente ----------
// FLAGS.nuevos queda apagado hasta que el otro equipo termine la calibración de los veredictos nuevos (Mil vidas paralelas, Contra las probabilidades,
// Tu racha, h en otros mundos, Despertar tardío, Tus gemelos con nombre). Cuando D.vn[idAutor] exista y FLAGS.nuevos sea true, aparecen como hallazgos extra.
// Calibración (impacto_aleatorio_hm/informe_10k.md): «Despertar tardío» pasa en crudo; los otros cinco pasan solo recalibrados contra autores comparables reales
// (validación cruzada, 5 pliegues por grupo de coautoría) y lo dicen en su nota. Aprobación para mostrarlos: pendiente (Mauricio). No cambiar cifras aquí.
// Forma esperada de D.vn[idAutor]: {mil_vidas:{t,n},contra_probabilidades:{t,n},racha:{t,n},h_otros_mundos:{t,n},despertar_tardio:{t,n},gemelos_con_nombre:{t,n}}
const FLAGS={nuevos:true};
// Datos: datos/vn/a.json (personas) y datos/vn/o/NN.json (obras), de analisis/veredictos_nuevos.py. Si una persona u obra no tiene datos suficientes, no se muestra nada.
let VN=null,VNp=null;const VO={},VOp={};
const RZ=()=>(typeof RAIZ!=="undefined"?RAIZ:"/");
function cargarVN(){if(VN)return Promise.resolve(VN);if(!VNp)VNp=fetch(RZ()+"datos/vn/a.json").then(r=>r.ok?r.json():null).then(j=>(VN=j)).catch(()=>null);return VNp}
const frag=w=>String(+String(w).slice(1)%64).padStart(2,"0");
function cargarObra(w){const k=frag(w);if(VO[k])return Promise.resolve(VO[k]);if(!VOp[k])VOp[k]=fetch(RZ()+"datos/vn/o/"+k+".json").then(r=>r.ok?r.json():{}).then(j=>(VO[k]=j)).catch(()=>(VO[k]={}));return VOp[k]}
const obraVN=w=>{const x=VO[frag(w)];return x?x[w]:null};
function vnPersona(ps){if(!VN)return null;for(const p of ps)for(const a of D.P[p][1]){const e=VN.a[D.auth[a][0]];if(e)return e}return null}
let WI=null;const wIdx=w=>{if(!WI){WI=new Map();D.nodes.forEach((nd,i)=>WI.set(nd[9],i))}return WI.get(w)};
// v1.4.1: obra más citada del conjunto de 10,000 mundos para cualquier persona (nota 3 sellada, C1); null si no tiene ninguna
function tpDe(ps){if(!VN||!VN.tp)return null;let b=null,bc=-1;for(const p of ps){const n=VN.tp[p];if(n==null)continue;const w="W"+n,i=wIdx(w),c=i!=null?D.nodes[i][4]:-1;if(c>bc){bc=c;b=w}}return b}
function cargarPersona(ps){if(!FLAGS.nuevos)return Promise.resolve(null);return cargarVN().then(()=>{const e=vnPersona(ps),w=(e&&e.top)||tpDe(ps);return w?cargarObra(w).then(()=>e):e})}
const P1=v=>(Math.round(v*1000)/10).toFixed(1)+" %",PC=v=>(v>0&&v<0.005?"menos del 1 %":v<1&&v>0.995?"más del 99 %":Math.round(100*v)+" %"),PCi=v=>(v>0.99||v<0.01?(Math.round(v*1000)/10).toFixed(1):Math.round(100*v))+" %";
const ICf=(a,b)=>"IC95 "+PCi(a)+"–"+PCi(b);
const CALn=k=>{const c=VN.meta.cal[k];return "cobertura "+P1(c.v)+" ["+P1(c.ic[0])+"–"+P1(c.ic[1])+"], meta "+PC(c.meta)+", n = "+F(c.n)};
const FUE=" Fuente: OpenAlex · DOI 10.5281/zenodo.24900946.";
const RECn=k=>"Recalibrado contra autores comparables reales (validación cruzada de 5 pliegues por grupo de coautoría); "+CALn(k)+".";
const RECc=k=>{const c=VN.meta.cal[k];return "Recalibrado vs. autores comparables · "+P1(c.v)+" ["+P1(c.ic[0])+"–"+P1(c.ic[1])+"] · n = "+F(c.n)+" · OpenAlex"};
const Fx=v=>F(Math.round(v));
function gemelosTxt(o){return o.g.map(g=>"«"+(g[0].length>70?g[0].slice(0,69)+"…":g[0])+"» ("+(g[3]?g[3]+", ":"")+g[1]+"; "+F(g[2])+(g[2]===1?" cita)":" citas)")).join(" · ")}
const DIST=su=>" Distinto de «Frente a sus gemelos»: aquí se excluyen los gemelos de "+su+" grupo de coautoría y el rango está recalibrado.";
function nuevosItems(ps,tw0){if(!FLAGS.nuevos||typeof D==="undefined"||!VN)return [];const e=vnPersona(ps)||{};const L=[],M=VN.meta,NA=F(M.autores_elegibles);
  if(e.S){const [o,x,a,b,lo,hi]=e.S;
    L.push({k:"Mil vidas paralelas",t:"Tus "+F(o)+((o)===1?" cita":" citas")+", frente a tus "+F(M.mundos)+" vidas paralelas, quedan más arriba que las del "+PC(x)+" de autores comparables frente a las suyas ("+ICf(a,b)+"). En tus vidas, el 80 % cae entre "+Fx(lo)+" y "+Fx(hi)+" citas.",
      n:"Cada vida da a cada trabajo las citas de un gemelo al azar. n = "+F(e.n)+" trabajos tuyos hasta 2016; "+NA+" autores. "+RECn("mil_vidas")+FUE,ns:RECc("mil_vidas")});
    if(1-x<=0.10)L.push({k:"Contra las probabilidades",t:"Solo el "+PC(1-x)+" de autores comparables queda más arriba en sus vidas paralelas. Estás en el 10 % superior.",
      n:"Posición de tus citas totales en tus vidas paralelas, frente a "+NA+" autores ("+ICf(a,b)+"). "+RECn("contra_autor")+FUE,ns:RECc("contra_autor")})}
  if(e.R){const [o,x,a,b,lo,hi]=e.R;
    L.push({k:"Tu racha",t:"Tu racha más larga: "+F(o)+" trabajos seguidos por encima de la mediana de sus gemelos. Frente a tus vidas paralelas, quedas más arriba que el "+PC(x)+" de autores comparables ("+ICf(a,b)+"). En tus vidas, el 80 % va de "+Fx(lo)+" a "+Fx(hi)+".",
      n:"Orden por fecha; n = "+F(e.n)+" trabajos. "+RECn("racha")+FUE,ns:RECc("racha")})}
  if(e.h){const [o,x,a,b,lo,hi]=e.h;
    L.push({k:"h en otros mundos",t:"Tu h es "+F(o)+". En otros mundos, el 80 % cae entre "+Fx(lo)+" y "+Fx(hi)+". Frente a esos mundos, quedas más arriba que el "+PC(x)+" de autores comparables ("+ICf(a,b)+").",
      n:"Índice h de tus "+F(e.n)+" trabajos hasta 2016 en "+F(M.mundos)+" mundos. "+RECn("h_otros_mundos")+FUE,ns:RECc("h_otros_mundos")})}
  if(e.V5){const [k,N]=e.V5;if(N>=6&&(k-0.5)/N>=0.5){const c=M.cal.despertar_tardio;
    L.push({k:"Despertar tardío",t:"Tu trabajo más citado es el "+F(k)+".º de "+F(N)+" por fecha"+((k-0.5)/N>=0.9?": llegó en el 10 % final de tu carrera.":", en la segunda mitad de tu carrera."),
      n:"Carrera completa en OpenAlex. Referencia: si el orden no importara, cualquier lugar sería igual de probable. Sin recalibrar: cobertura "+P1(c.v)+" ["+P1(c.ic[0])+"–"+P1(c.ic[1])+"], n = "+F(c.n)+" carreras. Descriptivo."+FUE,
      ns:"Sin recalibrar · cobertura "+P1(c.v)+" · n = "+F(c.n)+" carreras · OpenAlex"})}}
  let wt=e.top,o=wt&&obraVN(wt),cp="";
  if(!(o&&o.g&&o.g.length===3)&&M.cal.gemelos_perfil){wt=tpDe(ps);o=wt&&obraVN(wt);const c=M.cal.gemelos_perfil;
    cp=" En perfiles (la obra más citada de cada persona): cobertura "+P1(c.v)+" ["+P1(c.ic[0])+"–"+P1(c.ic[1])+"], n = "+F(c.n)+" personas."}
  if(o&&o.g&&o.g.length===3){const i=wIdx(wt),nd=i!=null?D.nodes[i]:null;const tt=nd?nd[0]:"";
    L.push({k:"Tus gemelos con nombre",t:(tt?"«"+(tt.length>60?tt.slice(0,59)+"…":tt)+"», "+F(o.c)+((o.c)===1?" cita":" citas")+". ":"")+"El 80 % de sus gemelos tiene entre "+Fx(o.b[0])+" y "+Fx(o.b[1])+" citas. Tres de ellos: "+gemelosTxt(o)+"."+(tw0!=null&&i===tw0?DIST("tu"):""),mismo:tw0!=null&&i===tw0,
      n:"Gemelos: misma revista o cuartil, año y tema, sin coautores de tu grupo; n = "+F(o.n)+". Títulos y nombres públicos de OpenAlex. "+RECn("gemelos_con_nombre")+cp+FUE,ns:RECc("gemelos_con_nombre")})}
  return L}
function nuevosObra(i){if(!FLAGS.nuevos)return [];const w=D.nodes[i][9];if(!VN){cargarVN();cargarObra(w);return []}const o=obraVN(w);if(!o){cargarObra(w);return []}const L=[];
  if(1-o.x<=0.10)L.push({k:"Contra las probabilidades",t:(o.pa===0?"Ninguno de sus "+F(o.n)+" gemelos llegó a sus citas.":"Solo el "+PC(o.pa)+" de sus gemelos llegó a sus citas.")+" Frente a obras comparables queda en el 10 % superior ("+ICf(o.ic[0],o.ic[1])+").",
    n:"n = "+F(o.n)+" gemelos; "+F(VN.meta.obras)+" obras. "+RECn("contra_obra")+FUE,ns:RECc("contra_obra")});
  if(o.g&&o.g.length===3)L.push({k:"Sus gemelos con nombre",t:"El 80 % de sus gemelos tiene entre "+Fx(o.b[0])+" y "+Fx(o.b[1])+" citas. Tres de ellos: "+gemelosTxt(o)+"."+DIST("su"),mismo:true,
    n:"Gemelos: misma revista o cuartil, año y tema, sin coautores del grupo; n = "+F(o.n)+". Títulos y nombres públicos de OpenAlex. "+RECn("gemelos_con_nombre")+FUE,ns:RECc("gemelos_con_nombre")});
  return L}
const SANS='system-ui,-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif';
const COLV={e:"#0071e3",i:"#1d1d1f",b:"#6e6e73",p:"#6e6e73",n:"#6e6e73",s:"#6e6e73"};
function itemsTrabajo(i){const nd=D.nodes[i],g=D.g,L=[];
  if(g&&g.l[i]>=0)L.push({k:"Frente a sus gemelos",t:F(nd[4])+((nd[4])===1?" cita":" citas")+"; sus gemelos, "+F(g.p10[i])+"–"+F(g.p90[i])+". Supera al "+Math.round(100*g.pct[i])+"% de ellos.",n:"Rango p10–p90 de n = "+F(g.n[i])+" gemelos (revista o cuartil, año, tema, equipo). OpenAlex."});
  const q=typeof pjInfo==="function"?pjInfo(i):null;if(q)L.push({k:"Percentil justo",t:"Percentil "+Math.round(100*q.p)+" entre los trabajos del mismo subcampo y año en el mundo.",n:"n = "+F(q.n)+" ("+q.sub+", "+q.y+"). OpenAlex."});
  if(D.m&&D.m.early){const e=D.m.early[i],coh=[];for(let k=0;k<D.nodes.length;k++)if(D.nodes[k][1]===nd[1])coh.push(D.m.early[k]);const bajo=coh.filter(v=>v<e).length;
    L.push({k:"Arranque",t:"Citas de sus tres primeros años: "+F(e)+", más que el "+Math.floor(100*bajo/coh.length)+"% de los trabajos mexicanos de "+nd[1]+".",n:"n = "+F(coh.length)+" trabajos del mismo año. OpenAlex."})}
  return L.concat(nuevosObra(i))}
function datosTarjeta(tipo,x,inc){
  const hoy=(D.meta&&D.meta.fecha)||"";
  if(tipo==="t"){const nd=D.nodes[x],v=vTrabajo(x),c=v?v.c:"s",g=D.g;
    return {nombre:nd[0],sub:nd[1]+(nd[2]?" · "+nd[2]:""),c,vsub:VER&&VER.ok?subtitulo("t",x,c):"",items:itemsTrabajo(x),url:urlT(x),hoy,tw:g&&g.l[x]>=0?{lo:g.p10[x],hi:g.p90[x],me:nd[4],md:g.p50[x]}:null,dato:datoTarjeta("t",x,inc)}}
  const v=vPersona(x,false),c=v?v.c:"p",abierto=typeof S!=="undefined"&&S.sel&&S.sel.ps[0]===x[0],M=abierto?S.sel.meta:null,g=D.g;
  const w=M&&M.works?M.works.filter(n=>g.l[n]>=0):[];const t0=w.length?w.reduce((a,b)=>D.nodes[b][4]>D.nodes[a][4]?b:a):-1;
  return {nombre:abierto?M.nameList:D.P[x[0]][0],sub:abierto?M.instName:"",c,vsub:VER&&VER.ok?subtitulo("p",x,c):"",items:abierto?(S.sel.ins||[]):[],url:profileURL(x[0]),hoy,
    tw:t0>=0?{lo:g.p10[t0],hi:g.p90[t0],me:D.nodes[t0][4],md:g.p50[t0]}:null,dato:datoTarjeta("p",x,inc)}}
function ajusta(c,txt,x,y,w,lh,max){const ws=String(txt).split(/\s+/);let l="",n=0;
  for(let k=0;k<ws.length;k++){const t=l?l+" "+ws[k]:ws[k];if(c.measureText(t).width>w&&l){if(n===max-1){let z=l+" "+ws.slice(k).join(" ");while(c.measureText(z+"…").width>w&&z.length>1)z=z.slice(0,-1);c.fillText(z.replace(/\s+$/,"")+"…",x,y+n*lh);return n+1}c.fillText(l,x,y+n*lh);n++;l=ws[k]}else l=t}
  if(l){c.fillText(l,x,y+n*lh);n++}return n}
function tarjetaCanvas(tipo,x,inc,W,H){W=W||1200;H=H||630;const d=datosTarjeta(tipo,x,inc),cv=document.createElement("canvas");cv.width=W;cv.height=H;const c=cv.getContext("2d");
  const M=Math.round(W*0.05),ink="#1d1d1f",mut="#6e6e73",rule="#d2d2d7";c.textBaseline="top";c.textAlign="left";
  c.fillStyle="#fff";c.fillRect(0,0,W,H);
  c.fillStyle=mut;c.font="600 "+Math.round(W*0.0108)+"px "+SANS;c.fillText("AZAROGRAFÍA · ECONOMÍA EN MÉXICO",M,M-8);
  c.fillStyle=ink;c.font="600 "+Math.round(W*0.0275)+"px "+SANS;let y=M+22;y+=ajusta(c,d.nombre,M,y,W-2*M,Math.round(W*0.033),2)*Math.round(W*0.033);
  if(d.sub){c.fillStyle=mut;c.font=Math.round(W*0.0142)+"px "+SANS;ajusta(c,d.sub,M,y+2,W-2*M,22,1);y+=Math.round(W*0.0225)}
  y+=Math.round(W*0.018);
  const privado=d.c==="b"&&!inc;const et=privado?"":ETQ[d.c];
  c.fillStyle=COLV[d.c]||ink;c.font="700 "+Math.round(W*(privado?0.026:0.043))+"px "+SANS;
  if(privado){y+=ajusta(c,d.dato,M,y,W-2*M,Math.round(W*0.034),2)*Math.round(W*0.034)}
  else{c.fillText(et,M,y);y+=Math.round(W*0.05);c.fillStyle=mut;c.font=Math.round(W*0.0142)+"px "+SANS;if(d.vsub)y+=ajusta(c,d.vsub,M,y,W-2*M,22,2)*22}
  // barra de gemelos del trabajo más citado
  if(d.tw&&!privado){const bw=W-2*M,by=y+Math.round(W*0.014),mx=Math.max(Math.log10(1+d.tw.hi),Math.log10(1+d.tw.me))*1.08+0.15,X=v=>M+Math.log10(1+v)/mx*bw;
    c.fillStyle="#e8e8ed";c.fillRect(M,by,bw,8);c.fillStyle="#a8c7ee";c.fillRect(X(d.tw.lo),by,Math.max(3,X(d.tw.hi)-X(d.tw.lo)),8);c.fillStyle="#6e6e73";c.fillRect(X(d.tw.md)-1,by-3,2,14);
    c.fillStyle=COLV.e;c.fillRect(X(d.tw.me)-2,by-6,4,20);y=by+26}
  // hallazgos
  const PRI=["Contra las probabilidades","Mil vidas paralelas","h en otros mundos","Frente a sus gemelos","Tus gemelos con nombre"],rk=it=>{const r=PRI.indexOf(it.k);return r<0?9:r},its=d.items.filter(it=>!it.mismo).map((it,k)=>[it,k]).sort((p,q)=>rk(p[0])-rk(q[0])||p[1]-q[1]).map(p=>p[0]).slice(0,3),top=Math.max(y+Math.round(W*0.01),Math.round(H*0.6)),cw=(W-2*M-2*28)/3;
  if(its.length){c.strokeStyle=rule;c.lineWidth=1;c.beginPath();c.moveTo(M,top-12);c.lineTo(W-M,top-12);c.stroke();
    its.forEach((it,k)=>{const xx=M+k*(cw+28);c.fillStyle=mut;c.font="600 "+Math.round(W*0.0092)+"px "+SANS;c.fillText(it.k.toUpperCase(),xx,top);
      c.fillStyle=ink;c.font=Math.round(W*0.0125)+"px "+SANS;const n=ajusta(c,it.t,xx,top+20,cw,Math.round(W*0.0165),4);
      c.fillStyle=mut;c.font=Math.round(W*0.0083)+"px "+SANS;ajusta(c,it.ns||it.n,xx,top+20+n*Math.round(W*0.0165)+6,cw,Math.round(W*0.0112),3)})}
  // pie
  const q=Math.round(W*0.058);QR.draw(c,d.url,W-M-q,H-M-q+6,q,ink,"#ffffff");
  c.fillStyle=mut;c.font=Math.round(W*0.0083)+"px "+SANS;c.textBaseline="alphabetic";
  c.fillText((privado?"":"Intervalo del 80 % calibrado fuera de muestra · ")+"Fuente: OpenAlex · datos al "+d.hoy,M,H-M+2);c.fillText(d.url.replace(/^https?:\/\//,""),M,H-M-12);
  return cv}
function textoNativo(tipo,x,inc){const d=datosTarjeta(tipo,x,inc);const v=d.c==="b"&&!inc?d.dato:(ETQ[d.c]+(d.vsub?". "+d.vsub:""));return d.nombre+": "+v}
function copiarEnlace(u,msg){return (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>msg&&msg("Enlace copiado"),()=>{prompt("Copia el enlace:",u)})}
function descargar(tipo,x,inc){if(Array.isArray(tipo)){inc=x;x=tipo;tipo="p"}cargarVer().then(()=>{const cv=tarjetaCanvas(tipo,x,!!inc);const a=document.createElement("a");a.download=(tipo==="t"?"trabajo":"tarjeta")+"-azarografia.png";a.href=cv.toDataURL("image/png");a.click()})}
function compartir(tipo,x){if(Array.isArray(tipo)){x=tipo;tipo="p"}
  cargarVer().then(()=>{modal();const d=ge("vvM");
  const c=tipo==="t"?(vTrabajo(x)||{}).c:(vPersona(x,false)||{}).c;
  const pdf=tipo==="p"&&typeof ficha==="function"&&typeof S!=="undefined"&&S.sel&&S.sel.meta&&S.sel.ps[0]===x[0];
  const op=c==="b"?'<label class="vvl"><input type="checkbox" id="vvInc"> Incluir «por debajo de lo que se podía anticipar» (si no, solo el dato positivo)</label>':'';
  d.querySelector(".vvmc").innerHTML='<h3>Tu tarjeta</h3><canvas id="vvC" class="tcv" aria-label="Vista previa de la tarjeta"></canvas>'+op+
   '<p class="vva vvsh"><button class="vvbtn vvpri" id="vvShare">Compartir</button><a class="vvbtn" id="vvPng" download="'+(tipo==="t"?"trabajo":"tarjeta")+'-azarografia.png">Descargar imagen</a><button class="vvbtn" id="vvCopy">Copiar enlace</button><a class="vvbtn" id="vvX" target="_blank" rel="noopener">Componer en X</a>'+(pdf?'<button class="vvbtn" id="vvPdf">Ficha PDF</button>':'')+'</p><p class="vvs" id="vvTx"></p><p class="vvs" id="vvMsg" role="status">Nada se publica sin que tú lo envíes.</p>';
  if(pdf)ge("vvPdf").onclick=()=>{d.close();ficha()};
  let blob=null,cv0=null;
  const dib=()=>{const inc=!!(ge("vvInc")&&ge("vvInc").checked);cv0=tarjetaCanvas(tipo,x,inc);const cv=ge("vvC");cv.width=cv0.width;cv.height=cv0.height;cv.getContext("2d").drawImage(cv0,0,0);
    ge("vvPng").href=cv0.toDataURL("image/png");cv0.toBlob(b=>{blob=b},"image/png");
    const tx=textoX(tipo,x,inc);ge("vvTx").textContent=tx+"  ("+xLargo(tx)+"/280)";ge("vvX").href="https://x.com/intent/post?text="+encodeURIComponent(tx)};
  const msg=t=>{ge("vvMsg").textContent=t};
  const url=tipo==="t"?urlT(x):profileURL(x[0]);
  ge("vvCopy").onclick=()=>copiarEnlace(url,msg);
  ge("vvShare").onclick=async()=>{const inc=!!(ge("vvInc")&&ge("vvInc").checked),title=tipo==="t"?D.nodes[x][0]:D.P[x[0]][0],text=textoNativo(tipo,x,inc);
    try{if(navigator.share){const f=blob?new File([blob],"azarografia.png",{type:"image/png"}):null;
        if(f&&navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title,text,url});else await navigator.share({title,text,url});return}}
    catch(e){if(e&&e.name==="AbortError")return}
    copiarEnlace(url,msg)};
  if(ge("vvInc"))ge("vvInc").onchange=dib;d.showModal();setTimeout(dib,30)})}
// ---------- «Lo nuevo de lo que sigues» (botón discreto en la barra 3D, solo si sigues algo) ----------
function barra(){const s=sig(),n=s.p.length+s.t.length;let b=ge("vvNew");const bar=document.querySelector(".r3bar");
  if(!n){if(b)b.remove();return}if(!bar)return;if(!b){b=document.createElement("button");b.id="vvNew";b.className="dchip";b.onclick=panel;bar.appendChild(b)}
  b.textContent="LO NUEVO";cargarNov().then(()=>{const k=nuevos().length;b.textContent=k?"LO NUEVO · "+k:"LO NUEVO"})}
function nuevos(){if(!NOV||typeof D==="undefined")return [];const s=sig(),d0=new Date(NOV.d0),desde=s.visto||hace30();const dia=k=>{const d=new Date(d0);d.setDate(d.getDate()+k);return d.toISOString().slice(0,10)};
  const A=new Map(D.auth.map((a,k)=>[a[0],k]));const mis=new Map();
  for(const aid of s.p){const ai=A.get(aid);if(ai==null)continue;const p=D.pa[ai];for(const n of (PW[p]||[]))mis.set(n,D.P[p][0])}
  const temas=new Set(s.t),out=[];
  for(const [n,k] of NOV.w){const f=dia(k);if(f<=desde)continue;if(mis.has(n))out.push({f,n:[n],t:"Nuevo trabajo de "+mis.get(n)});else if(temas.has(D.ct[n]))out.push({f,n:[n],t:"Nuevo en «"+D.clT[0][D.ct[n]]+"»"})}
  for(const [k,ns,pz] of NOV.c){const f=dia(k);if(f<=desde)continue;const m=ns.filter(n=>mis.has(n));if(m.length)out.push({f,n:m,t:"Cita nueva a "+mis.get(m[0])+(pz?" desde "+pz:"")})}
  return out.sort((a,b)=>a.f<b.f?1:-1)}
function panel(){modal();const d=ge("vvM"),L=nuevos(),s=sig();
  d.querySelector(".vvmc").innerHTML='<h3>Lo nuevo de lo que sigues</h3><p class="vvs">Desde '+E(s.visto||hace30())+' · '+F(s.p.length)+' perfiles y '+F(s.t.length)+' temas · guardado solo en este navegador. Fechas de publicación en OpenAlex; los meses recientes crecen al indexarse.</p>'+
   (L.length?'<ul class="vvlist">'+L.slice(0,60).map((x,k)=>'<li><button data-k="'+k+'"><b>'+E(x.f)+'</b> '+E(x.t)+': «'+E((D.nodes[x.n[0]][0]||"").slice(0,90))+'»</button></li>').join("")+'</ul>':'<p>Nada nuevo desde tu última visita.</p>')+
   '<p class="vva">'+(L.length?'<button class="vvbtn" id="vvTodo">Ver todo en la red</button>':'')+'<button class="vvbtn" id="vvVisto">Marcar como visto</button><button class="vvbtn" data-avisos="1">Recibirlo por correo</button></p>';
  d.querySelectorAll(".vvlist button").forEach(b=>b.onclick=()=>{d.close();window.R3&&R3.resaltar&&R3.resaltar(L[+b.dataset.k].n,"nuevo")});
  if(ge("vvTodo"))ge("vvTodo").onclick=()=>{d.close();R3.resaltar([...new Set(L.flatMap(x=>x.n))].slice(0,400),"nuevo")};
  ge("vvVisto").onclick=()=>{const t=sig();t.visto=(NOV&&NOV.fecha)||new Date().toISOString().slice(0,10);guardar(t);d.close()};enlazar(d);d.showModal()}
// ---------- modal ligero, novedades por correo y buzón ----------
function modal(){if(ge("vvM"))return;const d=document.createElement("dialog");d.id="vvM";d.className="vvm";d.innerHTML='<button class="vvx" aria-label="Cerrar">×</button><div class="vvmc"></div>';document.body.appendChild(d);
  d.querySelector(".vvx").onclick=()=>d.close();d.addEventListener("click",e=>{if(e.target===d)d.close()})}
let tsP=null;function turnstile(el){if(!tsP)tsP=new Promise(r=>{const s=document.createElement("script");s.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";s.async=true;s.onload=r;s.onerror=r;document.head.appendChild(s)});
  return tsP.then(()=>window.turnstile?window.turnstile.render(el,{sitekey:SITEKEY(),size:"flexible"}):null)}
const PRIV=R+"metodos/#privacidad";
async function abrir(cual,o={}){modal();const d=ge("vvM"),c=d.querySelector(".vvmc"),A=api();let yo={sesion:false};
  if(A&&cual==="novedades"){try{yo=await (await fetch(A+"/yo",{credentials:"include"})).json()}catch(e){}}
  if(cual==="novedades")c.innerHTML='<h3>Novedades</h3><p class="vvs">Breve y poco frecuente.</p><form id="vvF" class="vvf"><input type="email" name="correo" required placeholder="tu@correo.mx" autocomplete="email" aria-label="Correo">'+
    '<label class="vvl"><input type="checkbox" name="novedades" '+(o.citas?'':'checked')+'> Novedades del sitio (máximo una por semana)</label>'+
    '<label class="vvl"><input type="checkbox" name="citas" '+(o.citas?'checked':'')+(yo.sesion?'':' disabled')+'> Avisos mensuales de quién cita mis trabajos'+(yo.sesion?'':' <span class="vvs">(primero reclama tu perfil con ORCID)</span>')+'</label>'+
    '<label class="vvl"><input type="checkbox" name="ok" required> Acepto el <a href="'+PRIV+'" target="_blank">aviso de privacidad</a>. Solo guardamos tu correo y lo que elijas; baja en un clic.</label>'+
    '<div class="vvts"></div><button class="vvbtn vvgo">Suscribirme</button><p class="vvs vvmsg" role="status"></p></form>';
  else c.innerHTML='<h3>Buzón</h3><p class="vvs">Quejas, ideas y errores. Todo se lee.</p><form id="vvF" class="vvf"><select name="tipo" aria-label="Tipo"><option value="idea">Idea de mejora</option><option value="queja">Queja</option><option value="error_datos">Error en datos</option><option value="otro">Otro</option></select>'+
    '<textarea name="texto" maxlength="1000" required rows="5" placeholder="Cuéntanos (hasta 1,000 caracteres)"></textarea><p class="vvs vvcnt">0/1000</p><input type="email" name="correo" placeholder="Correo (opcional, solo para responderte)" autocomplete="email">'+
    '<label class="vvl"><input type="checkbox" name="ok" required> Acepto el <a href="'+PRIV+'" target="_blank">aviso de privacidad</a>.</label><div class="vvts"></div><button class="vvbtn vvgo">Enviar</button>'+
    '<p class="vvs">Para errores en un perfil usa «Reportar un error» en su ficha.</p><p class="vvs vvmsg" role="status"></p></form>';
  const f=ge("vvF"),msg=f.querySelector(".vvmsg");if(f.texto)f.texto.oninput=()=>f.querySelector(".vvcnt").textContent=f.texto.value.length+"/1000";
  if(!A){msg.textContent="Formulario inactivo en esta versión local.";f.querySelector(".vvgo").disabled=true}
  let wid=null;if(A)turnstile(f.querySelector(".vvts")).then(w=>wid=w);
  f.onsubmit=async e=>{e.preventDefault();const tk=window.turnstile&&wid!=null?window.turnstile.getResponse(wid):"";
    const body=cual==="novedades"?{correo:f.correo.value,listas:[f.novedades.checked&&"novedades",f.citas.checked&&"citas"].filter(Boolean),consentimiento:f.ok.checked,turnstile:tk,sigue:[...sig().p,...sig().t.map(t=>"T"+t)]}
      :{tipo:f.tipo.value,texto:f.texto.value,correo:f.correo.value,consentimiento:f.ok.checked,turnstile:tk,pagina:location.pathname+location.hash};
    msg.textContent="Enviando…";try{const r=await fetch(A+(cual==="novedades"?"/suscribir":"/buzon"),{method:"POST",credentials:"include",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const j=await r.json();
      msg.textContent=r.ok?(cual==="novedades"?"Listo. Confirma en el correo que te enviamos; sin confirmar no te escribimos.":"Gracias. Lo leeremos."):(j.error||"No se pudo enviar.");if(r.ok)f.querySelector(".vvgo").disabled=true}catch(err){msg.textContent="No se pudo enviar; intenta más tarde."}};
  if(!d.open)d.showModal()}
function enlacesPie(){document.querySelectorAll('a[href$="#novedades"],a[href$="#buzon"]').forEach(a=>a.onclick=e=>{e.preventDefault();abrir(a.getAttribute("href").endsWith("#buzon")?"buzon":"novedades")});
  if(location.hash==="#novedades"||location.hash==="#buzon")abrir(location.hash.slice(1))}
function iniciar(){enlacesPie();barra();const t=setInterval(()=>{if(document.querySelector(".r3bar")){barra();clearInterval(t)}},800);setTimeout(()=>clearInterval(t),20000)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",iniciar);else iniciar();
return {flags:FLAGS,nuevosItems,cargarPersona,cargarVN,cargarObra,descargar,tarjetaCanvas,cabecera,insignias,fichaHTML,ganchos,boton,secundarios,compartir,enganchar:enlazar,abrir,panel,textoX,vPersona,vTrabajo,cargarVer,sig,alternar,enlacesPie,barra}})();
window.VIVO=VIVO;
// ---------- app instalable (PWA): service worker, enlace discreto «Instalar app» solo si el navegador lo ofrece, atajo Buscar ----------
(function(){
  if("serviceWorker" in navigator&&location.protocol!=="file:")addEventListener("load",()=>navigator.serviceWorker.register("/sw.js?v={{VERSION_SW}}",{scope:"/"}).catch(()=>{}));
  let diferido=null;
  addEventListener("beforeinstallprompt",e=>{e.preventDefault();diferido=e;const pie=document.querySelector(".pieN");if(!pie||document.getElementById("vvInst"))return;
    const a=document.createElement("a");a.id="vvInst";a.href="#instalar";a.textContent="Instalar app";
    a.onclick=ev=>{ev.preventDefault();if(!diferido)return;diferido.prompt();diferido.userChoice.finally(()=>{diferido=null;a.remove()})};
    const ref=pie.querySelector(".pieA");ref?pie.insertBefore(a,ref):pie.appendChild(a)});
  addEventListener("appinstalled",()=>{const a=document.getElementById("vvInst");if(a)a.remove()});
  if(new URLSearchParams(location.search).get("buscar")==="1"){const t=setInterval(()=>{const q=document.getElementById("q");if(q&&q.offsetParent!==null){clearInterval(t);q.focus()}},300);setTimeout(()=>clearInterval(t),15000)}
})();

// ?q=nombre (SearchAction de schema.org): rellena el buscador de la portada y lo dispara
(function(){const q=new URLSearchParams(location.search).get("q");if(!q)return;const t=setInterval(()=>{const i=document.getElementById("q");if(i&&i.offsetParent!==null){clearInterval(t);i.value=q;i.dispatchEvent(new Event("input",{bubbles:true}));i.focus()}},300);setTimeout(()=>clearInterval(t),15000)})();
