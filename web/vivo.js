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
  if(c==="s")return {c,txt:"Sin al menos 10 gemelos no hay veredicto para este trabajo."};
  if(c==="p")return {c,txt:"Todavía es pronto para un veredicto: tiene menos de 3 años o su rango posible es demasiado amplio."};
  const rango="rango del 80 %: "+F(lo)+"–"+F(hi)+" citas",gem=pct!=null?" Supera al "+pct+" % de sus "+F(n)+" gemelos.":"";
  if(c==="b"){const pos=pct>0?"Supera al "+pct+" % de sus "+F(n)+" gemelos y lo han citado "+F(nd[4])+" veces.":"Lo han citado "+F(nd[4])+" veces.";
    return {c,txt:pos+" Con todo, quedó "+FR.b+" ("+rango+"). Las citas siguen moviéndose con los años; el rango se recalcula cada mes."}}
  return {c,txt:"Con "+F(nd[4])+" citas, quedó "+FR[c]+" ("+rango+")."+gem}}
function vPersona(ps,tu){if(!VER)return null;const v=VER.p[aidDe(ps[0])];const T=tu?["Tus","tus","Te"]:["Sus","sus","Le"];
  if(!v)return {c:"p",txt:"Todavía es pronto para un veredicto: hacen falta al menos 3 trabajos con 3 años o más y con gemelos."};
  const base=T[0]+" "+F(v.n3)+" trabajos con 3 años o más suman "+F(v.obs)+" citas",rango="rango del 80 %: "+F(v.lo)+"–"+F(v.hi),gan=F(v.ganan)+" de "+F(v.n3)+" superan a su gemelo mediano";
  if(v.v==="debajo")return {c:"b",v,pos:(v.ganan>0?gan.charAt(0).toUpperCase()+gan.slice(1)+".":base+"."),txt:(v.ganan>0?gan.charAt(0).toUpperCase()+gan.slice(1)+". ":"")+base+": en conjunto, "+FR.b+" ("+rango+")."};
  const c=v.v==="encima"?"e":"i";return {c,v,txt:base+": "+FR[c]+" ("+rango+"). "+gan.charAt(0).toUpperCase()+gan.slice(1)+"."}}
const FUENTE_V="Intervalo del 80 % del modelo de lo que se ve al publicar, calibrado fuera de muestra. Fuente: OpenAlex.";
// ---------- veredicto a simple vista: insignia en cada resultado y línea grande al inicio de la ficha ----------
// Solo se muestra si la calibración pasó (el rango del 80 % cubre ~80 % fuera de muestra: VER.ok, calculado al armar el sitio).
// «Por debajo» se muestra en tono neutro y solo se comparte si la persona lo decide (ver compartir). Nunca «suerte», nunca causal.
const ETQ={e:"Por encima de lo esperado",i:"Dentro de lo esperado",b:"Por debajo de lo esperado",p:"Aún es pronto",s:"Sin veredicto"};
const AYUDA="«Esperado» = lo que se podía anticipar al publicar (intervalo del 80 %, calibrado fuera de muestra).";
function clase(tipo,x){if(!VER||!VER.ok)return null;
  if(tipo==="t"){const c=VER.v[x];return !c||c===" "?"s":c}
  const v=VER.p[aidDe(Array.isArray(x)?x[0]:x)];return !v||!v.v?"p":(v.v==="encima"?"e":v.v==="debajo"?"b":"i")}
function insigniaHTML(tipo,x){const c=clase(tipo,x);return c?'<span class="vbadge vb-'+c+'" title="'+E(AYUDA)+'">'+ETQ[c]+'</span>':""}
function insignias(root){cargarVer().then(()=>{root.querySelectorAll("[data-vt]").forEach(e=>{if(e.dataset.vok)return;e.dataset.vok="1";e.innerHTML=insigniaHTML(e.dataset.vt,e.dataset.vt==="t"?+e.dataset.vx:+e.dataset.vx)})})}
function subtitulo(tipo,x,c){const ps=Array.isArray(x)?x:null;
  if(tipo==="t"){const g=D.g,n=g&&g.l[x]>=0?g.n[x]:0;
    if(c==="s")return "Hacen falta al menos 10 gemelos para dar un veredicto.";if(c==="p")return "Tiene menos de 3 años o su rango posible es demasiado amplio.";
    return "rango del 80\u00a0%: "+F(VER.lo[x])+"–"+F(VER.hi[x])+" citas · "+F(D.nodes[x][4])+" citas hasta hoy"+(n?" · "+F(n)+" gemelos":"")}
  const v=VER.p[aidDe(ps[0])];if(c==="p")return "Hacen falta al menos 3 trabajos con 3 años o más y con gemelos.";
  return F(v.n3)+" trabajos con 3 años o más · "+F(v.obs)+" citas · rango del 80\u00a0%: "+F(v.lo)+"–"+F(v.hi)+" citas"+(c==="b"&&v.ganan>0?" · "+F(v.ganan)+" de "+F(v.n3)+" superan a su gemelo mediano":"")}
function cabecera(tipo,x){const k=(tipo==="t"?"t":"p")+(Array.isArray(x)?x.join(","):x);
  const pinta=()=>{const c=clase(tipo,x);if(!c)return "";return '<div class="vbig vb-'+c+'" data-vk="'+k+'" title="'+E(AYUDA)+'"><div class="vb1">'+ETQ[c]+'</div><div class="vb2">'+E(subtitulo(tipo,x,c))+'</div></div>'};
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
    (v&&v.v?'<button class="vvbtn" data-share="'+ps.join(",")+'">Compartir mi veredicto</button>':'')+
    '<button class="vvbtn" data-avisos="'+aid+'">Avisos de mis citas</button></p>'}
function ganchos(el){const d=el.querySelector("details.vv");if(!d)return;
  const pintar=()=>{const k=d.dataset.k,b=d.querySelector(".vvb");b.innerHTML=k[0]==="t"?cuerpo("t",+k.slice(1)):cuerpo("p",k.slice(1).split(",").map(Number));enlazar(b)};
  if(!VER)cargarVer().then(pintar);else enlazar(d)}
function enlazar(b){b.querySelectorAll("[data-sig]").forEach(x=>x.onclick=()=>{const t=x.dataset.sig,k=t==="t"?+x.dataset.x:x.dataset.x;const on=alternar(t,k);x.textContent=(on?"✓ Sigues":"Seguir")+(t==="t"?x.textContent.replace(/^(✓ Sigues|Seguir)/,""):"")});
  b.querySelectorAll("[data-share]").forEach(x=>x.onclick=()=>compartir(x.dataset.share.split(",").map(Number)));
  b.querySelectorAll("[data-avisos]").forEach(x=>x.onclick=()=>abrir("novedades",{citas:true}))}
// ---------- compartir el veredicto (tarjeta 1200×630 con la ego-red 3D + texto para X ≤ 280) ----------
function textoX(ps,incluir){const v=vPersona(ps,false),u=(typeof profileURL==="function"?profileURL(ps[0]):location.href);
  let ver=v&&v.v?(v.c==="b"&&!incluir?v.pos.replace(/\.$/,"").toLowerCase():"mis citas quedaron "+FR[v.c]):"todavía es pronto para un veredicto";
  let t="Seguí mi rastro en el mapa de la economía hecha en México: "+ver+". El azar pesa más de lo que creemos: "+u;
  if(t.length>280)t="Mi rastro en el mapa de la economía hecha en México: "+ver+". "+u;return t.slice(0,280)}
function compartir(ps){const v=vPersona(ps,false);let m=ge("vvM");modal();const d=ge("vvM");
  const op=v&&v.c==="b"?'<label class="vvl"><input type="checkbox" id="vvInc"> Incluir «por debajo de lo que se podía anticipar» (si no, solo el dato positivo)</label>':'';
  d.querySelector(".vvmc").innerHTML='<h3>Compartir mi veredicto</h3><canvas id="vvC" width="1200" height="630" style="width:100%;border-radius:6px;background:#04050a"></canvas>'+op+
   '<p class="vvs" id="vvTx"></p><p class="vva"><a class="vvbtn" id="vvX" target="_blank" rel="noopener">Publicar en X</a><a class="vvbtn" id="vvPng" download="mi-veredicto-azarografia.png">Descargar imagen</a></p>';
  const dib=()=>{const inc=ge("vvInc")&&ge("vvInc").checked,vv=vPersona(ps,false);let dato=vv?(vv.c==="b"&&!inc?vv.pos:"Mis citas quedaron "+(vv.v?FR[vv.c]:"")+(vv.v?" ("+F(vv.v.lo)+"–"+F(vv.v.hi)+" citas, intervalo del 80 %)":"")):"";
    if(vv&&!vv.v)dato="Todavía es pronto para un veredicto.";
    const c=window.R3&&R3.listo&&R3.tarjeta?R3.tarjeta(1200,630,{dato,fuente:"Veredicto: suma de citas frente a lo que se podía anticipar al publicar (gemelos, intervalo del 80 % calibrado). Fuente: OpenAlex · datos al "+((D.meta&&D.meta.fecha)||"")}):null;
    const cv=ge("vvC"),g=cv.getContext("2d");if(c){g.drawImage(c,0,0);ge("vvPng").href=cv.toDataURL("image/png")}else{g.fillStyle="#04050a";g.fillRect(0,0,1200,630);g.fillStyle="#fff";g.font="40px Georgia";g.fillText(dato.slice(0,60),60,320)}
    const t=textoX(ps,inc);ge("vvTx").textContent=t+"  ("+t.length+"/280)";ge("vvX").href="https://x.com/intent/post?text="+encodeURIComponent(t)};
  if(ge("vvInc"))ge("vvInc").onchange=dib;d.showModal();setTimeout(dib,30)}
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
  if(cual==="novedades")c.innerHTML='<h3>Recibe las novedades de Azarografía</h3><form id="vvF" class="vvf"><input type="email" name="correo" required placeholder="tu@correo.mx" autocomplete="email" aria-label="Correo">'+
    '<label class="vvl"><input type="checkbox" name="novedades" '+(o.citas?'':'checked')+'> Novedades del sitio (breve, como mucho una vez por semana)</label>'+
    '<label class="vvl"><input type="checkbox" name="citas" '+(o.citas?'checked':'')+(yo.sesion?'':' disabled')+'> Avisos mensuales de quién cita mis trabajos'+(yo.sesion?'':' <span class="vvs">(primero reclama tu perfil con ORCID desde tu ficha)</span>')+'</label>'+
    '<label class="vvl"><input type="checkbox" name="ok" required> Acepto el <a href="'+PRIV+'" target="_blank">aviso de privacidad</a> (LFPDPPP). Solo guardamos tu correo y lo que elijas; baja en un clic en cada correo.</label>'+
    '<div class="vvts"></div><button class="vvbtn vvgo">Suscribirme</button><p class="vvs vvmsg" role="status"></p></form>';
  else c.innerHTML='<h3>Buzón: quejas e ideas</h3><form id="vvF" class="vvf"><select name="tipo" aria-label="Tipo"><option value="idea">Idea de mejora</option><option value="queja">Queja</option><option value="error_datos">Error en datos</option><option value="otro">Otro</option></select>'+
    '<textarea name="texto" maxlength="1000" required rows="5" placeholder="Cuéntanos (hasta 1,000 caracteres)"></textarea><p class="vvs vvcnt">0/1000</p><input type="email" name="correo" placeholder="Correo (opcional, solo para responderte)" autocomplete="email">'+
    '<label class="vvl"><input type="checkbox" name="ok" required> Acepto el <a href="'+PRIV+'" target="_blank">aviso de privacidad</a>.</label><div class="vvts"></div><button class="vvbtn vvgo">Enviar</button>'+
    '<p class="vvs">Para errores en un perfil usa «Reportar un error» en la ficha. También puedes abrir un <i>issue</i> público en el repositorio («Código y datos»).</p><p class="vvs vvmsg" role="status"></p></form>';
  const f=ge("vvF"),msg=f.querySelector(".vvmsg");if(f.texto)f.texto.oninput=()=>f.querySelector(".vvcnt").textContent=f.texto.value.length+"/1000";
  if(!A){msg.textContent="Este formulario se activa cuando el sitio esté en línea (versión local sin servidor).";f.querySelector(".vvgo").disabled=true}
  let wid=null;if(A)turnstile(f.querySelector(".vvts")).then(w=>wid=w);
  f.onsubmit=async e=>{e.preventDefault();const tk=window.turnstile&&wid!=null?window.turnstile.getResponse(wid):"";
    const body=cual==="novedades"?{correo:f.correo.value,listas:[f.novedades.checked&&"novedades",f.citas.checked&&"citas"].filter(Boolean),consentimiento:f.ok.checked,turnstile:tk,sigue:[...sig().p,...sig().t.map(t=>"T"+t)]}
      :{tipo:f.tipo.value,texto:f.texto.value,correo:f.correo.value,consentimiento:f.ok.checked,turnstile:tk,pagina:location.pathname+location.hash};
    msg.textContent="Enviando…";try{const r=await fetch(A+(cual==="novedades"?"/suscribir":"/buzon"),{method:"POST",credentials:"include",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const j=await r.json();
      msg.textContent=r.ok?(cual==="novedades"?"Listo: te enviamos un correo para confirmar. Sin confirmar no te escribiremos.":"Gracias: lo leeremos con calma."):(j.error||"No se pudo enviar.");if(r.ok)f.querySelector(".vvgo").disabled=true}catch(err){msg.textContent="No se pudo enviar; intenta más tarde."}};
  if(!d.open)d.showModal()}
function enlacesPie(){document.querySelectorAll('a[href$="#novedades"],a[href$="#buzon"]').forEach(a=>a.onclick=e=>{e.preventDefault();abrir(a.getAttribute("href").endsWith("#buzon")?"buzon":"novedades")});
  if(location.hash==="#novedades"||location.hash==="#buzon")abrir(location.hash.slice(1))}
function iniciar(){enlacesPie();barra();const t=setInterval(()=>{if(document.querySelector(".r3bar")){barra();clearInterval(t)}},800);setTimeout(()=>clearInterval(t),20000)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",iniciar);else iniciar();
return {cabecera,insignias,fichaHTML,ganchos,abrir,panel,textoX,vPersona,vTrabajo,cargarVer,sig,alternar,enlacesPie,barra}})();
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
