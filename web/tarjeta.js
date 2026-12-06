// Resumen gráfico para compartir (canvas → PNG), con estilo de figura de artículo.
const CARD={f:0,FMT:[[1200,630],[1080,1350],[1080,1920]]};
function siteURL(){const base=(D.meta&&D.meta.url)||"{{URL}}";return base}
function personURL(){return profileURL(S.sel.ps[0])}
function openCard(){$("cardM").hidden=false;document.querySelectorAll("#cardM .chip[data-f]").forEach(b=>b.onclick=()=>{CARD.f=+b.dataset.f;document.querySelectorAll("#cardM .chip[data-f]").forEach(x=>x.classList.toggle("on",x===b));renderCard()});
  $("cX").onclick=()=>{$("cardM").hidden=true};$("cDl").onclick=()=>{const a=document.createElement("a");a.download="azarografia-"+D.auth[D.P[S.sel.ps[0]][1][0]][0]+"-"+CARD.FMT[CARD.f].join("x")+".png";a.href=$("cardC").toDataURL("image/png");a.click()};
  renderCard();shareText()}
function shareText(){const m=S.sel.meta,u=personURL();
  const XS=[xTexts(S.sel.ps[0])[TEXTOS.x_predeterminado||0]];
  const li="Un proyecto abierto reúne "+fmt(N)+" trabajos de {{CAMPO_CORTO}} con autores en {{PAIS}}. Cuando sale un artículo ya sabes el tema, la revista y quién lo firma; con eso se atina a un tercio de sus citas. Los otros dos tercios llegan sin avisar.\n\nAhí está mi lugar en la red: "+fmt(m.works.length)+" trabajos y "+fmt(m.tot)+((m.tot)===1?" cita":" citas")+". Cada artículo se compara con sus «gemelos», los que salieron con lo mismo. No es un ranking; es una cuenta.\n\nDatos y código abiertos, para que nadie tenga que creer: "+u;
  $("shareTxt").innerHTML=XS.map((x,k)=>'<div class="share"><b>TEXTO PARA X ('+xLen(x)+'/280)</b>'+esc(x)+' <a href="'+xIntent(x)+'" target="_blank" rel="noopener">Publicar en X</a></div>').join("")+'<div class="share"><b>TEXTO SUGERIDO PARA LINKEDIN</b>'+esc(li)+"</div>"}
function wrap(c,text,x,y,w,lh,maxL){const words=text.split(" ");let line="",n=0;for(let i=0;i<words.length;i++){const t=line?line+" "+words[i]:words[i];if(c.measureText(t).width>w&&line){if(n===maxL-1){while(c.measureText(line+"…").width>w)line=line.slice(0,-1);c.fillText(line+"…",x,y+n*lh);return n+1}c.fillText(line,x,y+n*lh);n++;line=words[i]}else line=t}if(line){c.fillText(line,x,y+n*lh);n++}return n}
function panelLabel(c,l,x,y){c.font="700 18px system-ui,-apple-system,sans-serif";c.fillStyle="#1d1d1f";c.textAlign="left";c.textBaseline="top";c.fillText(l,x,y)}
function constellation(c,x,y,w,h){const s=S.sel,m=S.mixT;const P=i=>[D.p1[2*i]*(1-m)+D.p2[2*i]*m,D.p1[2*i+1]*(1-m)+D.p2[2*i+1]*m];
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle="#05070f";c.fillRect(x,y,w,h);
  const b=[1e9,1e9,-1e9,-1e9];for(const i of s.works){const p=P(i);b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}
  for(const i of s.co){const p=P(i);if(Math.abs(p[0]-(b[0]+b[2])/2)<400&&Math.abs(p[1]-(b[1]+b[3])/2)<400){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}}
  const bw=Math.max(220,b[2]-b[0])*1.25,bh=Math.max(220,b[3]-b[1])*1.25,cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;const sc=Math.min(w/bw,h/bh);
  const X=p=>[x+w/2+(p[0]-cx)*sc,y+h/2+(p[1]-cy)*sc];
  c.globalCompositeOperation="lighter";
  for(let i=0;i<N;i++){const q=X(P(i));if(q[0]<x||q[0]>x+w||q[1]<y||q[1]>y+h)continue;const v=D.nodes[i][4];c.fillStyle="rgba(130,160,240,"+(0.22+Math.min(0.4,Math.log10(1+v)*0.15))+")";const r=1.2+Math.min(5,0.12*Math.sqrt(v)*sc);c.fillRect(q[0]-r/2,q[1]-r/2,r,r)}
  c.strokeStyle="rgba(77,255,176,.10)";c.lineWidth=1;c.beginPath();for(const [a,bb] of s.colinks.slice(0,300)){const p=X(P(a)),q=X(P(bb));c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1])}c.stroke();
  c.strokeStyle="rgba(255,210,77,.14)";c.beginPath();for(const [a,bb] of s.links.slice(0,400)){const p=X(P(a)),q=X(P(bb));c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1])}c.stroke();
  const glow=(i,col,base)=>{const q=X(P(i));const v=D.nodes[i][4];const r=Math.min(26,base+0.7*Math.sqrt(v)*Math.max(0.6,sc));const g=c.createRadialGradient(q[0],q[1],0,q[0],q[1],r*2.4);g.addColorStop(0,col+"ff");g.addColorStop(.25,col+"88");g.addColorStop(1,col+"00");c.fillStyle=g;c.fillRect(q[0]-r*2.4,q[1]-r*2.4,r*4.8,r*4.8)};
  for(const i of s.co)glow(i,"#4dffb0",2);for(const i of s.works)glow(i,"#ff5fd2",4);
  for(const i of s.works){const q=X(P(i));c.fillStyle="#fff";c.beginPath();c.arc(q[0],q[1],2.2,0,7);c.fill()}
  c.restore();c.globalCompositeOperation="source-over"}
function miniCCDF(c,x,y,w,h,mark){const R=finals(realCum);const pts=ccdf(R);const lx=Math.log10,x1=lx(Math.max(...R)*1.4),y0=lx(1/N);
  const X=v=>x+30+lx(v)/x1*(w-40),Y=p=>y+8+(lx(p)/y0)*(h-34);
  c.strokeStyle="#333";c.lineWidth=1;c.beginPath();c.moveTo(x+30,y+4);c.lineTo(x+30,y+h-26);c.lineTo(x+w-6,y+h-26);c.stroke();
  c.strokeStyle="#1d1d1f";c.lineWidth=2;c.beginPath();pts.forEach((p,i)=>{i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1]))});c.stroke();
  const mv=Math.max(1,mark),mp=Math.max(1/N,R.filter(v=>v>=mv).length/N);c.fillStyle="#0066cc";c.beginPath();c.arc(X(mv),Y(mp),6,0,7);c.fill();
  c.font="600 14px system-ui,-apple-system,sans-serif";c.textAlign=X(mv)>x+w*0.6?"right":"left";c.textBaseline="bottom";c.fillText("tú estás aquí",X(mv)+(c.textAlign==="left"?8:-8),Y(mp)-6);
  c.font="12px system-ui,-apple-system,sans-serif";c.fillStyle="#555";c.textAlign="center";c.textBaseline="top";c.fillText("citas (log)",x+w/2,y+h-20);c.save();c.translate(x+12,y+h/2-12);c.rotate(-Math.PI/2);c.textBaseline="middle";c.fillText("proporción (log)",0,0);c.restore()}
function miniFan(c,x,y,w,h,F){const x0=F.out[0][0],ymax=Math.max(1,...F.out.map(p=>p[3]),...F.real.map(p=>p[1]))*1.1;const X=t=>x+30+(t-x0)/Math.max(1,2026-x0)*(w-40),Y=v=>y+h-26-v/ymax*(h-34);
  c.strokeStyle="#333";c.lineWidth=1;c.beginPath();c.moveTo(x+30,y+4);c.lineTo(x+30,y+h-26);c.lineTo(x+w-6,y+h-26);c.stroke();
  c.fillStyle="rgba(31,95,168,.22)";c.beginPath();F.out.forEach((p,i)=>{i?c.lineTo(X(p[0]),Y(p[3])):c.moveTo(X(p[0]),Y(p[3]))});for(let i=F.out.length-1;i>=0;i--)c.lineTo(X(F.out[i][0]),Y(F.out[i][1]));c.fill();
  c.strokeStyle="#0066cc";c.lineWidth=2.4;c.beginPath();F.real.forEach((p,i)=>{i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1]))});c.stroke();
  c.font="12px system-ui,-apple-system,sans-serif";c.fillStyle="#555";c.textAlign="center";c.textBaseline="top";c.fillText(x0+" – 2026",x+w/2,y+h-20)}
function twinBar(c,x,y,w,i){const lo=Math.log10(1+D.g.p10[i]),hi=Math.log10(1+D.g.p90[i]),me=Math.log10(1+D.nodes[i][4]);const mx=Math.max(hi,me)*1.1+0.3;const X=v=>x+v/mx*w;
  c.fillStyle="#eeebe2";c.fillRect(x,y,w,12);c.fillStyle="#9bb5d8";c.fillRect(X(lo),y,X(hi)-X(lo),12);c.fillStyle="#0066cc";c.fillRect(X(me)-2,y-6,4,24);
  c.font="14px system-ui,-apple-system,sans-serif";c.fillStyle="#4a4d57";c.textAlign="left";c.textBaseline="top";c.fillText("Artículos como el tuyo: "+fmt(D.g.p10[i])+"–"+fmt(D.g.p90[i])+" citas · el tuyo: "+fmt(D.nodes[i][4]),x,y+22)}
function renderCard(){const [W,H]=CARD.FMT[CARD.f];const cv=$("cardC");cv.width=W;cv.height=H;const c=cv.getContext("2d");const s=S.sel,m=s.meta;
  // 1200×630: la ego-red 3D, la misma imagen que se comparte en X (red3d.js, R3.tarjeta). Los formatos verticales siguen en 2D.
  if(CARD.f===0&&window.R3&&R3.listo&&R3.tarjeta){const t=R3.tarjeta(W,H);if(t){c.drawImage(t,0,0);return}}
  c.fillStyle="#ffffff";c.fillRect(0,0,W,H);
  const tw=m.works.find(n=>D.g.l[n]>=0);const close=TEXTOS.cierre[s.ps[0]%TEXTOS.cierre.length];
  const kv=[[fmt(m.works.length),"trabajos"],[fmt(m.tot),"citas"],[String(m.h),"índice h"],[m.wpBest>=0?String(Math.round(100*m.wpBest)):"—","mejor percentil mundial"]];
  const L=CARD.f===0?{M:44,cw:560,px:640,py:36,pw:516,ph:300,name:42,head:24,lh:33,hl:4}:CARD.f===1?{M:60,cw:960,px:60,py:200,pw:960,ph:470,name:50,head:30,lh:40,hl:3}:{M:70,cw:940,px:70,py:250,pw:940,ph:720,name:56,head:34,lh:46,hl:4};
  const M=L.M;
  c.fillStyle="#0066cc";c.font="600 "+(CARD.f?16:13)+"px system-ui,-apple-system,sans-serif";c.textBaseline="top";c.textAlign="left";c.fillText("'+'{{SITIO}} · {{RED}}'.toUpperCase()+'",M,M-6);
  c.fillStyle="#1d1d1f";c.font="600 "+L.name+"px system-ui,-apple-system,sans-serif";let y=M+20;wrap(c,m.nameList,M,y,L.cw,L.name*1.15,2);y+=L.name*1.25*(c.measureText(m.nameList).width>L.cw?2:1);
  c.font=(CARD.f?20:17)+"px system-ui,-apple-system,sans-serif";c.fillStyle="#4a4d57";wrap(c,m.instName,M,y,L.cw,24,1);y+=CARD.f?40:32;
  let hy;
  if(CARD.f===0){hy=y+6}else{hy=L.py+L.ph+48}
  // panel a
  constellation(c,L.px,CARD.f?L.py:L.py,L.pw,L.ph);c.font="700 18px system-ui,-apple-system,sans-serif";c.fillStyle="#fff";c.textBaseline="top";c.fillText("a",L.px+10,L.py+8);
  c.font=(CARD.f?15:12)+"px system-ui,-apple-system,sans-serif";c.fillStyle="#c8cfe6";c.fillText("tus trabajos (rosa) · tus coautores (verde) · la red {{PAIS_ADJ_F}} al fondo",L.px+30,L.py+10);
  // titular
  c.fillStyle="#1d1d1f";c.font="400 "+L.head+"px system-ui,-apple-system,sans-serif";const nl=wrap(c,s.head,M,hy,L.cw,L.lh,L.hl);let yy=hy+nl*L.lh+18;
  // cifras
  const kw=L.cw/4;c.strokeStyle="#1d1d1f";c.lineWidth=1.5;c.beginPath();c.moveTo(M,yy);c.lineTo(M+L.cw,yy);c.stroke();
  kv.forEach(([v,l],k)=>{c.font="500 "+(CARD.f?40:30)+"px system-ui,-apple-system,sans-serif";c.fillStyle="#1d1d1f";c.fillText(v,M+k*kw,yy+10);c.font=(CARD.f?16:13)+"px system-ui,-apple-system,sans-serif";c.fillStyle="#80838d";wrap(c,l,M+k*kw,yy+(CARD.f?58:46),kw-10,17,2)});
  yy+=CARD.f?110:86;
  // b, c
  let bx,by,bw,bh;
  if(CARD.f===0){bx=L.px;by=L.py+L.ph+16;bw=(L.pw-16)/2;bh=150}else{bx=M;by=yy+6;bw=(L.cw-24)/2;bh=CARD.f===1?190:300}
  panelLabel(c,"b",bx,by);miniCCDF(c,bx+4,by+22,bw-4,bh-22,D.nodes[m.top][4]);
  panelLabel(c,"c",bx+bw+(CARD.f?24:16),by);miniFan(c,bx+bw+(CARD.f?24:16)+4,by+22,bw-4,bh-22,s.F);
  if(CARD.f){yy=by+bh+24}
  // d gemelos
  if(tw!=null){const dx=CARD.f===0?M:M,dy=CARD.f===0?yy:yy;panelLabel(c,"d",dx,dy);twinBar(c,dx+24,dy+4,(CARD.f===0?L.cw:L.cw)-24,tw);yy=dy+(CARD.f?58:52)}
  // cierre
  c.font="italic "+(CARD.f?24:18)+"px system-ui,-apple-system,sans-serif";c.fillStyle="#2c2e35";const nc=wrap(c,close,M,yy+(CARD.f?10:4),L.cw,CARD.f?32:24,2);yy+=nc*(CARD.f?32:24)+10;
  // pie con leyenda, cita y QR
  const qs=CARD.f===0?78:CARD.f===1?110:140;const fy=H-M-qs+10;
  {const cap="a, tu constelación en el mapa (amarillo: citas con otros trabajos {{PAIS_ADJ_MPL}}). b, distribución de citas en {{PAIS}}, ejes logarítmicos. c, tus citas acumuladas (rojo) frente a 100 historias alternativas (banda: 80% central). d, rango de citas de artículos gemelos del tuyo más citado.";
   c.font=(CARD.f?15:11.5)+"px system-ui,-apple-system,sans-serif";c.fillStyle="#4a4d57";c.textBaseline="top";wrap(c,cap,M,CARD.f===0?yy+2:Math.max(yy+6,fy-90),CARD.f===0?L.cw:L.cw-qs-20,CARD.f?20:15,CARD.f?4:3)}
  QR.draw(c,personURL(),W-M-qs,H-M-qs+(CARD.f===0?22:0),qs,"#1d1d1f","#ffffff");
  c.font=(CARD.f?16:12.5)+"px system-ui,-apple-system,sans-serif";c.fillStyle="#4a4d57";c.textBaseline="alphabetic";
  const cy=H-M+(CARD.f===0?14:-6);
  c.fillText(personURL().replace(/^https?:\/\//,""),M,cy-(CARD.f?24:18));
  c.fillStyle="#80838d";c.fillText("Montiel, M. ("+((D.meta&&D.meta.anio)||2026)+"). {{TITULO}}. Datos: OpenAlex.",M,cy);
}
