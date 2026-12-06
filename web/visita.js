/* Conteo de visitas por origen: sin cookies, sin IP, sin identificadores. Manda una vez por carga: de dónde llegaste y el tipo de página. */
(function(){try{
  if(navigator.doNotTrack==="1"||/^(localhost|127\.)/.test(location.hostname)&&!window.VISITA_LOCAL)return;
  var q=new URLSearchParams(location.search),r="";try{r=document.referrer?new URL(document.referrer).hostname:""}catch(e){}
  var b=JSON.stringify({ref:q.get("ref")||"",host:r,ruta:location.pathname});
  if(navigator.sendBeacon)navigator.sendBeacon("/api/visita",new Blob([b],{type:"text/plain"}));
  else fetch("/api/visita",{method:"POST",body:b,keepalive:true,headers:{"content-type":"text/plain"}}).catch(function(){});
}catch(e){}})();
