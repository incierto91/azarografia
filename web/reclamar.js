// Reclamar perfil (opt-in): solo aparece si hay API configurada (meta.api o window.EXT_API).
function apiBase(){return (window.EXT_API||(D.meta&&D.meta.api)||"").replace(/\/$/,"")}
const AVISO='<details class="aviso"><summary>Aviso de privacidad (simplificado)</summary><p><b>Responsable:</b> Mauricio Montiel, autor de este sitio'+'{CONTACTO}'+'. <b>Qué datos:</b> tu ORCID iD y el nombre que ORCID comparte al iniciar sesión, y solo lo que tú escribas aquí: correo, página web, temas de interés y si estás abierta o abierto a colaborar. <b>Para qué:</b> mostrarlos en tu perfil público de este sitio; el correo solo se muestra si marcas la casilla. No se usan para otra finalidad, no se venden ni se transfieren; se guardan en la infraestructura de Cloudflare, que actúa como encargado. <b>Tus derechos (ARCO):</b> puedes ver, corregir o borrar tus datos en cualquier momento desde este mismo formulario («Borrar mis datos» los elimina por completo), y retirar tu consentimiento. Tratamiento conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares. Cambios a este aviso se publicarán aquí.</p></details>';
function avisoHTML(){const c=(D.meta&&D.meta.privacidad)||"";return AVISO.replace("{CONTACTO}",c?" (contacto para derechos ARCO: "+esc(c)+")":"")}
function personOrcid(ps){for(const p of ps){if(D.P[p][2])return D.P[p][2]}return ""}
async function claimInit(ps){const box=$("claimView");if(!box)return;const API=apiBase();if(!API){box.innerHTML="";return}
  const orcid=personOrcid(ps);if(!orcid){box.innerHTML='<p class="mth">¿Es tu perfil? Para reclamarlo necesitas que tu ORCID aparezca en tu perfil de OpenAlex.</p>';return}
  let pub={},yo={sesion:false};
  try{pub=await (await fetch(API+"/perfil/"+orcid,{credentials:"include"})).json()}catch(e){}
  try{yo=await (await fetch(API+"/yo",{credentials:"include"})).json()}catch(e){}
  const L=[];if(pub.temas)L.push("<b>Temas de interés:</b> "+esc(pub.temas));if(pub.web)L.push('<b>Página:</b> <a href="'+esc(pub.web)+'" target="_blank" rel="noopener nofollow">'+esc(pub.web.replace(/^https?:\/\//,""))+"</a>");
  if(pub.correo)L.push('<b>Correo:</b> <a href="mailto:'+esc(pub.correo)+'">'+esc(pub.correo)+"</a>");if(pub.abierto)L.push("<b>Abierto a colaborar</b>");
  let h=L.length?'<div class="pubf">'+L.join(" · ")+'<div class="mth">Datos escritos por la persona del perfil (verificada con ORCID).</div></div>':"";
  if(yo.sesion&&yo.orcid===orcid)h+=claimForm(yo.datos||{});
  else h+='<p class="mth"><a id="clmGo" href="'+API+"/login?orcid="+orcid+"&volver="+encodeURIComponent(location.href)+'">¿Es tu perfil? Reclámalo con ORCID</a> para añadir, si quieres, tus temas, tu página y si estás abierto a colaborar.</p>';
  box.innerHTML=h;const f=$("clmF");if(!f)return;
  const msg=t=>{$("clmMsg").textContent=t};
  f.onsubmit=async ev=>{ev.preventDefault();if(!$("clmOk").checked){msg("Para guardar necesitamos tu consentimiento (casilla de abajo).");return}
    const b={correo:$("clmC").value,publicar_correo:$("clmPC").checked,web:$("clmW").value,temas:$("clmT").value,abierto:$("clmA").checked,consentimiento:true};
    const r=await fetch(API+"/perfil",{method:"PUT",credentials:"include",headers:{"content-type":"application/json"},body:JSON.stringify(b)});const j=await r.json();
    if(r.ok){msg("Guardado.");claimInit(ps)}else msg(j.error||"No se pudo guardar.")};
  $("clmDel").onclick=async()=>{if(!confirm("¿Borrar todos tus datos de este sitio?"))return;const r=await fetch(API+"/perfil",{method:"DELETE",credentials:"include"});if(r.ok)claimInit(ps)};
  $("clmOut").onclick=async()=>{await fetch(API+"/salir",{method:"POST",credentials:"include"});claimInit(ps)};
}
function claimForm(d){return '<form class="claim" id="clmF"><b>Tu perfil verificado</b><div class="mth">Todos los campos son opcionales; lo que dejes vacío no se muestra.</div>'+
  '<label for="clmT">Temas de interés</label><input type="text" id="clmT" maxlength="300" value="'+esc(d.temas||"")+'">'+
  '<label for="clmW">Página web</label><input type="url" id="clmW" maxlength="300" placeholder="https://" value="'+esc(d.web||"")+'">'+
  '<label for="clmC">Correo</label><input type="email" id="clmC" maxlength="200" value="'+esc(d.correo||"")+'">'+
  '<div><input type="checkbox" id="clmPC"'+(d.publicar_correo?" checked":"")+'> <span>Mostrar mi correo en el perfil</span></div>'+
  '<div><input type="checkbox" id="clmA"'+(d.abierto?" checked":"")+'> <span>Estoy abierto/a a colaborar</span></div>'+avisoHTML()+
  '<div><input type="checkbox" id="clmOk"> <span>Leí el aviso de privacidad y acepto que estos datos se muestren en mi perfil.</span></div>'+
  '<div class="row"><button class="big" type="submit">Guardar</button><button type="button" class="lnk" id="clmDel">Borrar mis datos</button><button type="button" class="lnk" id="clmOut">Cerrar sesión</button></div><div class="mth" id="clmMsg" role="status"></div></form>'}
