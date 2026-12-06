// Funciones del perfil: dato positivo (D.hd), percentil justo (D.pj), reportes, quién me cita, ficha imprimible y X.
const PV=n=>D.pj?D.pj[n]:D.nodes[n][7];
function pjInfo(n){if(!D.pj||D.pj[n]<0)return null;const g=D.pjG[D.pjg[n]];return {p:D.pj[n],sub:g[0],y:g[1],tipo:g[2],n:g[3],campo:g[4]===1}}
function pjText(n){const q=pjInfo(n);if(!q)return "Sin percentil justo (grupo mundial sin datos suficientes).";
  return "Percentil justo: "+Math.round(100*q.p)+" (frente a "+fmt(q.n)+" "+q.tipo+" de "+q.sub+" publicados en "+q.y+" en el mundo)"+(q.campo?". Subimos al campo completo porque en el subcampo ese año hay menos de 500 trabajos de este tipo":"")+"."}
function personWorks(p){return PW[p]}
const SUBC=new Proxy({},{get:(t,k)=>(((D.meta||{}).campo||{}).subcampos_cortos||{})[k]});
// forma: "tu" (perfil), "su" (tarjeta/OG), "mi" (texto para X)
function hdText(p,forma,maxT){const h=D.hd?D.hd[p]:null;if(!h)return "";maxT=maxT||90;const tot=PW[p].reduce((s,n)=>s+D.nodes[n][4],0);
  const F={tu:["Tus trabajos suman","Tu artículo","Tu trabajo te conecta con"],su:["Sus trabajos suman","",""],mi:["Mis trabajos suman","Mi artículo","Mi trabajo me conecta con"]}[forma];
  if(h[0]===1){const g=D.pjG[D.pjg[h[1]]];const sub=forma==="mi"?(SUBC[g[0]]||g[0]):g[0];
    if(maxT<=0)return (forma==="mi"?"Uno de mis artículos":forma==="tu"?"Uno de tus artículos":"Uno de sus artículos")+" está entre el "+h[2]+"% de trabajos más citados del mundo en "+sub+", "+g[1]+".";
    return (F[1]?F[1]+" ":"")+"«"+trunc(D.nodes[h[1]][0],maxT)+"» está entre el "+h[2]+"% de trabajos más citados del mundo en "+sub+", "+g[1]+"."}
  if(h[0]===2)return F[0]+" "+fmt(tot)+" citas: más que el "+h[1]+"% de las personas con obra de {{CAMPO_CORTO}} en este mapa.";
  if(h[0]===3)return (forma==="su"?h[1]+" coautores en la red de {{RED}}.":F[2]+" "+h[1]+" coautores en la red de {{RED}}.");
  if(forma==="mi")return "Tengo "+h[1]+(h[1]===1?" trabajo":" trabajos")+" de {{CAMPO_CORTO}} desde "+h[2]+" en esta red.";
  return (forma==="tu"?"Llevas ":"")+h[1]+(h[1]===1?" trabajo":" trabajos")+" de {{CAMPO_CORTO}} desde "+h[2]+", parte de la red de {{RED}}."}
function hdMeta(p){const h=D.hd[p];if(h[0]===1){const g=D.pjG[D.pjg[h[1]]];return "Percentil justo: comparado con "+fmt(g[3])+" "+g[2]+" de "+g[0]+" publicados en "+g[1]+" en todo OpenAlex"+(g[4]===1?" (nivel de campo: el subcampo tenía menos de 500)":"")+"; el límite inferior del intervalo de 95% supera el umbral. Citas a la fecha de corte."}
  if(h[0]===2)return "Comparación con las "+fmt(D.P.length)+" personas del mapa; citas de OpenAlex.";
  if(h[0]===3)return "Coautorías dentro de los "+fmt(N)+" trabajos del mapa.";return "Trabajos con afiliación {{PAIS_ADJ_F}} en OpenAlex."}
// ---------- X ----------
function primaryId(p){return D.auth[D.P[p][1][0]][0]}
function profileURL(p){return siteURL()+"a/"+primaryId(p)+"/"}
// X cuenta cualquier URL como 23 caracteres
function xLen(t){return t.replace(/https?:\/\/\S+/g,"x".repeat(23)).length}
function xTexts(p){const u=profileURL(p),out=[];
  for(const v of TEXTOS.x){let mx=110,t;do{t=v.replace("{dato}",hdText(p,"mi",mx)).replace("{url}",u);mx-=10}while(xLen(t)>280&&mx>=30);
    if(xLen(t)>280)t=v.replace("{dato}",hdText(p,"mi",0)).replace("{url}",u);out.push(t)}return out}
function xIntent(t){return "https://x.com/intent/post?text="+encodeURIComponent(t)}
// ---------- Reportar ----------
const REP={falta_articulo:["Falta un artículo","Indica el DOI, el enlace o el título del trabajo que falta."],articulo_ajeno:["Este artículo no es mío","Lo quitaremos de este perfil en la próxima actualización si se confirma."],
  perfil_duplicado:["Perfil duplicado","Pega el ID de OpenAlex (A…) o el enlace del otro perfil que también es tuyo."],institucion_incorrecta:["Institución incorrecta","Indica la institución correcta (nombre o ID de OpenAlex/ROR)."]};
function repGuide(tipo,ps){const a=primaryId(ps[0]),o=personOrcid(ps);const oa='<a href="https://openalex.org/authors/'+a+'" target="_blank" rel="noopener">tu perfil en OpenAlex</a>';
  const fix='<a href="https://help.openalex.org/access/fixing-errors/authors/" target="_blank" rel="noopener">guía oficial para corregir perfiles</a>';
  const orc=o?'<a href="https://orcid.org/'+o+'" target="_blank" rel="noopener">tu registro ORCID</a>':'<a href="https://orcid.org/signin" target="_blank" rel="noopener">ORCID</a>';
  const G={falta_articulo:"Para que no vuelva a faltar: reclama "+oa+" (botón «Claim»; con tu ORCID se aprueba al instante) y agrega el trabajo por DOI o título; también agrégalo a "+orc+". Si el trabajo no existe en OpenAlex, repórtalo en su <a href='https://help.openalex.org/how-to/fixing-errors/' target='_blank' rel='noopener'>página de errores</a>. Más detalles en la "+fix+".",
    articulo_ajeno:"Para corregirlo de raíz: reclama "+oa+" y quita el trabajo (o la variante de nombre que no es tuya). Revisa también "+orc+". Detalles en la "+fix+".",
    perfil_duplicado:"Para corregirlo de raíz: reclama "+oa+" y fusiona ahí los perfiles duplicados; vincular tu ORCID ayuda a que no se vuelva a dividir. Detalles en la "+fix+".",
    institucion_incorrecta:"Las instituciones en OpenAlex salen de las afiliaciones de cada trabajo: corrige los trabajos de "+oa+"; si el error es del registro de la institución, se corrige en <a href='https://ror.org/' target='_blank' rel='noopener'>ROR</a>. Ver la <a href='https://help.openalex.org/how-to/fixing-errors/' target='_blank' rel='noopener'>guía de OpenAlex</a>. Mantén tu afiliación al día en "+orc+"."};
  return G[tipo]}
function openReport(ps,work){const M=$("repM");M.hidden=false;const API=apiBase();
  const opts=Object.entries(REP).map(([k,v])=>'<label class="ro"><input type="radio" name="rt" value="'+k+'"'+((work!=null?k==="articulo_ajeno":k==="falta_articulo")?" checked":"")+"> "+v[0]+"</label>").join("");
  $("repB").innerHTML='<h3>Reportar un error</h3><p class="small">Perfil: <b>'+esc(D.P[ps[0]][0])+"</b>"+(work!=null?"<br>Trabajo: «"+esc(trunc(D.nodes[work][0],110))+"»":"")+'</p><div class="ros">'+opts+'</div><p class="small" id="repHint"></p>'+
   '<label class="lb" for="repRef">Referencia (DOI, enlace o ID)</label><input id="repRef" type="text" maxlength="300"><label class="lb" for="repDet">Detalle (opcional)</label><textarea id="repDet" maxlength="1000" rows="3"></textarea>'+
   '<p class="mth">No escribas datos personales (correo, teléfono). El reporte es anónimo y solo sirve para corregir este sitio.</p>'+
   '<div class="row"><button class="big" id="repGo">'+(API?"Enviar reporte":"Ver cómo corregirlo")+'</button><button class="lnk" id="repX">Cancelar</button></div><div id="repOut" role="status"></div>';
  const tipo=()=>document.querySelector("input[name=rt]:checked").value;const hint=()=>{$("repHint").textContent=REP[tipo()][1]};hint();
  document.querySelectorAll("input[name=rt]").forEach(r=>r.onchange=hint);$("repX").onclick=()=>{M.hidden=true};
  $("repGo").onclick=async()=>{const t=tipo();let msg="";
    if(API){const ids=[...new Set(ps.flatMap(p=>D.P[p][1].map(a=>D.auth[a][0])))];
      try{const r=await fetch(API+"/reporte",{method:"POST",credentials:"include",headers:{"content-type":"application/json"},body:JSON.stringify({tipo:t,autores:ids,work:work!=null?D.nodes[work][9]:null,referencia:$("repRef").value,detalle:$("repDet").value})});
        const j=await r.json();msg=r.ok?"<p><b>Gracias, recibimos tu reporte"+(j.id?" (n.º "+j.id+")":"")+".</b> Lo revisamos y, si se confirma, la corrección aparece en la siguiente actualización mensual.</p>":"<p>No se pudo enviar: "+esc(j.error||"error")+".</p>"}catch(e){msg="<p>No se pudo enviar el reporte en este momento.</p>"}}
    else msg="<p>El envío de reportes aún no está activo en este sitio.</p>";
    $("repOut").innerHTML=msg+'<p class="guide"><b>Corrígelo de raíz.</b> '+repGuide(t,ps)+"</p>"}}
// ---------- Otras obras suyas en OpenAlex (fuera del mapa; no entran en ninguna cifra) ----------
const CAMPOS_ES={"Agricultural and Biological Sciences":"Ciencias Agrícolas y Biológicas","Arts and Humanities":"Artes y Humanidades","Biochemistry, Genetics and Molecular Biology":"Bioquímica, Genética y Biología Molecular","Business, Management and Accounting":"Negocios, Administración y Contabilidad","Chemical Engineering":"Ingeniería Química","Chemistry":"Química","Computer Science":"Computación","Decision Sciences":"Ciencias de la Decisión","Dentistry":"Odontología","Earth and Planetary Sciences":"Ciencias de la Tierra y Planetarias","Economics, Econometrics and Finance":"Economía","Energy":"Energía","Engineering":"Ingeniería","Environmental Science":"Ciencias Ambientales","Health Professions":"Profesiones de la Salud","Immunology and Microbiology":"Inmunología y Microbiología","Materials Science":"Ciencia de Materiales","Mathematics":"Matemáticas","Medicine":"Medicina","Neuroscience":"Neurociencia","Nursing":"Enfermería","Pharmacology, Toxicology and Pharmaceutics":"Farmacología y Toxicología","Physics and Astronomy":"Física y Astronomía","Psychology":"Psicología","Social Sciences":"Ciencias Sociales","Veterinary":"Veterinaria"};
const TIPOS_ES={dataset:"conjunto de datos",other:"otro",editorial:"editorial",letter:"carta",erratum:"fe de erratas",grant:"beca",supplementary:"material suplementario",peer_review:"revisión por pares",standard:"norma",libguides:"guía",paratext:"paratexto","sin tipo":"sin tipo"};
let OTRAS_M=null,OTRAS_C={};
async function otrasChunk(a){const n=+a.slice(1)%256,k=String(n).padStart(3,"0");
  if(!OTRAS_M)OTRAS_M=fetch("datos/otras/meta.json").then(r=>r.ok?r.json():null).catch(()=>null);const M=await OTRAS_M;if(!M)return null;
  if(!OTRAS_C[k])OTRAS_C[k]=fetch("datos/otras/"+k+".json").then(r=>r.ok?r.json():null).catch(()=>null);const C=await OTRAS_C[k];return C?{p:C.p,meta:M}:null}
function otraRazon(r){const out=[];for(const x of (r||"").split("|").filter(Boolean)){
  if(x[0]==="t")out.push("es de tipo «"+(TIPOS_ES[x.slice(2)]||x.slice(2))+"»");
  else if(x[0]==="f")out.push("OpenAlex la pone en «"+(CAMPOS_ES[x.slice(2)]||x.slice(2))+"», no en Economía");
  else if(x==="m")out.push("esa versión no trae afiliación en México")}
  return out.length?"Fuera del mapa: "+out.join("; ")+".":"Fuera del mapa."}
function otraFila(o){const url=o[4]?"https://doi.org/"+o[4]:"https://openalex.org/"+o[6];
  return '<div class="twin otra"><div class="t"><a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(trunc(o[0]||"(sin título)",160))+'</a> <span class="small">('+(o[1]||"s. f.")+(o[2]?" · "+esc(trunc(o[2],60)):"")+')</span></div><div class="s">'+fmt(o[3])+(o[3]===1?" cita":" citas")+'. <span class="mth">'+esc(otraRazon(o[5]))+'</span></div></div>'}
async function otrasInit(ps){const box=$("otras");if(!box)return;const a=D.auth[D.P[ps[0]][1][0]][0],tot=$("otrasTot");
  const ids=[...new Set(ps.flatMap(p=>D.P[p][1].map(i=>D.auth[i][0])))];
  const lnk='<a href="https://openalex.org/authors/'+esc(a)+'" target="_blank" rel="noopener">Ver el perfil completo en OpenAlex</a>';
  const C=await otrasChunk(a);const r=C&&C.p[a];const nMapa=S.sel&&S.sel.works?S.sel.works.size||S.sel.works.length:0;
  if(!r){box.innerHTML='<h3>Otras obras tuyas en OpenAlex · no entran en las cifras</h3><p class="small">Todavía no revisamos qué más tiene OpenAlex a tu nombre. Lo de arriba cuenta solo los trabajos del mapa. '+lnk+'.</p>';return}
  if(tot)tot.innerHTML='Las cifras y el veredicto cuentan solo los trabajos del mapa'+(r.n?': <b>'+fmt(nMapa)+'</b> en el mapa y <a href="#" data-sc="otras"><b>'+fmt(r.n)+'</b> más</a> en OpenAlex ('+fmt(nMapa+r.n)+' obras en total).':'. OpenAlex no tiene otras obras a tu nombre.');
  const ln=tot&&tot.querySelector("[data-sc]");if(ln)ln.onclick=e=>{e.preventDefault();box.scrollIntoView({behavior:"smooth",block:"start"})};
  if(!r.n){box.innerHTML="";return}
  const L=r.o||[],V=L.slice(0,25),R=L.slice(25);
  box.innerHTML='<h3>Otras obras tuyas en OpenAlex · no entran en las cifras</h3>'+
   '<p class="small">OpenAlex te las atribuye, pero el mapa solo recoge trabajos que clasifica en Economía y con afiliación en México; una etiqueta de campo no cambia lo que escribiste. '+fmt(r.n)+(r.n===1?' obra':' obras')+' · '+fmt(r.c)+' citas, sin contar en tus cifras, tu veredicto ni la tesis. OpenAlex a veces mezcla homónimos; omitimos paratextos y trabajos retractados. '+lnk+'.</p>'+
   V.map(otraFila).join("")+(R.length?'<details><summary>Ver las otras '+fmt(R.length)+'</summary>'+R.map(otraFila).join("")+'</details>':'')+
   (r.n>L.length?'<p class="small">Se muestran las '+fmt(L.length)+' más citadas de '+fmt(r.n)+'. '+lnk+'.</p>':'')}
// ---------- Quién me cita ----------
let CITAN=null,CITAN_P=null;
async function loadCitan(){if(CITAN)return CITAN;if(!CITAN_P)CITAN_P=fetch("datos/citan.json").then(r=>r.ok?r.json():null).catch(()=>null);CITAN=await CITAN_P;return CITAN}
async function citanInit(ps){const box=$("citan");if(!box)return;const C=await loadCitan();if(!C){box.innerHTML="";return}
  const view=box.dataset.v||"sin";const sin=view==="sin";const agg={n:0,auto:0,cobert:0,tot:0,I:{},C:{},T:{},nI:{},Ia:{},Ca:{},Ta:{}};let any=false;
  for(const p of ps){const r=C.p[p];if(!r)continue;any=true;agg.n+=r.n;agg.auto+=r.a;agg.tot+=r.t;agg.np=Math.max(agg.np||0,sin?r.nps:r.np);agg.ni=Math.max(agg.ni||0,sin?r.nis:r.ni);
    for(const [k,v,va] of r.i){agg.I[k]=(agg.I[k]||0)+v;agg.Ia[k]=(agg.Ia[k]||0)+va}for(const [k,v,va] of r.c){agg.C[k]=(agg.C[k]||0)+v;agg.Ca[k]=(agg.Ca[k]||0)+va}for(const [k,v,va] of r.s){agg.T[k]=(agg.T[k]||0)+v;agg.Ta[k]=(agg.Ta[k]||0)+va}}
  if(!any){box.innerHTML="";return}
  const pick=(A,Aa)=>Object.keys(A).map(k=>[k,sin?A[k]-(Aa[k]||0):A[k]]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  const I=pick(agg.I,agg.Ia),Cc=pick(agg.C,agg.Ca),T=pick(agg.T,agg.Ta);const nn=sin?agg.n-agg.auto:agg.n;
  const DN=(()=>{try{return new Intl.DisplayNames(["es"],{type:"region"})}catch(e){return null}})();const pais=x=>{try{return DN?DN.of(x):x}catch(e){return x}};
  const bars=(L,names,k)=>{const mx=L.length?L[0][1]:1;return L.slice(0,k).map(([x,v])=>'<div class="cb"><span class="cl">'+esc(names(x))+'</span><span class="cbar"><i style="width:'+(100*v/mx).toFixed(1)+'%"></i></span><span class="cv">'+fmt(v)+"</span></div>").join("")};
  box.innerHTML='<h3>Quién te cita</h3><div class="chips"><button class="chip'+(sin?" on":"")+'" data-v="sin">Sin autocitas</button><button class="chip'+(!sin?" on":"")+'" data-v="con">Con autocitas</button></div>'+
   '<p><b>'+fmt(nn)+'</b> trabajos citantes '+(sin?"de otras personas":"en total")+' desde <b>'+(agg.np||Cc.length)+((agg.np||Cc.length)===1?" país":" países")+'</b> y '+fmt(agg.ni||I.length)+' instituciones. '+(agg.auto?fmt(agg.auto)+" de "+fmt(agg.n)+" son autocitas (comparten al menos un autor contigo).":"No hay autocitas.")+'</p>'+
   '<div class="cgrid"><div><h4>Países</h4>'+bars(Cc,pais,10)+'</div><div><h4>Instituciones</h4>'+bars(I,x=>C.inst[x]||x,8)+'</div><div><h4>Temas que te citan</h4>'+bars(T,x=>C.temas[x]||x,6)+'</div></div>'+
   '<p class="mth">Fuente: trabajos que citan tus trabajos según OpenAlex (descarga completa de citantes, opción B), con sus afiliaciones y tema principal. Un trabajo citante cuenta una vez por país e institución aunque tenga varios autores de ahí. Metadatos disponibles para el '+pc(C.cobertura)+' de los '+fmt(C.n_citantes)+' trabajos citantes del mapa. Se listan los 10 países, 8 instituciones y 6 temas principales.</p>';
  box.querySelectorAll(".chip[data-v]").forEach(b=>b.onclick=()=>{box.dataset.v=b.dataset.v;citanInit(ps)});
  S.sel.citan={nn,paises:agg.np||Cc.length,top:Cc.slice(0,5).map(x=>pais(x[0])),inst:I.slice(0,3).map(x=>C.inst[x[0]]||x[0]),auto:agg.auto,n:agg.n}}
// ---------- Ficha imprimible ----------
function ficha(){const s=S.sel,m=s.meta,ps=s.ps,M=D.meta||{};const F=$("ficha");
  const sp=$("fySp")?$("fySp").toDataURL("image/png"):"";const map=$("fyMap")?$("fyMap").toDataURL("image/png"):"";
  const top=m.works.slice(0,8).map(n=>{const q=pjInfo(n);return "<tr><td>"+esc(trunc(D.nodes[n][0],95))+"</td><td>"+D.nodes[n][1]+"</td><td>"+fmt(D.nodes[n][4])+"</td><td>"+(q?Math.round(100*q.p)+(q.campo?"*":""):"—")+"</td><td>"+(q?esc(q.sub)+"; n = "+fmt(q.n):"")+"</td></tr>"}).join("");
  const ci=s.citan;
  F.innerHTML='<div class="fh"><div class="fk">'+'{{SITIO}} · {{RED}}'.toUpperCase()+'</div><div class="fno">No es un documento oficial</div></div><h1>'+esc(m.nameList)+'</h1><p class="fi">'+esc(m.instName)+(personOrcid(ps)?" · ORCID "+personOrcid(ps):"")+" · OpenAlex "+primaryId(ps[0])+'</p>'+
   '<p class="fhl">'+esc(hdText(ps[0],"su"))+'</p><p class="fm">'+esc(hdMeta(ps[0]))+'</p>'+(datoAzar(ps,"su")?'<p class="fm">'+datoAzar(ps,"su")+'</p>':'')+((window.VIVO&&VIVO.vPersona(ps,false))?(v=>'<p class="fm"><b>Veredicto:</b> '+esc(v.c==="b"?v.pos+" El veredicto completo está en el perfil en línea.":v.txt)+' Intervalo del 80 % del modelo de lo que se ve al publicar, calibrado fuera de muestra (OpenAlex). No mide calidad.</p>')(VIVO.vPersona(ps,false)):'')+
   '<table class="fkv"><tr><td><b>'+m.works.length+'</b><br>trabajos</td><td><b>'+fmt(m.tot)+'</b><br>citas</td><td><b>'+m.h+'</b><br>índice h (trabajos del mapa)</td><td><b>'+(ci?fmt(ci.nn):"—")+'</b><br>trabajos citantes sin autocitas</td><td><b>'+(ci?ci.paises:"—")+'</b><br>países que citan</td></tr></table>'+
   '<div class="fg"><figure><img src="'+sp+'" alt=""><figcaption>Citas nuevas por año (años reconstruidos desde los citantes; el último año está incompleto).</figcaption></figure><figure><img src="'+map+'" alt=""><figcaption>Red de coautoría: la persona al centro y hasta 40 coautores; área proporcional a las citas (misma escala para todos los perfiles), grosor de línea según trabajos en común.</figcaption></figure></div>'+
   '<h2>Trabajos más citados y percentil justo</h2><table class="ft"><thead><tr><th>Trabajo</th><th>Año</th><th>Citas</th><th>Percentil justo</th><th>Grupo de comparación</th></tr></thead><tbody>'+top+'</tbody></table><p class="fm">Percentil justo: proporción de trabajos del mismo subcampo y año (y tipo) en todo OpenAlex con menos citas (empates a la mitad). * nivel de campo porque el subcampo tenía menos de 500 trabajos.</p>'+
   (ci?'<h2>Quién lo cita</h2><p>'+fmt(ci.nn)+' trabajos de otras personas ('+fmt(ci.auto)+' autocitas aparte) desde '+ci.paises+' países. Principales: '+esc(ci.top.join(", "))+'. Instituciones: '+esc(ci.inst.join("; "))+'.</p>':"")+
   '<h2>Metodología breve</h2><p class="fm">Universo: '+fmt(N)+' trabajos de {{CAMPO}} con al menos una afiliación {{PAIS_ADJ_F}} en OpenAlex (más trabajos recuperados de revistas {{PAIS_ADJ_FPL}} y trabajos de revistas de economía, escritos por economistas, que OpenAlex clasifica en otro campo), deduplicados. Personas: perfiles de OpenAlex fusionados con reglas documentadas (mismo ORCID; mismo nombre con coautor o institución en común). Citas: OpenAlex. El dato destacado es el mejor dato positivo verdadero según reglas fijas publicadas en el sitio. Tesis del sitio: en {{CAMPO_DE_PAIS}}, lo que se ve al publicar explica apenas un tercio de cuántas citas llega a tener un trabajo (en escala logarítmica); el resto queda sin explicar: mezcla azar con lo que no se ve al publicar. Las cifras describen; no implican causalidad ni evalúan calidad.</p>'+
   '<p class="fm"><b>Fecha de corte de los datos:</b> '+fechaLarga(M.fecha)+' · versión '+esc(M.version||"1.0")+' · <b>Fuentes:</b> OpenAlex (CC0); contraste con Crossref y Semantic Scholar.</p>'+
   '<p class="fm"><b>Cómo citar:</b> Montiel, M. ('+(M.anio||2026)+'). Perfil de '+esc(m.nameList)+'. En <i>{{TITULO}}</i> (versión '+esc(M.version||"1.0")+'). '+esc(profileURL(ps[0]))+(M.doi?" · DOI "+esc(M.doi):"")+'</p>'+
   '<p class="fno2">Esta ficha se genera automáticamente con datos abiertos y puede contener errores de atribución. No es un documento oficial ni una evaluación institucional.</p>';
  document.title="Ficha - "+m.nameList+" - {{SITIO}}";setTimeout(()=>{window.print();},300)}
addEventListener("afterprint",()=>{document.title="{{TITULO}}"});
// ---------- Red ego (≤ 40 coautores) ----------
function egoNet(el,ps){const [c,w,h]=canvas2d(el);c.fillStyle="#fff";c.fillRect(0,0,w,h);
  const co=[...S.sel.coP.entries()].sort((a,b)=>b[1]-a[1]);const top=co.slice(0,40),extra=co.length-top.length;
  const tot=p=>PW[p].reduce((s,n)=>s+D.nodes[n][4],0);
  const nodes=[{p:ps[0],ego:true,c:ps.reduce((s,p)=>s+tot(p),0),x:0,y:0}].concat(top.map(([p,k],i)=>{const a=i*2.399963;const r=60+8*Math.sqrt(i);return {p,k,c:tot(p),x:Math.cos(a)*r,y:Math.sin(a)*r}}));
  const set=new Map(nodes.map((n,i)=>[n.p,i]));const sets=nodes.map(n=>new Set(PW[n.p]));const ed=[];
  for(let i=1;i<nodes.length;i++){ed.push([0,i,nodes[i].k]);for(let j=i+1;j<nodes.length;j++){let s=0;for(const x of sets[i])if(sets[j].has(x))s++;if(s)ed.push([i,j,s])}}
  // fuerzas con semilla fija: ego al centro, 300 pasos
  for(let t=0;t<300;t++){const al=1-t/300;for(let i=1;i<nodes.length;i++){let fx=-nodes[i].x*0.01,fy=-nodes[i].y*0.01;
      for(let j=0;j<nodes.length;j++){if(i===j)continue;const dx=nodes[i].x-nodes[j].x,dy=nodes[i].y-nodes[j].y,d2=dx*dx+dy*dy+1;fx+=600*dx/d2;fy+=600*dy/d2}
      nodes[i].fx=fx;nodes[i].fy=fy}
    for(const [a,b,s] of ed){const dx=nodes[b].x-nodes[a].x,dy=nodes[b].y-nodes[a].y,d=Math.sqrt(dx*dx+dy*dy)+.1,f=0.02*(d-70)*Math.min(3,s)/d;if(a)nodes[a].fx+=f*dx,nodes[a].fy+=f*dy;nodes[b].fx-=f*dx;nodes[b].fy-=f*dy}
    for(let i=1;i<nodes.length;i++){nodes[i].x+=Math.max(-8,Math.min(8,nodes[i].fx))*al;nodes[i].y+=Math.max(-8,Math.min(8,nodes[i].fy))*al}}
  const rr=nodes.slice(1).map(n=>Math.max(Math.abs(n.x)*(h/w)*1.15,Math.abs(n.y))).sort((a,b)=>a-b);const mx=Math.max(1,rr[Math.floor(rr.length*0.9)]||1);const sc=(h/2-34)/mx;
  const P=n=>[Math.max(14,Math.min(w-14,w/2+n.x*sc)),Math.max(12,Math.min(h-28,h/2+n.y*sc))];
  // misma función de área que el mapa (escala fija: 0.12 px por unidad del mapa)
  const R=cc=>Math.max(2,diam(cc)*0.12/2*1.0);
  c.strokeStyle="rgba(90,90,100,.28)";for(const [a,b,s] of ed){const p=P(nodes[a]),q=P(nodes[b]);c.lineWidth=Math.min(4,0.6+0.6*s);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()}
  const ord=nodes.map((n,i)=>i).sort((a,b)=>nodes[b].c-nodes[a].c);
  for(const i of [...ord].reverse()){const n=nodes[i],[x,y]=P(n);c.beginPath();c.arc(x,y,R(n.c),0,7);c.fillStyle=n.ego?"#a3122a":"#1f5fa8";c.globalAlpha=n.ego?0.95:0.7;c.fill();c.globalAlpha=1;c.strokeStyle="#fff";c.lineWidth=1;c.stroke()}
  c.font="11px Inter,system-ui";c.textAlign="center";c.textBaseline="top";
  const lab=[0].concat(ord.filter(i=>i).slice(0,10));const boxes=[];for(const i of lab){const n=nodes[i],[x,y]=P(n);const nm=D.P[n.p][0].split(/\s+/);const s=i===0?D.P[n.p][0]:(nm.length>2?nm[nm.length-2]:nm[nm.length-1]);const tw=c.measureText(s).width,bx=[x-tw/2-2,y+R(n.c)+1,x+tw/2+2,y+R(n.c)+15];if(boxes.some(b=>!(bx[2]<b[0]||bx[0]>b[2]||bx[3]<b[1]||bx[1]>b[3])))continue;boxes.push(bx);c.lineWidth=3;c.strokeStyle="#fff";c.strokeText(s,x,y+R(n.c)+2);c.fillStyle=i===0?"#a3122a":"#333";c.fillText(s,x,y+R(n.c)+2)}
  c.textAlign="left";c.fillStyle="#666";c.fillText(extra>0?"+"+extra+" coautores más":"",8,h-16);
  return {n:top.length,extra,aristas:ed.length}}
// ---------- Tira de carrera: palitos por artículo y mediana de sus gemelos ----------
function carrera(el,works,log){const [c,w,h]=canvas2d(el);const L=46,Bm=26,Tp=12,pw=w-L-12,ph=h-Bm-Tp;
  const ys=works.map(n=>D.nodes[n][1]),y0=Math.min(...ys)-0.5,y1=Math.max(...ys)+0.5;
  const mxv=Math.max(1,...works.map(n=>Math.max(D.nodes[n][4],D.g.l[n]>=0?D.g.p50[n]:0)));
  const Y=v=>log?Tp+ph-Math.log10(1+v)/Math.log10(1+mxv)*ph:Tp+ph-v/mxv*ph,X=y=>L+(y-y0)/(y1-y0)*pw;
  c.font="11px Inter";c.fillStyle="#555";c.strokeStyle="#ece9e0";c.textAlign="right";c.textBaseline="middle";
  const ticks=log?[0,1,10,100,1000,10000].filter(v=>v<=mxv*1.01):(()=>{const st=niceStep(mxv),a=[];for(let v=0;v<=mxv;v+=st)a.push(v);return a})();
  for(const v of ticks){const y=Y(v);c.beginPath();c.moveTo(L,y);c.lineTo(L+pw,y);c.stroke();c.fillText(fmt(v),L-5,y)}
  c.textAlign="center";c.textBaseline="top";const st=Math.max(1,Math.round((y1-y0)/7));for(let y=Math.ceil(y0);y<=y1;y+=st)c.fillText(y,X(y),Tp+ph+5);
  // desplaza palitos del mismo año
  const cnt={},k={};for(const n of works){const y=D.nodes[n][1];cnt[y]=(cnt[y]||0)+1}
  for(const n of works){const yy=D.nodes[n][1];k[yy]=(k[yy]||0)+1;const off=(k[yy]-(cnt[yy]+1)/2)*Math.min(6,pw/(y1-y0)/Math.max(1,cnt[yy]));const x=X(yy)+off,v=D.nodes[n][4];
    c.strokeStyle="#a3122a";c.lineWidth=1.4;c.beginPath();c.moveTo(x,Y(0));c.lineTo(x,Y(v));c.stroke();c.fillStyle="#a3122a";c.beginPath();c.arc(x,Y(v),3.2,0,7);c.fill();
    if(D.g.l[n]>=0){c.strokeStyle="#777";c.lineWidth=2;c.beginPath();c.moveTo(x-5,Y(D.g.p50[n]));c.lineTo(x+5,Y(D.g.p50[n]));c.stroke()}}
  return {n:works.length,conGemelos:works.filter(n=>D.g.l[n]>=0).length}}

// ---------- Dato amable: posición del trabajo más citado en la carrera (solo si la regla del impacto aleatorio se cumple) ----------
function datoAzar(ps,voz){const I=D.impacto;if(!I||!I.se_cumple||!I.por_persona||!ps||ps.length!==1)return "";const r=I.por_persona[ps[0]];if(!r)return "";
  const [k,n,y,emp]=r,tu=voz==="tu",pos=k===1?"el primero":k===n?"el más reciente":"el "+k+".º";
  return (emp>1?(tu?"Entre tus trabajos más citados (empatados), el primero fue ":"Entre sus trabajos más citados (empatados), el primero fue "):(tu?"Tu trabajo más citado fue ":"Su trabajo más citado fue "))+pos+" de "+(tu?"tus ":"sus ")+n+" trabajos en el mapa ("+y+"). En {{CAMPO_DE_PAIS}}, el mejor trabajo de una carrera puede llegar en cualquier momento: al principio, a la mitad o al final. Nadie avisa cuál será."}
