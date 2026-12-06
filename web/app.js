// Sitio. Datos: datos/sitio.json (generado por actualizar.py)
"use strict";
const $=id=>document.getElementById(id);
const PAGINA=window.PAGINA||"inicio",RAIZ=window.RAIZ||"";   // «metodos»: página /metodos con todo el artículo
const AM=k=>(PAGINA==="metodos"?"#":RAIZ+"metodos/#")+k;      // enlace a una sección de Métodos desde cualquier página
const fmt=n=>Math.round(n).toLocaleString("es-MX");
const pc=(x,d)=>(100*x).toFixed(d==null?0:d)+"%";
const pg=p=>p.toFixed(p<0.1?3:2);   // p de bondad de ajuste: tres decimales si es menor que 0.1 (0.045 no debe verse como 0.05)
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
let D,N,T,Y0,BUS,PW;            // datos, nº nodos, nº años, año base, índice del buscador, obras por persona
const S={esc:"lin",mode:"real",prev:"real",blend:1,t:1980,play:true,layout:0,mix:0,mixT:0,inst:-1,sel:null,seed:1,cache:{}};
const COLI=["#6ea8ff","#ffd24d","#4dffb0","#ff6fb5","#37e6ff","#b784ff","#ff6b5e","#b6ff4d","#ff9a3d","#7fd1ff","#ffb3e6","#c6a2ff","#9dff9d","#ffe08a","#8fb8ff","#7c86a8"];
const COLT=["#6ea8ff","#37e6ff","#ffd24d","#4dffb0","#ff9a3d","#ff6b5e","#b6ff4d","#7fd1ff","#9dff9d","#ffb3e6","#b784ff","#c6a2ff","#ff6fb5","#7c86a8"];
const hex=c=>[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255];
// ---------- azar reproducible ----------
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function normal(r){let u=0,v=0;while(!u)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*v)}
function poisson(l,r){if(l<=0)return 0;if(l>30){return Math.max(0,Math.round(l+Math.sqrt(l)*normal(r)))}let L=Math.exp(-l),k=0,p=1;do{k++;p*=r()}while(p>L);return k-1}
function gamma(a,r){if(a<1){return gamma(a+1,r)*Math.pow(r(),1/a)}const d=a-1/3,c=1/Math.sqrt(9*d);for(;;){let x,v;do{x=normal(r);v=1+c*x}while(v<=0);v=v*v*v;const u=r();if(u<1-0.0331*x*x*x*x)return d*v;if(Math.log(u)<0.5*x*x+d*(1-v+Math.log(v)))return d*v}}
// ---------- carga ----------
// v1.4.2: dos tiempos. nucleo.json (buscar, mapa, portada) y, cuando llega, lazy.json (perfil, fichas, métodos, títulos) en segundo plano.
let LISTO=false,LZ=null,PEND=[];
const cuandoListo=f=>{if(LISTO)f();else PEND.push(f)};
function completar(){if(LISTO||!LZ)return;LZ.then(z=>{const T=z.nt||[];
    for(let i=0;i<D.nodes.length;i++){const nd=D.nodes[i];nd[0]=T[0][i];nd[2]=T[1][i];nd[8]=T[2][i]}
    for(const k of (z.claves||[]))D[k]=z[k];
    Buscador.titulos(BUS);LISTO=true;window.LISTO=true;
    const g=$("gdisp");if(g)g.outerHTML=gemelosDispersos();const pm=$("pjm");if(pm)pm.outerHTML=pjMetodo();
    const q=$("q");if(q&&q.value.trim())showRes(q.value);
    const f=PEND;PEND=[];f.forEach(x=>{try{x()}catch(e){console.error(e)}});dispatchEvent(new Event("azar-listo"))
  }).catch(()=>{const l=$("yo");if(l&&!l.hidden)l.innerHTML="<p>No se pudo cargar el resto de los datos. Recarga la página.</p>"})}
fetch(RAIZ+"datos/nucleo.json").then(r=>r.json()).then(d=>{LZ=fetch(RAIZ+"datos/lazy.json").then(r=>r.json());init(d);completar()}).catch(e=>{console.error(e);const l=$("load")||$("cuerpo");if(l)l.textContent="No se pudo cargar. Recarga la página."});
let realCum,FY,born,BETA,GAGE,AY;
function init(d){
  D=d;N=D.nodes.length;Y0=D.Y0;T=2026-Y0+1;
  realCum=new Float32Array(N*T);FY=new Float64Array(T);born=new Int16Array(N);
  for(let i=0;i<N;i++){born[i]=Math.max(0,D.nodes[i][1]-Y0);const s=D.ser[i];const inc=new Float32Array(T);
    for(let k=0;k<s.length;k+=2){const y=s[k];if(y>=0&&y<T){inc[y]+=s[k+1];FY[y]+=s[k+1]}}
    let c=0;for(let y=0;y<T;y++){c+=inc[y];realCum[i*T+y]=c}}
  const MA=D.modelo_aptitud;BETA=MA.beta_modelo;GAGE=MA.G_edad;AY=MA.A_anio;
  S.cache.real=realCum;
  BUS=Buscador.build(D);PW=BUS.pw;
  if(PAGINA==="metodos"){writeArticle();return}
  $("load").remove();
  buildGL();buildUI();writeArticle();
  resize();addEventListener("resize",resize);
  route();addEventListener("hashchange",route);addEventListener("popstate",route);
  requestAnimationFrame(frame);
  if(window.R3)R3.arrancar();   // red 3D principal (red3d.js, módulo)
}
// ---------- simulaciones (mismo calendario anual de citas que la realidad) ----------
function simular(mode,seed){
  const r=mulberry(seed*7919+(mode==="otra"?1:mode==="ba"?2:3));
  const cum=new Float32Array(N*T),k=new Float64Array(N),eta=new Float64Array(N);
  const beta=mode==="otra"?BETA:mode==="ba"?1:0;
  for(let i=0;i<N;i++)eta[i]=mode==="otra"?gamma(D.m.ap[i],r)/D.m.bp[i]:1;
  const w=new Float64Array(N);
  for(let y=0;y<T;y++){let W=0;
    for(let i=0;i<N;i++){const a=y-born[i];if(a<0){w[i]=0;continue}const g=GAGE[Math.min(a,GAGE.length-1)];w[i]=eta[i]*g*(beta===0?1:beta===1?k[i]+1:Math.pow(k[i]+1,beta));W+=w[i]}
    const F=FY[y];
    for(let i=0;i<N;i++){if(w[i]>0&&W>0)k[i]+=poisson(F*w[i]/W,r);cum[i*T+y]=k[i]}}
  return cum;
}
function cumOf(mode){if(mode!=="real"&&!LISTO)return S.cache.real;if(!S.cache[mode])S.cache[mode]=simular(mode,S.seed);return S.cache[mode]}
// ---------- WebGL ----------
let gl,prog,lprog,buf={},cv,ov,octx,dpr=1,Wd=0,Ht=0;
const cam={sc:1,tx:0,ty:0,tsc:1,ttx:0,tty:0,anim:0};
let size,flag,cur;
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s}
function mk(vs,fs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);return p}
const VS=`attribute vec2 aA;attribute vec2 aB;attribute vec3 cA;attribute vec3 cB;attribute float aY;attribute float aS;attribute float aF;
uniform float uMix,uSc,uDpr,uYear,uDim,uRed;uniform vec2 uT,uV;varying vec3 vC;varying float vA,vCore;
void main(){vec2 p=mix(aA,aB,uMix)*uSc+uT;gl_Position=vec4(p.x/uV.x*2.-1.,1.-p.y/uV.y*2.,0.,1.);
 float on=uRed>.5?step(aY,uYear):clamp((uYear-aY)/1.4,0.,1.);float s=aS*uSc/.72;float big=clamp(log(1.+aS)/6.5,0.,1.);
 vec3 c=mix(cA,cB,uMix);float a=.55+.45*big;
 if(aF>3.5){c=vec3(1.,.83,.3);a=.95;}else if(aF>2.5){c=vec3(.3,1.,.69);a=.95;}else if(aF>1.5){c=vec3(1.,.37,.82);a=1.;s=max(s,7.);}else if(aF>.5){a*=uDim;}
 vC=c;vA=a*on;vCore=big;gl_PointSize=on>0.?clamp(s*uDpr,2.4*uDpr,260.*uDpr):0.;if(on<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const FS=`precision mediump float;varying vec3 vC;varying float vA,vCore;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float disk=1.-smoothstep(.68,.72,r);float halo=(1.-disk)*exp(-(r-.72)*9.)*.18;
 gl_FragColor=vec4(vC*(disk*.85+halo)*vA,1.);}`;
const LVS=`attribute vec2 aA;attribute vec2 aB;attribute float aY;uniform float uMix,uSc,uYear;uniform vec2 uT,uV;varying float vOn;
void main(){vec2 p=mix(aA,aB,uMix)*uSc+uT;gl_Position=vec4(p.x/uV.x*2.-1.,1.-p.y/uV.y*2.,0.,1.);vOn=step(aY,uYear);}`;
const LFS=`precision mediump float;uniform float uA;varying float vOn;void main(){gl_FragColor=vec4(vec3(.55,.65,1.)*uA*vOn,1.);}`;
function buildGL(){
  cv=$("gl");ov=$("ov");octx=ov.getContext("2d");
  gl=cv.getContext("webgl",{antialias:false,alpha:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
  prog=mk(VS,FS);lprog=mk(LVS,LFS);
  if(D.lay1!=="fa2")repack(D.clI,D.ci,D.p1);repack(D.clT,D.ct,D.p2);
  const A=new Float32Array(D.p1),B=new Float32Array(D.p2),CA=new Float32Array(N*3),CB=new Float32Array(N*3),Y=new Float32Array(N);
  for(let i=0;i<N;i++){const a=hex(COLI[D.ci[i]%COLI.length]),b=hex(COLT[D.ct[i]%COLT.length]);CA.set(a,i*3);CB.set(b,i*3);Y[i]=D.nodes[i][1]}
  size=new Float32Array(N);flag=new Float32Array(N);cur=new Float32Array(N);
  const mkb=(data,dyn)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return b};
  buf.A=mkb(A);buf.B=mkb(B);buf.CA=mkb(CA);buf.CB=mkb(CB);buf.Y=mkb(Y);buf.S=mkb(size,1);buf.F=mkb(flag,1);
  buf.E=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.E);const EE=D.Eb||D.E;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(EE),gl.STATIC_DRAW);buf.nE=EE.length;
  // aristas: la línea aparece cuando nace el artículo que cita (el mayor de los dos años)
  interact();
}
// reacomoda los grupos para llenar un marco apaisado (aspecto ~1.7) dejando aire entre ellos
function repack(L,cl,P){const n=L[0].length,R=L[3].map(r=>r*1.0),gap=46,asp=1.7;const ord=[...Array(n).keys()].sort((a,b)=>R[b]-R[a]);const C=new Array(n);
  const placed=[];for(const k of ord){if(!placed.length){C[k]=[0,0];placed.push(k);continue}
    let best=null;for(let t=0;t<4000&&!best;t++){const ang=t*0.35,rad=8*t/6;const x=Math.cos(ang)*rad*asp,y=Math.sin(ang)*rad;
      if(placed.every(j=>Math.hypot(x-C[j][0],y-C[j][1])>=R[k]+R[j]+gap))best=[x,y]}C[k]=best||[0,0];placed.push(k)}
  for(let i=0;i<cl.length;i++){const k=cl[i];P[2*i]+=C[k][0]-L[1][k];P[2*i+1]+=C[k][1]-L[2][k]}
  for(let k=0;k<n;k++){L[1][k]=C[k][0];L[2][k]=C[k][1]}}
function attr(p,name,b,n){const l=gl.getAttribLocation(p,name);if(l<0)return;gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)}
function resize(){
  const f=$("frame1");dpr=Math.min(devicePixelRatio||1,2);Wd=f.clientWidth;Ht=f.clientHeight;
  cv.width=ov.width=Math.round(Wd*dpr);cv.height=ov.height=Math.round(Ht*dpr);
  if(!S.sel)home(true);else focusSel(true);
}
let EXT1=null;function extent(){if(!S.layout&&D.lay1==="fa2"){if(!EXT1){const xs=[],ys=[];for(let i=0;i<N;i++){xs.push(D.p1[2*i]);ys.push(D.p1[2*i+1])}xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);const q=v=>v[Math.floor(v.length*0.003)],Q=v=>v[Math.floor(v.length*0.997)];EXT1=[q(xs),q(ys),Q(xs),Q(ys)]}return EXT1}const L=S.layout?D.clT:D.clI;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let k=0;k<L[0].length;k++){x0=Math.min(x0,L[1][k]-L[3][k]);x1=Math.max(x1,L[1][k]+L[3][k]);y0=Math.min(y0,L[2][k]-L[3][k]);y1=Math.max(y1,L[2][k]+L[3][k])}return [x0,y0,x1,y1]}
function fitBox(b,inst,padL,padT,padB){const mob=Wd<760;padL=padL==null?(mob?14:Math.min(220,Wd*0.18)):padL;padT=padT==null?(mob?150:70):padT;padB=padB==null?(mob?150:120):padB;
  const aw=Wd-padL-(mob?14:60),ah=Ht-padT-padB;const s=Math.min(aw/(b[2]-b[0]),ah/(b[3]-b[1]));
  cam.tsc=s;cam.ttx=padL+aw/2-(b[0]+b[2])/2*s;cam.tty=padT+ah/2-(b[1]+b[3])/2*s;if(inst){cam.sc=cam.tsc;cam.tx=cam.ttx;cam.ty=cam.tty}cam.anim=1}
function home(inst){const e=extent();fitBox([e[0]-60,e[1]-40,e[2]+60,e[3]+40],inst)}
// tamaños por año
function diam(c){return S.esc==="lin"?2.2*Math.sqrt(c):12*Math.sqrt(Math.log10(1+c))}
function values(){
  const t=S.t,y=Math.max(0,Math.min(T-1,Math.floor(t-Y0))),u=reduce?0:Math.min(1,Math.max(0,t-Y0-y)),y2=Math.min(T-1,y+1);
  const A=cumOf(S.mode),Bp=S.blend<1?cumOf(S.prev):null;
  for(let i=0;i<N;i++){let c=A[i*T+y]*(1-u)+A[i*T+y2]*u;if(Bp){const c2=Bp[i*T+y]*(1-u)+Bp[i*T+y2]*u;c=c*S.blend+c2*(1-S.blend)}cur[i]=c;
    size[i]=diam(c)}
}
let lastT=0,tipN=-1;
function frame(ts){
  const dt=Math.min(0.05,(ts-(lastT||ts))/1000);lastT=ts;
  if(S.play){if(reduce){S.acc=(S.acc||0)+dt;if(S.acc>0.6){S.acc=0;S.t=Math.floor(S.t)+1}}else S.t+=dt*3.6;if(S.t>=2026.99){S.t=2026.99;S.play=false;updPlay()}}
  if(S.blend<1)S.blend=Math.min(1,S.blend+dt*1.4);
  S.mix+=(S.mixT-S.mix)*Math.min(1,dt*4);
  const k=Math.min(1,dt*3.2);cam.sc+=(cam.tsc-cam.sc)*k;cam.tx+=(cam.ttx-cam.tx)*k;cam.ty+=(cam.tty-cam.ty)*k;
  if(window.R3&&R3.activo){requestAnimationFrame(frame);return}   // la vista 3D está al frente: no dibujar el mapa plano
  values();draw();requestAnimationFrame(frame);
}
function draw(){
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0.016,0.02,0.04,1);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  const yr=S.t;
  // líneas
  gl.useProgram(lprog);attr(lprog,"aA",buf.A,2);attr(lprog,"aB",buf.B,2);attr(lprog,"aY",buf.Y,1);
  const U=n=>gl.getUniformLocation(lprog,n);gl.uniform1f(U("uMix"),S.mix);gl.uniform1f(U("uSc"),cam.sc);gl.uniform1f(U("uYear"),yr);gl.uniform2f(U("uT"),cam.tx,cam.ty);gl.uniform2f(U("uV"),Wd,Ht);
  gl.uniform1f(U("uA"),(S.sel||S.inst>=0?0.008:0.02)*(S.mode==="real"?S.blend:1-S.blend));
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.E);if(S.mode==="real"||S.blend<1)gl.drawElements(gl.LINES,buf.nE,gl.UNSIGNED_SHORT,0);
  // puntos
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf.S);gl.bufferSubData(gl.ARRAY_BUFFER,0,size);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf.F);gl.bufferSubData(gl.ARRAY_BUFFER,0,flag);
  for(const [n,b,k] of [["aA",buf.A,2],["aB",buf.B,2],["cA",buf.CA,3],["cB",buf.CB,3],["aY",buf.Y,1],["aS",buf.S,1],["aF",buf.F,1]])attr(prog,n,b,k);
  const V=n=>gl.getUniformLocation(prog,n);gl.uniform1f(V("uMix"),S.mix);gl.uniform1f(V("uSc"),cam.sc);gl.uniform1f(V("uDpr"),dpr);gl.uniform1f(V("uYear"),yr);gl.uniform1f(V("uDim"),0.15);gl.uniform1f(V("uRed"),reduce?1:0);gl.uniform2f(V("uT"),cam.tx,cam.ty);gl.uniform2f(V("uV"),Wd,Ht);
  gl.drawArrays(gl.POINTS,0,N);
  overlay();
}
const pos=i=>{const m=S.mix;return [(D.p1[2*i]*(1-m)+D.p2[2*i]*m)*cam.sc+cam.tx,(D.p1[2*i+1]*(1-m)+D.p2[2*i+1]*m)*cam.sc+cam.ty]};
function surname(i){const a=D.nodes[i][6][0];if(a==null)return "";const nm=D.P[D.pa[a]][0].split(/\s+/);return nm.length>2?nm[nm.length-2]:nm[nm.length-1]}
function overlay(){
  const c=octx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,Wd,Ht);const mob=Wd<760;
  // nombres de grupos
  const L=S.mix<0.5?D.clI:D.clT,al=Math.abs(S.mix-0.5)*2;
  c.textAlign="center";c.textBaseline="middle";c.lineJoin="round";
  if(!(D.lay1==="fa2"&&S.mix<0.5))for(let k=0;k<L[0].length;k++){const x=L[1][k]*cam.sc+cam.tx,y=(L[2][k]-L[3][k])*cam.sc+cam.ty-10;if(x<0||x>Wd||y<0||y>Ht)continue;
    const f=mob?9.5:11.5;c.font="600 "+f+"px system-ui,-apple-system,sans-serif";const nm=L[0][k].toUpperCase();
    c.globalAlpha=al*(S.sel?0.45:0.9);c.strokeStyle="rgba(4,5,10,.9)";c.lineWidth=4;c.strokeText(nm,x,y);c.fillStyle=(S.mix<0.5?COLI:COLT)[k%16];c.fillText(nm,x,y)}
  c.globalAlpha=1;
  // gigantes del año
  if(!S.sel){const idx=[];for(let i=0;i<N;i++)if(cur[i]>=20)idx.push(i);idx.sort((a,b)=>cur[b]-cur[a]);const placed=[];let n=0;const lim=mob?8:25;
    c.font="500 "+(mob?10:11)+"px system-ui,-apple-system,sans-serif";c.textAlign="left";
    for(const i of idx){const zr=diam(cur[i])*cam.sc;if(n>=lim&&zr<26)break;if(n>=lim+40)break;const [x,y]=pos(i);if(x<10||y<20||x>Wd-80||y>Ht-20)continue;if(placed.some(p=>Math.abs(p[0]-x)<110&&Math.abs(p[1]-y)<18))continue;placed.push([x,y]);n++;
      const s=(S.mode==="real"?surname(i)+" "+D.nodes[i][1]:"artículo")+" · "+fmt(cur[i]);const r=size[i]*cam.sc/2+4;
      c.strokeStyle="rgba(4,5,10,.85)";c.lineWidth=3.5;c.strokeText(s,x+r,y);c.fillStyle="#fff";c.fillText(s,x+r,y)}}
  // selección
  if(S.sel){const set=S.sel.works;c.lineWidth=1;
    c.strokeStyle="rgba(77,255,176,.16)";c.beginPath();for(const [a,b] of S.sel.colinks){const p=pos(a),q=pos(b);c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1])}c.stroke();
    c.strokeStyle="rgba(255,210,77,.22)";c.beginPath();for(const [a,b] of S.sel.links){const p=pos(a),q=pos(b);c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1])}c.stroke();
    c.font="600 12px system-ui,-apple-system,sans-serif";c.textAlign="left";
    const top=[...set].sort((a,b)=>D.nodes[b][4]-D.nodes[a][4]).slice(0,3);
    for(const i of top){const [x,y]=pos(i);const t=D.nodes[i][0];const s=(t.length>46?t.slice(0,44)+"…":t);c.strokeStyle="rgba(4,5,10,.9)";c.lineWidth=4;c.strokeText(s,x+10,y-10);c.fillStyle="#ffd6f2";c.fillText(s,x+10,y-10)}}
  leyenda(c,mob);
  // HUD
  const yy=Math.floor(Math.min(S.t,2026));$("year").textContent=yy;
  const lab={real:"Lo que pasó",otra:"Otra historia: misma aptitud, otro azar",ba:"Solo apego: todos iguales, el que tiene recibe más",uni:"Sin apego: todos iguales, nadie recibe por tener"}[S.mode];
  let mx=0;for(let i=0;i<N;i++)if(cur[i]>mx)mx=cur[i];
  const sh=top1(yy);$("yearsub").textContent=lab+" · el 1% más citado concentra el "+(100*sh).toFixed(0)+"% de las citas"+(yy===2026?" · 2026 incompleto":"");
}
// ---------- interacción ----------
function leyenda(c,mob){const vals=S.esc==="lin"?[1,10,100,1000]:[1,10,100,1000];const x0=Wd-(mob?150:200),y0=Ht-(mob?150:118);c.save();c.font="11px system-ui,-apple-system,sans-serif";c.textBaseline="middle";c.textAlign="left";
  c.fillStyle="rgba(4,5,10,.6)";c.fillRect(x0-12,y0-26,(mob?146:196),mob?118:100);c.fillStyle="#cfd6ea";c.fillText(S.esc==="lin"?"Área ∝ citas (escala lineal)":"Área ∝ log(1 + citas)",x0,y0-14);
  let x=x0;for(const v of vals){const d=Math.max(2.4,diam(v)*cam.sc);c.strokeStyle="#cfd6ea";c.lineWidth=1;c.beginPath();c.arc(x+d/2,y0+30-d/2+6,d/2,0,7);c.stroke();c.fillText(fmt(v),x,y0+48);x+=Math.max(d,22)+12;if(x>Wd-14)break}
  c.fillStyle="#8a93ab";c.fillText("tamaño mínimo visible: 2.4 px",x0,y0+64);c.restore()}
let TOP1={};function top1(y){const k=S.mode+":"+y;if(TOP1[k]!=null)return TOP1[k];const A=cumOf(S.mode),yi=Math.max(0,Math.min(T-1,y-Y0)),v=[];for(let i=0;i<N;i++)if(D.nodes[i][1]<=y)v.push(A[i*T+yi]);
  v.sort((a,b)=>b-a);const tot=v.reduce((s,x)=>s+x,0),n=Math.max(1,Math.floor(v.length/100));let s=0;for(let i=0;i<n;i++)s+=v[i];TOP1[k]=tot>0?s/tot:0;return TOP1[k]}
function pick(px,py){let b=-1,bd=1e9;const yr=S.t;for(let i=0;i<N;i++){if(D.nodes[i][1]>yr)continue;const [x,y]=pos(i);const r=Math.max(6,size[i]*cam.sc/2);const d=(x-px)**2+(y-py)**2;if(d<r*r&&d<bd){bd=d;b=i}}return b}
function interact(){
  let drag=null,moved=false,pts=new Map(),pinch=null;
  cv.addEventListener("pointerdown",e=>{pts.set(e.pointerId,[e.offsetX,e.offsetY]);if(e.pointerType==="mouse"||pts.size===2){cv.setPointerCapture(e.pointerId)}drag=[e.offsetX,e.offsetY,cam.tx,cam.ty];moved=false;
    if(pts.size===2){const [a,b]=[...pts.values()];pinch=[Math.hypot(a[0]-b[0],a[1]-b[1]),cam.sc,(a[0]+b[0])/2,(a[1]+b[1])/2,cam.tx,cam.ty]}});
  cv.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId)){return}pts.set(e.pointerId,[e.offsetX,e.offsetY]);
    if(pinch&&pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);const s=Math.max(0.05,pinch[1]*d/pinch[0]);const k=s/pinch[1];
      cam.sc=cam.tsc=s;cam.tx=cam.ttx=pinch[2]-(pinch[2]-pinch[4])*k;cam.ty=cam.tty=pinch[3]-(pinch[3]-pinch[5])*k;moved=true;return}
    if(e.pointerType!=="mouse")return;
    if(drag){const dx=e.offsetX-drag[0],dy=e.offsetY-drag[1];if(Math.abs(dx)+Math.abs(dy)>4){moved=true;cv.classList.add("drag")}
      if(moved){cam.tx=cam.ttx=drag[2]+dx;cam.ty=cam.tty=drag[3]+dy}}});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;cv.classList.remove("drag");if(drag&&!moved)tip(e.offsetX,e.offsetY);drag=null};
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",e=>{pts.delete(e.pointerId);pinch=null;drag=null});
  cv.addEventListener("wheel",e=>{e.preventDefault();const f=Math.exp(-e.deltaY*0.0015),px=e.offsetX,py=e.offsetY;const s=Math.max(0.05,Math.min(cam.sc*f,40));const k=s/cam.sc;
    cam.sc=cam.tsc=s;cam.tx=cam.ttx=px-(px-cam.tx)*k;cam.ty=cam.tty=py-(py-cam.ty)*k},{passive:false});
}
function workLine(i){const nd=D.nodes[i];return "<b>"+esc(nd[0])+"</b><small>"+nd[1]+" · "+esc(nd[2]||"sin revista")+"</small>"}
function tip(px,py){const el=$("tip");const i=pick(px,py);if(i<0){el.style.display="none";return}
  const nd=D.nodes[i];const ps=[...new Set(nd[6].map(a=>D.pa[a]))];
  const au=ps.slice(0,4).map(p=>'<a data-p="'+p+'">'+esc(D.P[p][0])+"</a>").join(", ")+(ps.length>4?" y "+(ps.length-4)+" más":"");
  const g=D.g,tw=g.l[i]>=0?"<br>Sus gemelos tienen entre "+fmt(g.p10[i])+" y "+fmt(g.p90[i])+" citas.":"";
  el.innerHTML=workLine(i)+"<div style='margin-top:6px'>"+fmt(nd[4])+((nd[4])===1?" cita":" citas")+""+(PV(i)>=0?" · percentil justo "+Math.round(100*PV(i))+(pjInfo(i)?" (n = "+fmt(pjInfo(i).n)+")":""):"")+tw+"</div><div style='margin-top:6px'>"+au+"</div>";
  el.style.display="block";const w=el.offsetWidth,h=el.offsetHeight;el.style.left=Math.min(px+14,Wd-w-8)+"px";el.style.top=Math.min(py+14,Ht-h-8)+"px";
  el.querySelectorAll("a[data-p]").forEach(a=>a.onclick=()=>{el.style.display="none";goPersons([+a.dataset.p])});
}
// ---------- interfaz de la Figura 1 ----------
function buildUI(){
  const f=$("frame1");
  const m=document.createElement("div");m.className="mctl";
  m.innerHTML='<div class="modes" id="modes"><button data-m="real" class="on">REAL</button><button data-m="otra">OTRA HISTORIA</button><button data-m="ba">SOLO APEGO</button><button data-m="uni">SIN APEGO</button></div><div class="bar"><button id="play" aria-label="pausa">❚❚</button><input id="sl" type="range" min="1980" max="2026.99" step="0.01" value="1980" aria-label="año"><span id="sly">1980</span></div>';
  f.appendChild(m);
  const tl=document.createElement("div");tl.className="mtools";
  tl.innerHTML='<button class="dchip on" id="lyI">'+(D.lay1==="fa2"?"RED":"POR INSTITUCIÓN")+'</button><button class="dchip" id="lyT">POR TEMA</button><button class="dchip on" id="esL" title="Área proporcional a las citas">LINEAL</button><button class="dchip" id="esG" title="Área proporcional al logaritmo de las citas">LOG</button><select class="dchip" id="fInst" aria-label="Resaltar una institución"><option value="-1">RESALTAR INSTITUCIÓN…</option></select>';
  f.appendChild(tl);
  const cnt=new Array(D.inst.length).fill(0);D.nodes.forEach(nd=>nd[5].forEach(i=>cnt[i]++));
  const ord=D.inst.map((r,i)=>i).filter(i=>cnt[i]>=3).sort((a,b)=>cnt[b]-cnt[a]);
  $("fInst").innerHTML+=ord.map(i=>'<option value="'+i+'">'+esc(D.inst[i][2]?D.inst[i][2]+" · "+D.inst[i][1]:D.inst[i][1]).slice(0,70)+" ("+cnt[i]+")</option>").join("");
  $("fInst").onchange=e=>{S.inst=+e.target.value;applyFlags()};
  $("lyI").onclick=()=>setLayout(0);$("lyT").onclick=()=>setLayout(1);
  const setEsc=e=>{S.esc=e;$("esL").classList.toggle("on",e==="lin");$("esG").classList.toggle("on",e==="log")};$("esL").onclick=()=>setEsc("lin");$("esG").onclick=()=>setEsc("log");
  document.querySelectorAll("#modes button").forEach(b=>b.onclick=()=>setMode(b.dataset.m,true));
  $("play").onclick=()=>{if(!S.play&&S.t>=2026.9)S.t=1980;S.play=!S.play;updPlay()};
  $("sl").oninput=e=>{S.t=+e.target.value;S.play=false;updPlay()};
  setInterval(()=>{$("sl").value=S.t;$("sly").textContent=Math.floor(Math.min(S.t,2026))},120);
  // buscador
  const q=$("q");let tm=0;q.addEventListener("input",()=>{clearTimeout(tm);tm=setTimeout(()=>showRes(q.value),60)});
  q.addEventListener("keydown",e=>{if(e.key==="Enter"){const a=$("res").querySelector(".r1");if(a)a.click()}if(e.key==="Escape"){$("res").innerHTML=""}});
  if($("ver"))$("ver").textContent="Datos con corte al "+fechaLarga(D.meta?.fecha)+" · versión "+(D.meta?.version||"1.0");
  const yrs=D.nodes.map(n=>n[1]).sort((a,b)=>a-b);$("cap1").innerHTML="Cada punto es un trabajo; su área son sus citas. <span class='cap-d'>Red de {{RED}}: "+fmt(N)+" trabajos publicados hasta 2026 (el 99.9% desde "+yrs[Math.floor(N*0.001)]+") con al menos un autor con afiliación {{PAIS_ADJ_F}}. Área proporcional a las citas hasta el año indicado, con escala fija; el área se lee peor que la posición, por eso las cifras exactas están en las figuras 2–6 ("+ref("cleveland")+"). Posición: ForceAtlas2 sobre la red de citas y coautorías; no tiene unidades ("+ref("both")+"). Líneas: esqueleto de la red (filtro de disparidad, α = 0.05; "+ref("serrano")+"). Etiquetas: los 25 trabajos más citados de cada año. <i>Real</i> muestra lo que pasó; <i>Otra historia</i> repite la historia con la misma aptitud estimada y otro azar; <i>Solo apego</i> hace iguales a todos y deja actuar solo al apego preferencial ("+ref("ba")+"); <i>Sin apego</i> los hace iguales y sin apego. Datos: OpenAlex.</span>";
}
function fechaCorta(s){const d=s?new Date(s+"T12:00:00"):new Date();return d.toLocaleDateString("es-MX",{day:"numeric",month:"short",year:"numeric"}).replace(/\./g,"")}
function fechaLarga(s){const d=s?new Date(s+"T12:00:00"):new Date();return d.toLocaleDateString("es-MX",{day:"numeric",month:"long",year:"numeric"})}
function updPlay(){$("play").textContent=S.play?"❚❚":"▶"}
function setLayout(l){S.layout=l;S.mixT=l;$("lyI").classList.toggle("on",!l);$("lyT").classList.toggle("on",!!l);if(S.sel)setTimeout(()=>focusSel(),50);else home()}
function setMode(m,replay){if(m===S.mode&&!replay)return;S.prev=S.mode;S.mode=m;S.blend=0;
  document.querySelectorAll("#modes button,.fig3 .modes button").forEach(b=>b.classList.toggle("on",b.dataset.m===m));
  if(replay){S.t=1980;S.play=true;updPlay()}}
function repetir(){S.seed++;for(const k of ["otra","ba","uni"])delete S.cache[k];if(S.mode==="real")S.mode="otra";S.prev="real";S.blend=0;setMode(S.mode,true);drawFig3()}
function applyFlags(){flag.fill(0);
  if(S.sel){flag.fill(1);for(const i of S.sel.cites)flag[i]=4;for(const i of S.sel.co)flag[i]=3;for(const i of S.sel.works)flag[i]=2}
  else if(S.inst>=0){flag.fill(1);for(let i=0;i<N;i++)if(D.nodes[i][5].includes(S.inst))flag[i]=0;
    const b=[1e9,1e9,-1e9,-1e9];let n=0;for(let i=0;i<N;i++)if(!flag[i]){n++;const m=S.mix,x=D.p1[2*i]*(1-m)+D.p2[2*i]*m,y=D.p1[2*i+1]*(1-m)+D.p2[2*i+1]*m;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}
    if(n)fitBox([b[0]-40,b[1]-40,b[2]+40,b[3]+40])}
  else home()}
// ---------- búsqueda ----------
function personLine(p){const P=D.P[p];const ins=P[5].map(i=>D.inst[i][2]||D.inst[i][1]).slice(0,2).join(" · ");const w=Buscador.topWork(BUS,p);
  const t=w>=0?D.nodes[w][0]:"";return {ins,top:t.length>70?t.slice(0,68)+"…":t,n:P[7],c:w>=0?D.nodes[w][4]:0}}
function showRes(v){const el=$("res");if(!v.trim()){el.innerHTML="";return}
  const r=Buscador.search(BUS,v,10);let h="";
  if(r.personas.length){
    const keys=new Map();r.personas.forEach(x=>{const k=Buscador.nrm(D.P[x.p][0]);keys.set(k,(keys.get(k)||0)+1)});
    const homon=[...keys.values()].some(c=>c>1);
    h+=r.personas.map(x=>{const L=personLine(x.p);const P=D.P[x.p];
      return '<div class="r1" data-p="'+x.p+'">'+(homon?'<input type="checkbox" data-c="'+x.p+'" aria-label="combinar">':"")+'<div><span class="nm">'+esc(P[0])+(P[2]?' <small style="display:inline">· ORCID</small>':"")+'</span> <span class="vbs" data-vt="p" data-vx="'+x.p+'"></span><small>'+esc(L.ins||"institución no registrada")+" · "+L.n+(L.n===1?" trabajo":" trabajos")+(L.top?" · «"+esc(L.top)+"» ("+fmt(L.c)+((L.c)===1?" cita":" citas")+")":"")+"</small></div></div>"}).join("");
    if(homon)h+='<div class="rnote">Hay nombres repetidos. Si varios perfiles son tuyos, márcalos y <a id="comb" class="lnk2">combínalos</a>.</div>';
  }
  if(r.obras&&r.obras.length)h+='<div class="rnote">Artículos:</div>'+r.obras.map(n=>'<div class="r1" data-w="'+n+'"><div><span class="nm">'+esc(D.nodes[n][0].slice(0,90))+'</span> <span class="vbs" data-vt="t" data-vx="'+n+'"></span><small>'+D.nodes[n][1]+" · "+esc(D.nodes[n][2]||"")+" · "+fmt(D.nodes[n][4])+((D.nodes[n][4])===1?" cita":" citas")+"</small></div></div>").join("");
  if(!r.personas.length&&!(r.obras||[]).length){const sg=Buscador.suggest(BUS,v);
    h='<div class="rnote"><b>Sin resultados.</b> '+(sg.length?"¿Quisiste decir "+sg.map(p=>'<a data-s="'+p+'" class="lnk2">'+esc(D.P[p][0])+"</a>").join(", ")+"? ":"")+
      "Quizá tu trabajo no está en OpenAlex, no figura como {{CAMPO_CORTO}} o no tiene afiliación {{PAIS_ADJ_F}}. Corrígelo en <a href='https://openalex.org' target='_blank' rel='noopener' class='lnk2'>OpenAlex</a> o <a href='https://orcid.org' target='_blank' rel='noopener' class='lnk2'>ORCID</a>; entra en la siguiente actualización.</div>"}
  el.innerHTML=h;if(window.VIVO)VIVO.insignias(el);
  el.querySelectorAll(".r1[data-p]").forEach(d=>d.onclick=e=>{if(e.target.tagName==="INPUT")return;goPersons([+d.dataset.p])});
  el.querySelectorAll(".r1[data-w]").forEach(d=>d.onclick=()=>{const n=+d.dataset.w;const ps=[...new Set(D.nodes[n][6].map(a=>D.pa[a]))];if(ps.length===1)goPersons(ps);else{$("q").value=D.nodes[n][9];showRes(D.nodes[n][8]?D.nodes[n][8]:D.nodes[n][9])}});
  el.querySelectorAll("a[data-s]").forEach(a=>a.onclick=()=>goPersons([+a.dataset.s]));
  const cb=$("comb");if(cb)cb.onclick=()=>{const ps=[...el.querySelectorAll("input[data-c]:checked")].map(x=>+x.dataset.c);if(ps.length)goPersons(ps)};
}
function idsOf(ps){return ps.flatMap(p=>D.P[p][1].map(a=>D.auth[a][0]))}
function goPersons(ps){const ids=[...new Set(ps.map(p=>D.auth[D.P[p][1][0]][0]))];const u=new URL(location.href);u.searchParams.delete("autor");u.hash="/a/"+ids.join(",");history.pushState(null,"",u);route()}
function route(){
  const u=new URL(location.href);let ids=u.searchParams.get("autor")||u.searchParams.get("a");
  const hm=location.hash.match(/#\/?(?:autor|a)\/([A-Za-z0-9~,]+)/);if(!ids&&hm)ids=hm[1];
  const pm=location.pathname.match(/\/a\/([A-Za-z0-9~,]+)\/?$/);if(!ids&&pm)ids=pm[1];
  const om=(location.hash.match(/#\/?orcid\/([0-9X-]{19})/i)||location.pathname.match(/\/orcid\/([0-9X-]{19})/i));
  if(!ids&&om){const p=BUS.byO.get(om[1].toUpperCase());if(p!=null)ids=D.auth[D.P[p][1][0]][0]}
  if(!ids){if(S.sel){S.sel=null;$("yo").hidden=true;if($("mini"))$("mini").hidden=true;applyFlags()}return}
  const ps=[...new Set(ids.split(",").map(a=>BUS.byA.get(a.toUpperCase())).filter(x=>x!=null))];
  if(!ps.length){$("yo").hidden=false;$("yo").innerHTML="<p>No hay perfil <b>"+esc(ids)+"</b> en esta versión. Usa el buscador.</p>";return}
  select(ps);
}
// ---------- selección de autor ----------
function select(ps){
  if(!LISTO){const y=$("yo");y.hidden=false;y.innerHTML='<p class="small" role="status">Cargando tu perfil…</p>';cuandoListo(()=>route());return}
  const works=new Set();for(const p of ps)for(const n of PW[p])works.add(n);
  const mine=new Set();for(const p of ps)for(const a of D.P[p][1])mine.add(a);
  const coP=new Map();for(const n of works)for(const a of D.nodes[n][6]){const p=D.pa[a];if(!ps.includes(p))coP.set(p,(coP.get(p)||0)+1)}
  const co=new Set();for(const p of coP.keys())for(const n of PW[p])if(!works.has(n))co.add(n);
  const cites=new Set(),citedBy=new Map(),citesTo=new Map(),links=[];
  for(let k=0;k<D.E.length;k+=2){const a=D.E[k],b=D.E[k+1];
    if(works.has(b)&&!works.has(a)){cites.add(a);links.push([a,b]);for(const x of D.nodes[a][6]){const p=D.pa[x];if(!ps.includes(p))citedBy.set(p,(citedBy.get(p)||0)+1)}}
    if(works.has(a)&&!works.has(b)){cites.add(b);links.push([a,b]);for(const x of D.nodes[b][6]){const p=D.pa[x];if(!ps.includes(p))citesTo.set(p,(citesTo.get(p)||0)+1)}}}
  const colinks=[];for(const n of works)for(const a of D.nodes[n][6]){const p=D.pa[a];if(!ps.includes(p))for(const m of PW[p])if(!works.has(m)&&colinks.length<500)colinks.push([n,m])}
  // vecinos en el espacio
  const near=new Map();for(const n of works)for(let j=0;j<8;j++){const m=D.kn[n*8+j];if(works.has(m))continue;for(const a of D.nodes[m][6]){const p=D.pa[a];if(!ps.includes(p)&&!coP.has(p))near.set(p,(near.get(p)||0)+1)}}
  S.sel={ps,works,co,cites,links:links.slice(0,900),colinks,coP,citedBy,citesTo,near};
  S.t=2026.99;S.play=false;updPlay();if(S.mode!=="real"){setMode("real")}
  applyFlags();focusSel();renderYo();
  if(window.R3&&R3.listo)R3.select(S.sel);
  $("tip").style.display="none";$("res").innerHTML="";
}
function focusSel(inst){if(!S.sel)return;const b=[1e9,1e9,-1e9,-1e9],m=S.mix;
  for(const i of S.sel.works){const x=D.p1[2*i]*(1-S.mixT)+D.p2[2*i]*S.mixT,y=D.p1[2*i+1]*(1-S.mixT)+D.p2[2*i+1]*S.mixT;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}
  const w=Math.max(160,b[2]-b[0]),h=Math.max(160,b[3]-b[1]);const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
  fitBox([cx-w/2-60,cy-h/2-60,cx+w/2+60,cy+h/2+60],inst,Wd<760?14:Math.min(470,Wd*0.36),Wd<760?170:80,Wd<760?150:110)}
// ---------- gráficas (estilo de figura de artículo) ----------
function canvas2d(el,h){const w=el.clientWidth||600;h=h||el.clientHeight||300;const d=Math.min(devicePixelRatio||1,2);el.width=w*d;el.height=h*d;const c=el.getContext("2d");c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);return [c,w,h]}
function logPlot(el,o){const r=logPlot0(el,o);if(o.notes){const c=el.getContext("2d");c.save();c.font="12px system-ui,-apple-system,sans-serif";c.fillStyle="#1c1d21";c.textAlign="right";c.textBaseline="top";const w=el.clientWidth;o.notes.forEach((t,i)=>c.fillText(t,w-20,20+i*16));c.restore()}return r}
function logPlot0(el,o){
  const [c,w,h]=canvas2d(el);const L=56,R=14,Tp=14,B=42,pw=w-L-R,ph=h-Tp-B;
  const lx=v=>Math.log10(v),X=v=>L+(lx(v)-lx(o.x0))/(lx(o.x1)-lx(o.x0))*pw,Y=v=>Tp+(1-(lx(v)-lx(o.y0))/(lx(o.y1)-lx(o.y0)))*ph;
  c.font="11px system-ui,-apple-system,sans-serif";c.fillStyle="#555";c.strokeStyle="#ece9e0";c.lineWidth=1;
  for(let e=Math.ceil(lx(o.y0));e<=lx(o.y1);e++){const y=Y(10**e);c.beginPath();c.moveTo(L,y);c.lineTo(L+pw,y);c.stroke();c.textAlign="right";c.textBaseline="middle";c.fillText(o.yf?o.yf(10**e):fmtE(10**e),L-6,y)}
  for(let e=Math.ceil(lx(o.x0));e<=lx(o.x1);e++){const x=X(10**e);c.beginPath();c.moveTo(x,Tp);c.lineTo(x,Tp+ph);c.stroke();c.textAlign="center";c.textBaseline="top";c.fillText(o.xf?o.xf(10**e):fmtE(10**e),x,Tp+ph+5)}
  c.strokeStyle="#333";c.beginPath();c.moveTo(L,Tp);c.lineTo(L,Tp+ph);c.lineTo(L+pw,Tp+ph);c.stroke();
  c.fillStyle="#333";c.textAlign="center";c.fillText(o.xl||"",L+pw/2,Tp+ph+22);
  c.save();c.translate(13,Tp+ph/2);c.rotate(-Math.PI/2);c.textBaseline="middle";c.fillText(o.yl||"",0,0);c.restore();
  c.save();c.beginPath();c.rect(L,Tp,pw,ph);c.clip();
  if(o.shade){c.fillStyle="#f1eee6";c.fillRect(X(o.shade[0]),Tp,X(o.shade[1])-X(o.shade[0]),ph);c.fillStyle="#777";c.font="italic 11px system-ui,-apple-system,sans-serif";c.textAlign="left";c.textBaseline="bottom";c.fillText(o.shadeL||"",X(o.shade[0])+6,Tp+ph-6)}
  for(const s of o.series){c.strokeStyle=s.color;c.fillStyle=s.color;c.lineWidth=s.width||2;c.setLineDash(s.dash||[]);c.globalAlpha=s.alpha||1;
    if(s.band){c.beginPath();s.band.forEach((p,i)=>{const x=X(p[0]),y=Y(p[1]);i?c.lineTo(x,y):c.moveTo(x,y)});for(let i=s.band.length-1;i>=0;i--){const p=s.band[i];c.lineTo(X(p[0]),Y(p[2]))}c.closePath();c.fill()}
    else if(s.dots){for(const p of s.pts){c.beginPath();c.arc(X(p[0]),Y(p[1]),p[2]||3,0,7);c.fill()}}
    else{c.beginPath();s.pts.forEach((p,i)=>{const x=X(p[0]),y=Y(p[1]);i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()}
    c.globalAlpha=1;c.setLineDash([])}
  c.restore();
  for(const m of o.marks||[]){const x=X(m.x),y=Y(m.y);c.fillStyle="#0066cc";c.strokeStyle="#fff";c.lineWidth=2;c.beginPath();c.arc(x,y,6,0,7);c.fill();c.stroke();
    c.font="600 12px system-ui,-apple-system,sans-serif";c.textAlign=x>L+pw*0.6?"right":"left";c.textBaseline="bottom";c.fillStyle="#0066cc";c.fillText(m.label,x+(c.textAlign==="left"?9:-9),y-6)}
  if(o.legend){let lx0=L+10,ly=o.legendPos==="bl"?Tp+ph-12-17*(o.legend.length-1):Tp+10;c.font="12px system-ui,-apple-system,sans-serif";c.textBaseline="middle";c.textAlign="left";for(const s of o.legend){c.fillStyle=s.color;c.fillRect(lx0,ly-1.5,16,3);c.fillStyle="#333";c.fillText(s.label,lx0+22,ly);ly+=17}}
}
function fmtE(v){return v>=1000?(v/1000)+"k":v>=1?String(v):v>=0.01?String(+v.toFixed(2)):v.toExponential(0)}
function ccdf(vals){const a=vals.filter(v=>v>=1).sort((x,y)=>x-y),n=vals.length,pts=[];for(let i=0;i<a.length;i++){if(i&&a[i]===a[i-1])continue;pts.push([a[i],(a.length-i)/n])}return pts}
function finals(cum){const v=new Float64Array(N);for(let i=0;i<N;i++)v[i]=cum[i*T+T-1];return v}
function conc(v){const a=Array.from(v).sort((x,y)=>y-x),s=a.reduce((x,y)=>x+y,0),n=a.length;let t1=0;for(let i=0;i<Math.ceil(n*0.01);i++)t1+=a[i];
  let g=0;const b=a.slice().reverse();let cs=0;for(let i=0;i<n;i++){cs+=b[i];g+=cs}const gini=1-2*g/(n*s)+1/n;return {top1:t1/s,gini,max:a[0],cero:a.filter(x=>x<1).length/n}}
// ---------- Figura 2: el kernel ----------
function drawKernel(el,mark){const K=D.modelo_kernel;const pts=K.kernel_puntos.filter(p=>p[2]>=30);
  const ymin=Math.min(...pts.map(p=>p[1]))*0.6,ymax=Math.max(...pts.map(p=>p[1]))*1.6;
  const b=K.beta_pooled;const ref=(beta)=>{let sw=0,sl=0;for(const p of pts){const w=Math.log10(p[2]);sw+=w;sl+=w*(Math.log(p[1])-beta*Math.log(p[0]+1))}const c0=Math.exp(sl/sw);const xs=[0.8,pts[pts.length-1][0]*1.5];return xs.map(x=>[x,c0*Math.pow(x+1,beta)])};
  const ser=[{pts:ref(0),color:"#c58b2a",dash:[3,4],width:1.5},{pts:ref(1),color:"#1f5fa8",dash:[7,5],width:1.5},{pts:ref(b),color:"#1c1d21",width:1.5,alpha:.6},
    {dots:true,color:"#0066cc",pts:pts.map(p=>[p[0],p[1],2+Math.log10(p[2])])}];
  logPlot(el,{x0:0.8,x1:pts[pts.length-1][0]*1.5,y0:ymin,y1:ymax,xl:"citas acumuladas al inicio del año, k",yl:"citas nuevas (relativas), Π(k)",series:ser,
    legend:[{color:"#0066cc",label:"datos ({{PAIS}}, efectos de edad y año)"},{color:"#1c1d21",label:"ajuste: β = "+b.toFixed(2)},{color:"#1f5fa8",label:"Barabási–Albert: β = 1"},{color:"#c58b2a",label:"sin apego: β = 0"}],marks:mark?[mark]:[]})}
function kernelAt(k){const P=D.modelo_kernel.kernel_puntos;let best=P[0];for(const p of P)if(Math.abs(Math.log(p[0])-Math.log(Math.max(k,1)))<Math.abs(Math.log(best[0])-Math.log(Math.max(k,1))))best=p;return best}
// ---------- Figura 3: repetir la historia (solo apego / sin apego) ----------
function drawFig3(){const el=$("f3");if(!el)return;const R=finals(realCum),O=finals(cumOf("otra")),Bv=finals(cumOf("ba")),U=finals(cumOf("uni"));
  const ser=[{pts:ccdf(U),color:"#ff9a3d",width:2.2},{pts:ccdf(Bv),color:"#1aa6c4",width:2.2},{pts:ccdf(O),color:"#8a5cd6",width:2.2},{pts:ccdf(R),color:"#1c1d21",width:2.6}];
  const mx=Math.max(...[R,O,Bv,U].map(v=>Math.max(...v)));
  logPlot(el,{x0:1,x1:mx*1.4,y0:1/N*0.8,y1:1,xl:"citas, c",yl:"proporción con al menos c citas",yf:v=>v>=0.01?pc(v):(100*v).toFixed(v<0.001?2:1)+"%",series:ser,
    legendPos:"bl",legend:[{color:"#1c1d21",label:"real"},{color:"#8a5cd6",label:"otra historia"},{color:"#1aa6c4",label:"solo apego (todos iguales, β = 1)"},{color:"#ff9a3d",label:"sin apego (todos iguales, β = 0)"}]});
  const rows=[["Real",conc(R)],["Otra historia",conc(O)],["Solo apego",conc(Bv)],["Sin apego",conc(U)]];
  $("t3").innerHTML="<thead><tr><th></th><th>Citas del 1% más citado</th><th>Gini</th><th>Máximo</th><th>Sin citas</th></tr></thead><tbody>"+rows.map(([n,c])=>"<tr><td>"+n+"</td><td>"+pc(c.top1)+"</td><td>"+c.gini.toFixed(2)+"</td><td>"+fmt(c.max)+"</td><td>"+pc(c.cero)+"</td></tr>").join("")+"</tbody>";
  $("seedl").textContent="Historia alternativa nº "+S.seed+". Cada vez que repites, cambia el azar; las reglas no.";}
// ---------- tu lugar en la red ----------
let TOTS=null;
function personTotals(){if(TOTS)return TOTS;const t=new Float64Array(D.P.length);for(let p=0;p<D.P.length;p++){let s=0;for(const n of PW[p])s+=D.nodes[n][4];t[p]=s}const sorted=Array.from(t).sort((a,b)=>a-b);TOTS={t,sorted};return TOTS}
function pctBelow(sorted,v){let lo=0,hi=sorted.length;while(lo<hi){const m=(lo+hi)>>1;if(sorted[m]<v)lo=m+1;else hi=m}return lo/sorted.length}
function hindex(cs){const a=cs.slice().sort((x,y)=>y-x);let h=0;while(h<a.length&&a[h]>=h+1)h++;return h}
function median(a){if(!a.length)return NaN;const b=a.slice().sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2}
function groupStats(ws){const wp=ws.map(n=>PV(n)).filter(v=>v>=0);return {n:ws.length,med:median(wp),top10:wp.length?wp.filter(v=>v>=0.9).length/wp.length:NaN,nwp:wp.length}}
let MXST=null,INSTST={};
function mxStats(){if(!MXST)MXST=groupStats(D.nodes.map((_,i)=>i));return MXST}
function instStats(i){if(!INSTST[i]){const ws=[];D.nodes.forEach((nd,n)=>{if(nd[5].includes(i))ws.push(n)});INSTST[i]=groupStats(ws)}return INSTST[i]}
function twinCase(i){const p=D.g.pct[i];return p<0.35?"debajo":p>0.65?"arriba":"cerca"}
function twinText(i){const k=twinCase(i),V=TEXTOS[k];return V[i%V.length].replace("{g10}",fmt(D.g.p10[i])).replace("{g90}",fmt(D.g.p90[i])).replace("{c}",fmt(D.nodes[i][4]))}
// 100 historias para las obras de la persona (modelo de aptitud + apego, calendario real)
function fan(works,H){H=H||100;const r=mulberry(works.length*131+works[0]);const y0=Math.min(...works.map(n=>born[n]));const tot=[];
  for(let h=0;h<H;h++){const row=new Float64Array(T);for(const n of works){const eta=gamma(D.m.ap[n],r)/D.m.bp[n];let k=0;
      for(let y=born[n];y<T;y++){const a=y-born[n];const lam=eta*AY[y]*GAGE[Math.min(a,GAGE.length-1)]*Math.pow(k+1,BETA);k+=poisson(lam,r);row[y]+=k}}tot.push(row)}
  const out=[];for(let y=y0;y<T;y++){const v=tot.map(r=>r[y]).sort((a,b)=>a-b);out.push([Y0+y,v[Math.floor(H*0.1)],v[Math.floor(H*0.5)],v[Math.floor(H*0.9)]])}
  const real=[];for(let y=y0;y<T;y++){let s=0;for(const n of works)s+=realCum[n*T+y];real.push([Y0+y,s])}
  const fin=tot.map(r=>r[T-1]).sort((a,b)=>a-b);return {out,real,fin}}
function drawFan(el,F,small){const [c,w,h]=canvas2d(el);const L=52,R=12,Tp=12,B=34,pw=w-L-R,ph=h-Tp-B;
  const x0=F.out[0][0],x1=2026,ymax=Math.max(1,...F.out.map(p=>p[3]),...F.real.map(p=>p[1]))*1.1;
  const X=x=>L+(x-x0)/Math.max(1,x1-x0)*pw,Y=v=>Tp+ph-v/ymax*ph;
  c.font="11px system-ui,-apple-system,sans-serif";c.strokeStyle="#ece9e0";c.fillStyle="#555";
  const st=niceStep(ymax);for(let v=0;v<=ymax;v+=st){const y=Y(v);c.beginPath();c.moveTo(L,y);c.lineTo(L+pw,y);c.stroke();c.textAlign="right";c.textBaseline="middle";c.fillText(fmt(v),L-6,y)}
  const ys=Math.max(1,Math.round((x1-x0)/6));for(let x=x0;x<=x1;x+=ys){c.textAlign="center";c.textBaseline="top";c.fillText(x,X(x),Tp+ph+5)}
  c.strokeStyle="#333";c.beginPath();c.moveTo(L,Tp);c.lineTo(L,Tp+ph);c.lineTo(L+pw,Tp+ph);c.stroke();
  c.fillStyle="rgba(31,95,168,.18)";c.beginPath();F.out.forEach((p,i)=>{i?c.lineTo(X(p[0]),Y(p[3])):c.moveTo(X(p[0]),Y(p[3]))});for(let i=F.out.length-1;i>=0;i--)c.lineTo(X(F.out[i][0]),Y(F.out[i][1]));c.fill();
  c.strokeStyle="#1f5fa8";c.setLineDash([5,4]);c.lineWidth=1.5;c.beginPath();F.out.forEach((p,i)=>{i?c.lineTo(X(p[0]),Y(p[2])):c.moveTo(X(p[0]),Y(p[2]))});c.stroke();c.setLineDash([]);
  c.strokeStyle="#0066cc";c.lineWidth=2.6;c.beginPath();F.real.forEach((p,i)=>{i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1]))});c.stroke();
  if(!small){c.font="12px system-ui,-apple-system,sans-serif";c.textAlign="left";c.textBaseline="middle";c.fillStyle="#0066cc";c.fillRect(L+10,Tp+10,16,3);c.fillStyle="#333";c.fillText("lo que pasó",L+32,Tp+11);
    c.fillStyle="rgba(31,95,168,.35)";c.fillRect(L+10,Tp+24,16,8);c.fillStyle="#333";c.fillText("80% central de 100 historias",L+32,Tp+28)}}
function niceStep(m){const e=Math.pow(10,Math.floor(Math.log10(m/4)));for(const k of [1,2,5,10])if(m/(k*e)<=6)return k*e;return 10*e}
const NIVEL=["misma revista, mismo año, mismo número de autores (1, 2, 3 o 4+) y mismo rango de referencias (0, 1–9, 10–24, 25–49 o 50+)","misma revista, mismo bienio y mismo tipo de documento","revistas del mismo cuartil de impacto, mismo año, mismo tema, mismo número de autores, mismo idioma y mismo tipo de documento","revistas del mismo cuartil de impacto, mismo bienio, mismo subcampo, mismo idioma, mismo tipo de documento y mismo rango de referencias","revistas del mismo cuartil de impacto, mismo trienio, mismo subcampo y mismo tipo de documento"];
function twinBlock(n){const lo=Math.log10(1+D.g.p10[n]),hi=Math.log10(1+D.g.p90[n]),md=Math.log10(1+D.g.p50[n]),me_=Math.log10(1+D.nodes[n][4]);const mxl=Math.max(hi,me_)*1.1+0.3;
  const X=v=>(100*v/mxl).toFixed(1)+"%";const nd=D.nodes[n];
  return '<div class="twin"><div class="t">'+(nd[8]?'<a href="https://doi.org/'+esc(nd[8])+'" target="_blank" rel="noopener">':"")+esc(trunc(nd[0],130))+(nd[8]?"</a>":"")+' <span class="small">('+nd[1]+(nd[2]?" · "+esc(trunc(nd[2],50)):"")+')</span></div>'+
   (D.g.l[n]>=0?'<div class="tb"><div class="rg" style="left:'+X(lo)+';width:calc('+X(hi)+' - '+X(lo)+')"></div><div class="md" style="left:'+X(md)+'"></div><div class="mk" style="left:'+X(me_)+'"></div></div><div class="tbl"><span>gemelos: '+fmt(D.g.p10[n])+'–'+fmt(D.g.p90[n])+' (mediana '+fmt(D.g.p50[n])+'; n = '+fmt(D.g.n[n])+')</span><span>tuyo: '+fmt(nd[4])+'</span></div><div class="s">'+esc(twinText(n))+'</div><details class="nt"><summary>Cómo se compara</summary><p>Gemelos: '+NIVEL[D.g.l[n]]+'. '+esc(pjText(n))+' <button class="lnk" data-rep="'+n+'">Reportar</button></p></details>'
   :'<div class="s">'+fmt(nd[4])+((nd[4])===1?' cita':' citas')+'. Sin al menos 10 gemelos no hay comparación.</div><div class="mth">'+esc(pjText(n))+' <button class="lnk" data-rep="'+n+'">Reportar</button></div>')+'</div>'}
function sparkline(el,works){const [c,w,h]=canvas2d(el);const y0=Math.min(...works.map(n=>born[n]));const inc=[];for(let y=y0;y<T;y++){let s=0;for(const n of works)s+=realCum[n*T+y]-(y>0?realCum[n*T+y-1]:0);inc.push(s)}
  const L=40,B=24,Tp=10,pw=w-L-10,ph=h-B-Tp,mx=Math.max(1,...inc),bw=pw/inc.length;c.font="11px system-ui,-apple-system,sans-serif";c.fillStyle="#555";
  const st=niceStep(mx);c.strokeStyle="#ece9e0";for(let v=0;v<=mx;v+=st){const y=Tp+ph-v/mx*ph;c.beginPath();c.moveTo(L,y);c.lineTo(L+pw,y);c.stroke();c.textAlign="right";c.textBaseline="middle";c.fillText(fmt(v),L-5,y)}
  inc.forEach((v,k)=>{c.fillStyle=Y0+y0+k===2026?"#d9a7b1":"#0066cc";const bh=v/mx*ph;c.fillRect(L+k*bw+0.5,Tp+ph-bh,Math.max(1,bw-1),bh)});
  c.fillStyle="#555";c.textAlign="center";c.textBaseline="top";const step=Math.max(1,Math.round(inc.length/6));for(let k=0;k<inc.length;k+=step)c.fillText(Y0+y0+k,L+k*bw+bw/2,Tp+ph+5);
  return inc}
function renderYo(){
  const s=S.sel,ps=s.ps,el=$("yo");el.hidden=false;
  const P0=D.P[ps[0]];const works=[...s.works].sort((a,b)=>D.nodes[b][4]-D.nodes[a][4]);
  const cs=works.map(n=>D.nodes[n][4]),tot=cs.reduce((a,b)=>a+b,0),h=hindex(cs),y0=Math.min(...works.map(n=>D.nodes[n][1]));
  const insts=[...new Set(ps.flatMap(p=>D.P[p][5]))];const mainI=insts[0];
  const instName=insts.slice(0,2).map(i=>instES(D.inst[i][1])).join(" · ")||"Institución no registrada en OpenAlex";
  const wpBest=Math.max(...works.map(n=>PV(n)));const best=works.find(n=>PV(n)===wpBest);
  const TT=personTotals();const pr=pctBelow(TT.sorted,tot);const nPers=TT.sorted.length;
  const top=works[0];const head=hdText(ps[0],"tu"),headM=hdMeta(ps[0]);
  const F=fan(works,100);const finReal=F.real[F.real.length-1][1];const below=F.fin.filter(v=>v<finReal).length;
  const mx=mxStats(),is=mainI!=null?instStats(mainI):null,me=groupStats(works);
  const kn=kernelAt(D.nodes[top][4]),k1=kernelAt(1);
  const early=D.m.early[top];const coh=[];for(let i=0;i<N;i++)if(D.nodes[i][1]===D.nodes[top][1])coh.push(D.m.early[i]);const ep=pctBelow(coh.sort((a,b)=>a-b),early);
  const merged=ps.flatMap(p=>D.P[p][1]).length>1;
  // mismo nombre o el mismo con las palabras en otro orden («Venegas-Martínez Francisco» y «Francisco Venegas-Martínez»): OpenAlex a veces parte a una persona
  if(!BUS.sk){BUS.sk=new Map();D.P.forEach((r,p)=>{const k=Buscador.nrm(r[0]).split(" ").filter(Boolean).sort().join(" ");if(!BUS.sk.has(k))BUS.sk.set(k,[]);BUS.sk.get(k).push(p)})}
  const sameName=[...new Set([...(BUS.nameKey.get(Buscador.nrm(P0[0]))||[]),...(BUS.sk.get(Buscador.nrm(P0[0]).split(" ").filter(Boolean).sort().join(" "))||[])])].filter(p=>!ps.includes(p)).sort((a,b)=>BUS.pw[b].length-BUS.pw[a].length);
  const dupHTML=sameName.length?'<p class="small dupx">¿También eres tú? '+sameName.slice(0,3).map(q=>'<a data-p="'+q+'">'+esc(D.P[q][0])+'</a> ('+BUS.pw[q].length+(BUS.pw[q].length===1?" trabajo":" trabajos")+')').join(", ")+' · <button class="lnk" id="dupJ">Ver juntos</button></p>':"";
  const lst=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([p,c])=>'<a data-p="'+p+'">'+esc(D.P[p][0])+"</a>").join(", ")||"—";
  const nameList=ps.map(p=>D.P[p][0]).filter((v,i,a)=>a.indexOf(v)===i).join(" / ");
  const ids=[...new Set(ps.map(p=>D.auth[D.P[p][1][0]][0]))];
  const tw=works.slice(0,6).map(twinBlock).join(""),tw2=works.slice(6).map(twinBlock).join("");
  const vt=(D.rigor||{}).ventaja_temprana||{};
  const twW=works.filter(n=>D.g.l[n]>=0),tw0=twW.length?twW.reduce((a,b)=>D.nodes[b][4]>D.nodes[a][4]?b:a):-1;
  const byYear=works.slice().sort((a,b)=>D.nodes[a][1]-D.nodes[b][1]||a-b),posTop=byYear.indexOf(top)+1;
  const INS=[];
  if(tw0>=0){const nd=D.nodes[tw0],g=D.g;INS.push({k:"Frente a sus gemelos",t:"«"+trunc(nd[0],64)+"»: "+fmt(nd[4])+((nd[4])===1?" cita":" citas")+"; sus gemelos, "+fmt(g.p10[tw0])+"–"+fmt(g.p90[tw0])+". Supera al "+Math.round(100*g.pct[tw0])+"% de ellos.",n:"Rango p10–p90 de n = "+fmt(g.n[tw0])+" gemelos del mismo nivel (revista o cuartil, año, tema, equipo). OpenAlex."})}
  const nTr=works.length+(works.length===1?" trabajo":" trabajos");
  if(tot>0)INS.push({k:"Otras historias",t:"Con la aptitud estimada de tus trabajos y otro reparto, tus citas quedaron por encima de "+below+" de 100 historias.",n:"100 simulaciones del modelo Poisson–Gamma con apego (β = "+D.modelo_aptitud.beta_modelo.toFixed(2)+"); n = "+nTr+" del mapa. OpenAlex."});
  const per=ep>=0.9&&vt.P!=null;   // la persistencia solo se dice a quien arrancó en el 10 % superior
  if(early>0)INS.push({k:"Arranque",t:"Tu trabajo más citado recibió "+fmt(early)+(early===1?" cita":" citas")+" en sus tres primeros años, más que el "+Math.floor(100*ep)+"% de los "+fmt(coh.length)+" de "+D.nodes[top][1]+"."+(per?" Quien arranca arriba suele seguir arriba: "+pc(vt.P)+" "+cip(vt.IC95||[0,0],0)+" del 10% superior a los tres años sigue ahí.":""),n:"Citas de los años 0–2 contra los trabajos mexicanos del mismo año"+(per?"; persistencia: n = "+fmt(vt.n_top10_temprano||0)+", IC 95% de Wilson":"")+". OpenAlex."});
  else{const z=coh.filter(v=>v===0).length;INS.push({k:"Arranque",t:"Tu trabajo más citado no recibió citas en sus tres primeros años, como el "+Math.round(100*z/coh.length)+"% de los "+fmt(coh.length)+" trabajos mexicanos de "+D.nodes[top][1]+".",n:"Conteo descriptivo: citas de los años 0–2 de los trabajos mexicanos del mismo año (n = "+fmt(coh.length)+"). OpenAlex."})}
  if(works.length>1)INS.push({k:"Cuándo llegó",t:"Tu trabajo más citado salió en "+D.nodes[top][1]+": el "+posTop+".º de tus "+works.length+" por fecha.",n:"Descriptivo, n = "+works.length+". No afirmamos que el mejor trabajo llegue en cualquier momento (Sección 7). OpenAlex."});
  const NV=(window.VIVO&&VIVO.flags.nuevos&&VIVO.nuevosItems)?VIVO.nuevosItems(ps,tw0):[];
  if(window.VIVO&&VIVO.flags.nuevos&&!NV.length&&VIVO.cargarPersona){const sel0=S.sel;VIVO.cargarPersona(ps).then(()=>{if(S.sel!==sel0)return;const L=VIVO.nuevosItems(ps,tw0);if(!L.length)return;S.sel.ins=S.sel.ins.concat(L);const ul=document.querySelector('#yo .ins');if(ul)ul.insertAdjacentHTML('beforeend',L.map(x=>'<li class="insN"><span class="ik">'+esc(x.k)+'</span><p>'+esc(x.t)+'</p><small>'+esc(x.n)+'</small></li>').join(''))})}
  S.sel.ins=INS.concat(NV);
  const insHTML='<ul class="ins">'+S.sel.ins.map(x=>'<li><span class="ik">'+esc(x.k)+'</span><p>'+esc(x.t)+'</p><small>'+esc(x.n)+'</small></li>').join("")+'</ul>';
  const nota=(c,r)=>c+'<details class="nt"><summary>Nota</summary><p>'+r+'</p></details>';
  el.innerHTML='<div class="phead"><button class="close" id="yoX">← Mapa</button><div class="kick">Perfil</div><h2 class="pn">'+esc(nameList)+'</h2><div class="yohead"><div class="i">'+esc(instName)+'</div></div><p class="plinks">'+perfiles(ps,insts)+'</p>'+dupHTML+'</div>'+
   '<section class="tarj" id="tarj">'+(window.VIVO?VIVO.cabecera("p",ps):'')+
   '<div class="kv"><div><div class="v">'+works.length+'</div><div class="l">trabajos en el mapa</div></div><div><div class="v">'+fmt(tot)+'</div><div class="l">citas</div></div><div><div class="v">'+h+'</div><div class="l">índice h</div></div><div><div class="v">'+(wpBest>=0?Math.round(100*wpBest):"—")+'</div><div class="l">mejor percentil'+(best!=null&&pjInfo(best)?' (n = '+fmt(pjInfo(best).n)+')':'')+'</div></div></div>'+
   insHTML+
   '<div class="tsh" id="tsh"><button class="big" id="tshB" data-share-k="p:'+ps.join(",")+'">Compartir</button><button class="vvbtn" id="tshD">Descargar imagen</button><button class="vvbtn" id="tshC">Copiar enlace</button><span class="tmsg" id="tshM" role="status"></span></div>'+
   '<p class="small otot" id="otrasTot">Las cifras y el veredicto cuentan solo los trabajos del mapa.</p></section>'+
   '<p class="vva acts2">'+(window.VIVO?VIVO.secundarios("p",ps):'')+'<button class="vvbtn" id="repB0">Reportar un error</button></p><div id="claimView"></div>'+
   '<h3>Tus artículos frente a sus gemelos</h3>'+nota('<p class="small">Gemelos: trabajos iguales al publicar. Barra: 80% central (p10–p90); línea: mediana; marca: tu artículo.</p>','Revista o cuartil, año o periodo, tema o subcampo, número de autores, idioma, tipo y rango de referencias, según el nivel. En {{CAMPO_PAIS}}, lo visible al nacer explica '+pc(D.rigor.gemelos.R2)+' de la varianza de log(1 + citas) (n = '+fmt(D.rigor.gemelos.n)+').')+
   tw+(tw2?'<details><summary>Ver los otros '+(works.length-6)+' trabajos</summary>'+tw2+"</details>":"")+'<div id="otras"></div>'+
   '<h3>Gráficas</h3><div class="pgrid"><figure><canvas class="ch sm" id="fyMap"></canvas><figcaption><b>Tu red de coautores.</b> Tú (rojo) y hasta 40 coautores (azul); el grosor de la línea crece con los trabajos conjuntos.'+(s.coP.size>40?' Se muestran 40 de '+s.coP.size+'.':'')+'<details class="nt"><summary>Nota</summary><p>Área ∝ citas con la función del mapa, escala fija. Fuente: trabajos del mapa (OpenAlex).</p></details></figcaption></figure>'+
   '<figure><canvas class="ch sm" id="fySp"></canvas><figcaption><b>Citas nuevas por año.</b> Sin suavizar; 2026 incompleto (barra clara).<details class="nt"><summary>Nota</summary><p>Años de cita reconstruidos desde los trabajos citantes en OpenAlex.</p></details></figcaption></figure></div>'+
   '<figure><div class="chips"><button class="chip on" id="carL">Lineal</button><button class="chip" id="carG">Log</button></div><canvas class="ch sm" id="fyCar"></canvas><figcaption><b>Tu carrera, trabajo por trabajo.</b> Palito: citas actuales; marca gris: mediana de sus gemelos.<details class="nt"><summary>Nota</summary><p>Un palito por trabajo (año, citas); n = '+works.length+' trabajos, '+works.filter(n=>D.g.l[n]>=0).length+' con gemelos (mínimo 10). La distancia no mide calidad: muestra cuánto se separó de trabajos con las mismas condiciones iniciales.</p></details></figcaption></figure>'+(datoAzar(ps,"tu")?'<p class="azar">'+datoAzar(ps,"tu")+' <a href="'+AM("impacto")+'">Cómo lo sabemos</a></p>':'')+
   '<figure><canvas class="ch sm" id="fy1"></canvas><figcaption><b>Una de 101 historias.</b> Tus citas acumuladas (rojo) y 100 historias alternativas; quedaron por encima de '+below+'.<details class="nt"><summary>Nota</summary><p>Cada artículo conserva su aptitud estimada (posterior del modelo de efectos aleatorios, ecuaciones 2 y 3); el apego (β = '+D.modelo_aptitud.beta_modelo.toFixed(2)+') y el reparto anual cambian. Banda: 80% central; punteada: mediana.</p></details></figcaption></figure>'+
   '<figure><canvas class="ch sm" id="fy2"></canvas><figcaption><b>Pocos arriba, casi todos abajo.</b> Proporción de los '+fmt(N)+' trabajos del mapa con al menos <i>c</i> citas; el punto es tu artículo más citado.<details class="nt"><summary>Nota</summary><p>Ejes logarítmicos. Fuente: OpenAlex.</p></details></figcaption></figure>'+
   '<p class="small">Tu artículo más citado ('+fmt(D.nodes[top][4])+((D.nodes[top][4])===1?' cita':' citas')+') recibe cada año cerca de <b>'+(kn[1]/k1[1]).toFixed(1)+' veces</b> las citas nuevas de uno de su edad y año con una sola (estimación no paramétrica de la Figura 2, n = '+fmt(kn[2])+' observaciones en ese nivel).</p>'+
   '<div id="citan" data-v="sin"></div>'+
   '<h3>Tu institución, {{PAIS}} y el mundo</h3><table><thead><tr><th></th><th>Trabajos</th><th>Con percentil</th><th>Percentil justo (mediana)</th><th>En el 10% mundial</th></tr></thead><tbody>'+
   '<tr><td>Tú</td><td>'+me.n+'</td><td>'+me.nwp+'</td><td>'+(isNaN(me.med)?"—":Math.round(100*me.med))+'</td><td>'+(isNaN(me.top10)?"—":pc(me.top10))+'</td></tr>'+
   (is?'<tr><td>'+esc(D.inst[mainI][2]||instES(D.inst[mainI][1]))+'</td><td>'+fmt(is.n)+'</td><td>'+fmt(is.nwp)+'</td><td>'+Math.round(100*is.med)+'</td><td>'+pc(is.top10)+'</td></tr>':"")+
   '<tr><td>{{PAIS}}</td><td>'+fmt(mx.n)+'</td><td>'+fmt(mx.nwp)+'</td><td>'+Math.round(100*mx.med)+'</td><td>'+pc(mx.top10)+'</td></tr><tr><td>Mundo</td><td>—</td><td>—</td><td>50</td><td>10%</td></tr></tbody></table>'+
   '<p class="tfoot">Percentil justo: posición frente a los trabajos del mismo subcampo, año y tipo en todo OpenAlex; con menos de 500 trabajos ese año se usa el campo completo ({{CAMPO}}). Con pocos trabajos, la mediana varía mucho.</p>'+
   '<h3>Tu vecindario</h3><p class="lst"><b>Coautores:</b> '+lst(s.coP,10)+'</p><p class="lst"><b>Te citan en {{PAIS}}:</b> '+lst(s.citedBy,8)+'</p><p class="lst"><b>Citas en {{PAIS}}:</b> '+lst(s.citesTo,8)+'</p><p class="lst"><b>Cerca en el espacio</b> (temas y referencias parecidas): '+lst(s.near,8)+'</p>'+
   colabHTML(ps)+
   '<div class="note"><b>Sobre este perfil.</b> '+(merged?"Reúne "+ps.flatMap(p=>D.P[p][1]).length+" perfiles de OpenAlex"+(D.P[ps[0]][3]?" (fusión automática, confianza "+D.P[ps[0]][3]+", regla "+D.P[ps[0]][4]+"; ver Métodos)":"")+". ":"")+
   (sameName.length?"Hay "+sameName.length+" perfil"+(sameName.length>1?"es":"")+" más con este nombre; si alguno es tuyo, búscalo y combínalos. ":"")+
   "OpenAlex a veces divide a una persona o mezcla homónimos; las correcciones entran en la siguiente actualización.</div>"+
   '<details class="nt"><summary>Citar este perfil</summary><div class="cite">Montiel, M. ('+((D.meta&&D.meta.anio)||2026)+'). Perfil de '+esc(nameList)+'. En <i>{{TITULO}}</i> (versión '+((D.meta&&D.meta.version)||"1.0")+'). '+esc(profileURL(ps[0]))+'</div></details>'+
   '<p class="kind">'+esc(TEXTOS.cierre[ps[0]%TEXTOS.cierre.length])+'</p>'+apoyo();
  const tshMsg=t=>{const m=$("tshM");if(m){m.textContent=t;setTimeout(()=>{m.textContent=""},2600)}};
  if($("tshB"))$("tshB").onclick=()=>window.VIVO?VIVO.compartir("p",ps):openCard();
  if($("tshD"))$("tshD").onclick=()=>window.VIVO&&VIVO.descargar("p",ps);
  if($("tshC"))$("tshC").onclick=()=>{const u=profileURL(ps[0]);(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>tshMsg("Enlace copiado"),()=>{prompt("Copia el enlace:",u)})};
  $("yoX").onclick=()=>{const u=new URL(location.href);u.searchParams.delete("autor");u.searchParams.delete("a");u.hash="";history.pushState(null,"",u);S.sel=null;el.hidden=true;if($("mini"))$("mini").hidden=true;applyFlags();$("fig1").scrollIntoView({behavior:"smooth"})};
  if($("cardB"))$("cardB").onclick=()=>openCard();if(window.VIVO)VIVO.enganchar(el);$("repB0").onclick=()=>openReport(ps,null);
  el.querySelectorAll("[data-rep]").forEach(b=>b.onclick=()=>openReport(ps,+b.dataset.rep));
  if($("dupJ"))$("dupJ").onclick=()=>goPersons(ps.concat(sameName.slice(0,3)));
  el.querySelectorAll("a[data-p]").forEach(a=>a.onclick=()=>goPersons([+a.dataset.p]));
  S.sel.F=F;S.sel.head=head;S.sel.meta={works,tot,h,wpBest,best,top,instName,nameList,mainI,below};
  requestAnimationFrame(()=>{drawFan($("fy1"),F);const R=finals(realCum);logPlot($("fy2"),{x0:1,x1:Math.max(...R)*1.4,y0:1/N*0.8,y1:1,xl:"citas, c",yl:"proporción con al menos c citas",yf:v=>v>=0.01?pc(v):(100*v).toFixed(v<0.001?2:1)+"%",
    series:[{pts:ccdf(R),color:"#1c1d21",width:2.4}],marks:[{x:Math.max(1,D.nodes[top][4]),y:Math.max(1/N,R.filter(v=>v>=D.nodes[top][4]).length/N),label:"tú estás aquí"}]});
    sparkline($("fySp"),works);egoNet($("fyMap"),ps);carrera($("fyCar"),works,false);$("carL").onclick=()=>{carrera($("fyCar"),works,false);$("carL").classList.add("on");$("carG").classList.remove("on")};$("carG").onclick=()=>{carrera($("fyCar"),works,true);$("carG").classList.add("on");$("carL").classList.remove("on")}});
  claimInit(ps);citanInit(ps);if(typeof otrasInit==='function')otrasInit(ps);
  mini(head,works,tot,nameList,instName);
}
function mini(head,works,tot,nameList,instName){let m=$("mini");if(!m){m=document.createElement("div");m.id="mini";$("frame1").appendChild(m)}
  m.innerHTML='<button class="mx" aria-label="cerrar">×</button><div class="mn">'+esc(nameList)+'</div><div class="mi">'+esc(instName)+'</div><p>'+esc(head)+'</p><button class="big" id="cardB2">Compartir</button><a class="mdown" href="#yo">Ver tu lugar en la red ↓</a>';
  m.hidden=false;$("cardB2").onclick=()=>window.VIVO?VIVO.compartir("p",S.sel.ps):openCard();m.querySelector(".mx").onclick=()=>{m.hidden=true}}
const INST_ES=new Proxy({},{get:(t,k)=>(((D.meta||{}).campo||{}).nombres_es||{})[k]});
function instES(s){return INST_ES[s]||s}
function perfiles(ps,insts){const L=[];const seen=new Set();
  for(const p of ps){const o=D.P[p][2];if(o&&!seen.has(o)){seen.add(o);L.push('<a href="https://orcid.org/'+o+'" target="_blank" rel="noopener">ORCID '+o+"</a>")}}
  for(const p of ps)for(const a of D.P[p][1]){const id=D.auth[a][0].split("~")[0];if(!seen.has(id)){seen.add(id);L.push('<a href="https://openalex.org/authors/'+id+'" target="_blank" rel="noopener">OpenAlex '+id+"</a>")}}
  for(const i of insts.slice(0,2)){const w=(D.instweb||[])[i];if(w)L.push('<a href="'+esc(w)+'" target="_blank" rel="noopener">Sitio de '+esc(D.inst[i][2]||instES(D.inst[i][1]))+"</a>")}
  return L.join(" · ")+'<br><span class="small">Solo enlazamos perfiles públicos. No mostramos correos ni datos de contacto personales.</span>'}
function apoyo(){const u=(D.meta||{}).donativos;return '<p class="apoyo"><a '+(u?'href="'+esc(u)+'" target="_blank" rel="noopener"':'href="#pie" title="Enlace pendiente de configurar" aria-disabled="true"')+'>Apoya este proyecto</a></p>'}
function colabHTML(ps){if(!D.colab)return "";const seen=new Set(ps);const out=[];
  for(const p of ps)for(const [q,h,c] of (D.colab[p]||[])){if(seen.has(q))continue;seen.add(q);out.push([q,h,c])}
  if(!out.length)return "";const V=D.colab_val;
  return '<h3>Posibles colaboradores</h3><p class="small">Personas cercanas a ti en la red (a '+'2 o 3 pasos, por citas o coautorías compartidas, y con temas parecidos) con quienes aún no publicas. Es una sugerencia estadística, no una profecía: en una validación con la red hasta 2016, el '+pc(V.precision_at_5_modelo[0],1)+' de sugerencias de este tipo se volvió coautoría en 2017–2026, frente a '+pc(V.precision_at_5_azar_entre_candidatos_2_3_saltos[0],1)+' al azar entre personas a la misma distancia.</p><p class="lst">'+
   out.slice(0,5).map(([q,h,c])=>'<a data-p="'+q+'">'+esc(D.P[q][0])+"</a> <span class=\"small\">("+(h===2?"2 pasos":"3 pasos")+(c>0?", temas "+Math.round(100*c)+"% similares":"")+")</span>"+(D.colabN&&D.colabN[ps[0]]&&D.colabN[ps[0]].includes(q)?' <span class="nuevo">nuevo este mes</span>':'')).join("<br>")+"</p>"+(D.colabN_base?'<p class="small">Se recalcula cada mes con la actualización; «nuevo» = no estaba en la lista de '+esc(D.colabN_base)+'.</p>':'<p class="small">Se recalcula cada mes; desde la próxima actualización se marcarán las sugerencias nuevas.</p>')}
function trunc(s,n){return s.length>n?s.slice(0,n-1)+"…":s}
// ---------- el artículo ----------
const ci=(a,d)=>"["+a.map(v=>(+v).toFixed(d==null?2:d)).join(", ")+"]";
const cip=(a,d)=>"["+a.map(v=>(100*v).toFixed(d==null?1:d)).join("–")+"%]";
function ref(k){return '<a href="#ref-'+k+'" class="rf">'+REFS[k][0]+"</a>"}
const REFDOI={"radicchi": "10.1073/pnas.0806977105", "merton": "10.1126/science.159.3810.56", "price": "10.1002/asi.4630270505", "ba": "10.1126/science.286.5439.509", "bb": "10.1209/epl/i2001-00260-6", "newman": "10.1103/PhysRevE.64.025102", "jnb": "10.1209/epl/i2003-00166-9", "hhg": "10.2307/1911191", "sdw": "10.1126/science.1121066", "csn": "10.1137/070710111", "vuong": "10.2307/1912557", "wsb": "10.1126/science.1237825", "openalex": "10.48550/arXiv.2205.01833", "sinatra": "10.1126/science.aaf5239", "candia": "10.1038/s41562-018-0474-5", "gates": "10.1162/qss_a_00260", "both": "10.1038/s41467-023-37189-2", "meng": "10.1093/pnasnexus/pgae155", "serrano": "10.1073/pnas.0808904106", "holten": "10.1111/j.1467-8659.2009.01450.x", "cleveland": "10.1080/01621459.1984.10478080"};
const REFISBN={taleb01:"978-1-58799-071-7",taleb07:"978-1-4000-6351-2"};
const REFS={
 merton:["Merton, 1968","Merton, R. K. (1968). The Matthew effect in science. <i>Science</i>, 159(3810), 56–63."],
 price:["Price, 1976","Price, D. de S. (1976). A general theory of bibliometric and other cumulative advantage processes. <i>Journal of the American Society for Information Science</i>, 27(5), 292–306."],
 ba:["Barabási y Albert, 1999","Barabási, A.-L., y Albert, R. (1999). Emergence of scaling in random networks. <i>Science</i>, 286(5439), 509–512."],
 bb:["Bianconi y Barabási, 2001","Bianconi, G., y Barabási, A.-L. (2001). Competition and multiscaling in evolving networks. <i>Europhysics Letters</i>, 54(4), 436–442."],
 newman:["Newman, 2001","Newman, M. E. J. (2001). Clustering and preferential attachment in growing networks. <i>Physical Review E</i>, 64(2), 025102."],
 jnb:["Jeong, Néda y Barabási, 2003","Jeong, H., Néda, Z., y Barabási, A.-L. (2003). Measuring preferential attachment in evolving networks. <i>Europhysics Letters</i>, 61(4), 567–572."],
 hhg:["Hausman, Hall y Griliches, 1984","Hausman, J., Hall, B. H., y Griliches, Z. (1984). Econometric models for count data with an application to the patents–R&amp;D relationship. <i>Econometrica</i>, 52(4), 909–938."],
 sdw:["Salganik, Dodds y Watts, 2006","Salganik, M. J., Dodds, P. S., y Watts, D. J. (2006). Experimental study of inequality and unpredictability in an artificial cultural market. <i>Science</i>, 311(5762), 854–856."],
 csn:["Clauset, Shalizi y Newman, 2009","Clauset, A., Shalizi, C. R., y Newman, M. E. J. (2009). Power-law distributions in empirical data. <i>SIAM Review</i>, 51(4), 661–703."],
 vuong:["Vuong, 1989","Vuong, Q. H. (1989). Likelihood ratio tests for model selection and non-nested hypotheses. <i>Econometrica</i>, 57(2), 307–333."],
 wsb:["Wang, Song y Barabási, 2013","Wang, D., Song, C., y Barabási, A.-L. (2013). Quantifying long-term scientific impact. <i>Science</i>, 342(6154), 127–132."],
 taleb01:["Taleb, 2001","Taleb, N. N. (2001). <i>Fooled by Randomness: The Hidden Role of Chance in Life and in the Markets</i>. Nueva York: Texere."],
 taleb07:["Taleb, 2007","Taleb, N. N. (2007). <i>The Black Swan: The Impact of the Highly Improbable</i>. Nueva York: Random House."],
 radicchi:["Radicchi, Fortunato y Castellano, 2008","Radicchi, F., Fortunato, S., y Castellano, C. (2008). Universality of citation distributions: Toward an objective measure of scientific impact. <i>Proceedings of the National Academy of Sciences</i>, 105(45), 17268–17272."],
 sinatra:["Sinatra et al., 2016","Sinatra, R., Wang, D., Deville, P., Song, C., y Barabási, A.-L. (2016). Quantifying the evolution of individual scientific impact. <i>Science</i>, 354(6312), aaf5239."],
 candia:["Candia et al., 2019","Candia, C., Jara-Figueroa, C., Rodriguez-Sickert, C., Barabási, A.-L., e Hidalgo, C. A. (2019). The universal decay of collective memory and attention. <i>Nature Human Behaviour</i>, 3(1), 82–91."],
 gates:["Gates y Barabási, 2023","Gates, A. J., y Barabási, A.-L. (2023). Reproducible science of science at scale: <i>pySciSci</i>. <i>Quantitative Science Studies</i>, 4(3), 700–710."],
 both:["Both et al., 2023","Both, C., Dehmamy, N., Yu, R., y Barabási, A.-L. (2023). Accelerating network layouts using graph neural networks. <i>Nature Communications</i>, 14, 1560."],
 meng:["Meng, Varol y Barabási, 2024","Meng, X., Varol, O., y Barabási, A.-L. (2024). Hidden citations obscure true impact in science. <i>PNAS Nexus</i>, 3(5), pgae155."],
 holten:["Holten y van Wijk, 2009","Holten, D., y van Wijk, J. J. (2009). Force-directed edge bundling for graph visualization. <i>Computer Graphics Forum</i>, 28(3), 983–990."],
 serrano:["Serrano, Boguñá y Vespignani, 2009","Serrano, M. Á., Boguñá, M., y Vespignani, A. (2009). Extracting the multiscale backbone of complex weighted networks. <i>Proceedings of the National Academy of Sciences</i>, 106(16), 6483–6488."],
 cleveland:["Cleveland y McGill, 1984","Cleveland, W. S., y McGill, R. (1984). Graphical perception: Theory, experimentation, and application to the development of graphical methods. <i>Journal of the American Statistical Association</i>, 79(387), 531–554."],
 openalex:["Priem, Piwowar y Orr, 2022","Priem, J., Piwowar, H., y Orr, R. (2022). OpenAlex: A fully-open index of scholarly works, authors, venues, institutions, and concepts. <i>arXiv</i>:2205.01833."]
};
function writeArticle(){
  const K=D.modelo_kernel,MA=D.modelo_aptitud,RG=D.rigor||{},BR=D.beta_re||{},CS=D.csn||{},Q=D.calidad_universo,CR=D.calidad_crossref,PM=D.personas_meta,M=D.meta||{};
  const RB=D.robustez||{};const g=RG.gemelos||{},vt=RG.ventaja_temprana||{},cm=RG.concentracion_mx||{valor:{},IC95:{}},pm=RG.percentil_mundial_articulos_2005_2014||{};
  pilares(g,cm);
  const BIEN='<p class="lead">Un artículo despega; otro, hecho con el mismo cuidado, casi no se lee. Después alguien explica por qué, con seguridad y sin datos. Medí cuánto de esa diferencia se podía anticipar al publicar. Reuní los '+fmt(N)+' trabajos de {{CAMPO_CORTO}} con autores en {{PAIS}} que registra OpenAlex, comparé cada uno con sus gemelos y abrí datos y código. Nadie tiene que creerme.</p><p>Búscate arriba. No es un ranking: los rankings fingen saber más de lo que saben. Si encuentras un error, avísame. <span class="sig">— Mauricio Montiel</span></p>';
  const bp=K.beta_pooled,bpi=K.beta_pooled_ic95,bw=K.beta_within,bwi=K.beta_within_ic95;
  const mxT=CS.mx_todos||{},mxA=CS.mx_articulos||{};
  const csnRow=(lab,s)=>s&&s.alpha?"<tr><td>"+lab+"</td><td>"+fmt(s.concentracion?.n||0)+"</td><td>"+s.alpha.toFixed(2)+" <span class=\"ci\">("+s.alpha_ic95.map(v=>v.toFixed(2)).join("–")+")</span></td><td>"+fmt(s.xmin)+"</td><td>"+fmt(s.n_cola)+"</td><td>"+(s.gof_p<0.01?"&lt; 0.01":pg(s.gof_p))+"</td><td>"+s.comparacion.lognormal.R.toFixed(2)+" ("+s.comparacion.lognormal.p.toFixed(2)+")</td><td>"+s.comparacion.potencia_con_corte.p.toFixed(3)+"</td></tr>":"";
  const world=CS.mundo||{};
  const vtP=vt.P!=null?pc(vt.P)+" "+cip(vt.IC95,0):"—";
  const ven=D.ventaja||{};
  const CUERPO='<section id="carta">'+BIEN+'</section>'+
  '<h2><span class="n">1</span>La idea</h2>'+
  '<p>Dos artículos iguales al publicarse pueden terminar muy lejos. Donde unos pocos casos concentran casi todo, el promedio dice poco y las explicaciones a posteriori dicen menos ('+ref("taleb01")+'; '+ref("taleb07")+'). Las citas son uno de esos lugares: la trayectoria de un artículo sigue una forma regular, pero su altura depende de una aptitud que no se ve al publicar ('+ref("wsb")+'), y el mejor trabajo de una carrera puede llegar en cualquier momento ('+ref("sinatra")+').</p>'+
  '<p><b>En {{CAMPO_DE_PAIS}}, lo visible al publicar explica un tercio de las citas de un trabajo (R² = '+(g.R2||0).toFixed(2)+' en log(1 + citas)). El resto no se anticipa.</b> Tres cifras lo sostienen:</p>'+
  '<ol class="tesis"><li><b>Gemelos.</b> El percentil 90 tiene <b>'+(g.razon_p90_p10_mediana||0).toFixed(1)+' veces</b> las citas del percentil 10 (mediana; IC 95% '+ci(g.razon_p90_p10_mediana_IC95||[0,0],1)+'; n = '+fmt(g.n||0)+'; Sección 2).</li>'+
  '<li><b>Un tercio.</b> Revista, año, tema, equipo, idioma y referencias explican el <b>'+pc(g.R2||0)+'</b> de la varianza de log(1 + citas) '+cip(g.R2_IC95||[0,0])+'; el '+pc(g.no_explicada||0)+' queda sin explicar (n = '+fmt(g.n||0)+'). Con Semantic Scholar: '+neFuentes()[0]+' (Sección 7).</li>'+
  '<li><b>Concentración.</b> El 1% más citado de los '+fmt(cm.n||N)+' trabajos reúne el <b>'+pc(cm.valor.top1||0,1)+'</b> de las citas (IC 95% '+cip(cm.IC95.top1||[0,0])+'); el 10%, el '+pc(cm.valor.top10||0,1)+'; Gini '+(cm.valor.gini||0).toFixed(2)+'; el '+pc(cm.valor.cero||0,1)+' no tiene citas (Secciones 3 y 4).</li></ol>'+
  '<p>Lo que nadie anticipa incluye calidad que los metadatos no recogen. No decimos que todo sea azar ni que el mérito no importe: decimos que el mérito no alcanza para predecir el destino de un trabajo. Que uno tuyo pasara desapercibido no es un veredicto sobre él.</p>'+
  '<p>Probamos también el efecto Mateo, o apego preferencial: que un artículo gana citas porque ya tiene citas ('+ref("merton")+'; '+ref("price")+'; '+ref("ba")+'). Existe y es modesto: descontado un nulo exigente, <i>β</i> ≈ '+(RB.nulo_barajado?RB.nulo_barajado.exceso_beta.toFixed(2)+' '+ci(RB.nulo_barajado.exceso_beta_IC95_aprox):'pequeño')+' (Sección 5). Separarlo de las diferencias persistentes entre trabajos sigue abierto (Sección 7). Las secciones 5 a 7 son las pruebas que podrían tumbar la tesis.</p>'+
  '<h2><span class="n">2</span>Los artículos gemelos</h2>'+
  '<p>No medimos la calidad; desconfiamos de quien dice que puede. Comparamos cada artículo con sus <i>gemelos</i>: trabajos iguales en lo que se ve al publicar. Se buscan en cinco niveles, del más estricto al más laxo; cada artículo queda en el más estricto donde tiene al menos 10: (A) misma revista, año, número de autores (1, 2, 3 o 4+) y rango de referencias (0, 1–9, 10–24, 25–49 o 50+); (B) misma revista, bienio y tipo de documento; (C) mismo cuartil de impacto, año, tema, número de autores, idioma y tipo; (D) mismo cuartil, bienio, subcampo, idioma, tipo y rango de referencias; (E) mismo cuartil, trienio, subcampo y tipo. El cuartil usa el impacto a 2 años que da hoy OpenAlex. Solo cuenta el número de referencias, no su contenido.</p>'+
  '<figure><canvas class="ch sm" id="f4"></canvas><figcaption><b>Figura 2.</b> Lo que se ve al publicar contra lo que no. Proporción de la varianza de log(1 + citas) explicada por las características observables al publicarse (promedio de los gemelos, sin incluir al propio artículo) y proporción no explicada. n = '+fmt(g.n||0)+' artículos con al menos 10 años de edad; IC 95% por bootstrap.</figcaption></figure>'+
  '<p>Lo visible al publicar explica el <b>'+pc(g.R2||0)+'</b> de la varianza de log(1 + citas) (IC 95% '+cip(g.R2_IC95||[0,0])+'); el <b>'+pc(g.no_explicada||0)+'</b> '+cip(g.no_explicada_IC95||[0,0])+' no. El percentil 90 tiene <b>'+(g.razon_p90_p10_mediana||0).toFixed(1)+' veces</b> las citas del percentil 10 (mediana; IC 95% '+ci(g.razon_p90_p10_mediana_IC95||[0,0],1)+').</p>'+
  '<p>Esa parte no explicada es una <i>cota superior</i> del papel del azar: incluye también la calidad que no se ve en los metadatos. El modelo de aptitud da la cota opuesta: si a cada artículo se le permite una aptitud propia estimada con sus propias citas, la aptitud absorbe el '+pc(MA.varianza.frac_aptitud)+' de la varianza en las historias simuladas y el azar dinámico el '+pc(MA.varianza.frac_azar)+'. Esa aptitud no es calidad: absorbe la revista, la red de los autores, el tema y también la atención temprana que nadie anticipó. Una prueba de recuperación con datos simulados (aptitud conocida) da una correlación de Spearman de '+MA.recuperacion_spearman_aptitud.toFixed(2)+' entre aptitud verdadera y estimada. La respuesta honesta, entonces, es un intervalo: entre aproximadamente un '+pc(MA.varianza.frac_azar)+' y un '+pc(g.no_explicada||0)+' de las diferencias en citas no se explica por lo que se ve de un artículo al nacer ni por su aptitud estimada. Experimentos controlados con mercados culturales artificiales encuentran el mismo patrón: la influencia social aumenta la desigualdad y la impredecibilidad del éxito ('+ref("sdw")+').</p>'+
  '<h2><span class="n">3</span>Repetir la historia</h2>'+
  '<p>Repetimos la historia de {{CAMPO_PAIS}} con los mismos trabajos, fechas y citas por año, y cambiamos solo la regla de reparto.</p>'+
  '<figure class="fig3"><canvas class="ch" id="f3"></canvas><div class="modes" style="max-width:520px;margin:10px auto 0;border-color:#ccc;background:#fff"><button data-m="real" class="on" style="color:#333">REAL</button><button data-m="otra" style="color:#333">OTRA HISTORIA</button><button data-m="ba" style="color:#333">SOLO APEGO</button><button data-m="uni" style="color:#333">SIN APEGO</button></div><button class="big rep" id="rep3">Repetir la historia</button><p class="small" id="seedl" style="text-align:center"></p>'+
  '<table id="t3"></table><figcaption><b>Figura 3.</b> Si la historia se repitiera. Distribución complementaria acumulada de citas: proporción de trabajos con al menos <i>c</i> citas (ejes logarítmicos), real y en tres historias simuladas. <i>Otra historia</i>: cada artículo conserva su aptitud estimada (sorteada de su distribución posterior) y el apego estimado (<i>β</i> = '+MA.beta_modelo.toFixed(2)+'). <i>Solo apego</i>: todos iguales, <i>β</i> = 1. <i>Sin apego</i>: todos iguales, <i>β</i> = 0. Las tres usan el mismo envejecimiento estimado y el calendario real de citas. Los botones también cambian la Figura 1; la tabla resume la concentración de cada historia (n = '+fmt(N)+').</figcaption></figure>'+
  '<p>Sin apego y con trabajos iguales (<i>Sin apego</i>), las citas se reparten casi parejo. Con apego puro y trabajos idénticos (<i>Solo apego</i>) surgen gigantes sin que nadie sea mejor; sus nombres cambian en cada repetición. La realidad queda más cerca de <i>Solo apego</i>. Aun en <i>Otra historia</i>, con la aptitud de cada artículo, parte de los nombres de arriba cambia entre repeticiones.</p>'+
  '<h2><span class="n">4</span>¿Tiene cola pesada?</h2>'+
  '<p>Ajustamos la cola con el método de '+ref("csn")+': máxima verosimilitud discreta, <i>x</i><sub>min</sub> por distancia de Kolmogorov–Smirnov, bondad de ajuste por bootstrap semiparamétrico y razones de verosimilitud contra la lognormal ('+ref("vuong")+') y contra una Pareto con corte exponencial.</p>'+
  '<table><caption><b>Tabla 1.</b> Ajuste de cola pesada (tipo Pareto) a la cola de la distribución de citas. <i>p</i> de bondad de ajuste: valores altos indican que el ajuste de cola pesada (tipo Pareto) es plausible (Clauset et al. sugieren rechazar si <i>p</i> &lt; 0.1). <i>R</i> &gt; 0 favorece el ajuste de cola pesada (tipo Pareto) sobre la lognormal (<i>p</i> de Vuong entre paréntesis). Corte: <i>p</i> de la prueba anidada contra potencia con corte exponencial.</caption><thead><tr><th>Muestra</th><th>n</th><th>α [IC 95%]</th><th>x<sub>min</sub></th><th>n cola</th><th>p ajuste</th><th>R vs lognormal (p)</th><th>p corte</th></tr></thead><tbody>'+
   csnRow("{{PAIS}}, todos los trabajos",mxT)+csnRow("{{PAIS}}, artículos",mxA)+Object.keys(world).sort().map(k=>csnRow("Mundo "+k.split("_")[1],world[k])).join("")+'</tbody></table>'+
  '<p class="tfoot">Fuente: OpenAlex. Mundo: distribución completa de citas de los artículos del campo {{CAMPO}} publicados cada año (sin submuestreo).</p>'+
  csnTexto(mxT,world)+ccdfFitHTML()+
  '<h2><span class="n">5</span>Prueba: ¿el que tiene recibe más?</h2>'+
  '<p>La explicación de manual para la desigualdad en citas es el apego preferencial: cada cita nueva elige, con más probabilidad, a quien ya tiene muchas. La prueba directa es medir la tasa a la que llegan citas nuevas en función de las acumuladas, <i>Π(k)</i>, como proponen '+ref("jnb")+' y '+ref("newman")+'. Si <i>Π(k) ∝ k<sup>β</sup></i>, el apego preferencial lineal de Barabási y Albert corresponde a <i>β</i> = 1, y la ausencia de apego, a <i>β</i> = 0. Para no confundir el apego con el paso del tiempo, comparamos artículos de la misma edad y del mismo año calendario.</p>'+
  '<figure><canvas class="ch" id="f2"></canvas><figcaption><b>Figura 5.</b> Tasa relativa de citas nuevas según las citas acumuladas al inicio de cada año (ejes logarítmicos). Puntos: '+fmt(K.n_obs)+' observaciones artículo-año de '+fmt(K.n_works_usados)+' trabajos, con efectos fijos de edad y de año (el tamaño del punto crece con el número de observaciones). Rectas de referencia: <i>β</i> = 0 (sin apego), <i>β</i> = 1 (Barabási–Albert) y el ajuste. Años de las citas: OpenAlex (trabajos citantes).</figcaption></figure>'+
  kacumHTML()+
  '<p>Poisson con efectos fijos de edad y año: <b><i>β</i> = '+bp.toFixed(2)+'</b> (IC 95% por bootstrap por artículo '+ci(bpi)+'). <i>Π(k)</i> crece con <i>k</i>. La cifra mezcla apego y diferencias persistentes entre trabajos; la nota siguiente las separa.</p>'+
  '<div class="note"><b>Lo que esta prueba no distingue.</b> Con aptitud constante por artículo (efectos aleatorios, '+ref("hhg")+'), el efecto puro de las citas acumuladas baja a <b><i>β</i> = '+(BR.beta||MA.beta_modelo).toFixed(2)+'</b> (IC 95% por verosimilitud perfil '+ci(BR.IC95||[0,0])+'). '+(RB.nulo_barajado?'Un nulo sin apego que conserva el grado final y el calendario de citas ya da <i>β</i> = '+RB.nulo_barajado.beta_media.toFixed(2)+' ('+RB.nulo_barajado.n+' réplicas, rango '+RB.nulo_barajado.beta_rango.map(x=>x.toFixed(2)).join('–')+'); descontado, el apego propio es <b>'+RB.nulo_barajado.exceso_beta.toFixed(2)+'</b> '+ci(RB.nulo_barajado.exceso_beta_IC95_aprox)+' (Sección 7). El nulo es conservador: el exceso es un piso, no un techo.':'El apego es sublineal, más débil que el de Barabási–Albert.')+' Con efectos fijos por artículo, <i>β</i> = '+bw.toFixed(2)+' '+ci(bwi)+', sesgado a la baja en esta configuración. El apego existe pero es débil; la mayor parte de la ventaja de los muy citados viene de diferencias persistentes entre trabajos, que tampoco son puro mérito (Sección 2). Separar apego y aptitud con datos observacionales es un problema de identificación abierto.</div>'+
  '<h2><span class="n">6</span>La ventaja temprana</h2>'+
  '<figure><canvas class="ch sm" id="f5"></canvas><figcaption><b>Figura 6.</b> Proporción de trabajos que terminan en el 10% más citado de su cohorte (mismo año, {{PAIS}}) entre los que estaban en ese 10% a los tres años de publicados. n = '+fmt(vt.n_top10_temprano||0)+' trabajos publicados hasta 2013; IC 95% de Wilson. Referencia: 10% si la posición temprana no importara; simulación del modelo con aptitud igual para todos (promedio de 5 historias).</figcaption></figure>'+
  '<p>De los trabajos en el 10% más citado a los tres años, el <b>'+vtP+'</b> sigue ahí al final. Con aptitud igual para todos y solo apego, la proporción es '+pc(vt.todos_iguales_P||0)+': la posición temprana importa incluso sin diferencias de aptitud, y más en los datos reales. Son asociaciones; no identifican cuánto es causal.</p>'+
  (ven.modelo_publicado?'':'<p class="small">Un modelo con las citas de los años 0 y 1 discrimina bien fuera de muestra (AUC '+(ven.resultados?.["rango+log"]?.AUC||0).toFixed(2)+', IC 95% '+ci(ven.resultados?.["rango+log"]?.AUC_IC95||[0,0])+'; entrenado con cohortes 1990–2005, probado con 2006–2014), pero su calibración no pasó los criterios fijados de antemano. No mostramos probabilidades individuales.</p>')+
  robustezHTML()+'<h2 id="metodos"><span class="n">8</span>Métodos</h2>'+
  '<p><b>Universo.</b> Trabajos con al menos un autor con afiliación {{PAIS_ADJ_F}} en el campo {{CAMPO}} de OpenAlex ('+ref("openalex")+'), más trabajos de '+fmt(97)+' revistas {{PAIS_ADJ_FPL}} de {{CAMPO_CORTO}} sin afiliación registrada cuando el autor aparece con afiliación {{PAIS_ADJ_F}} en otro trabajo (regla R1) o su perfil de OpenAlex tiene una institución {{PAIS_ADJ_F}} (R2). Desde la v1.4 también entran '+fmt(((Q||{}).origen_final||{}).hecho_en_mexico||0)+' trabajos de revistas de economía (revistas con al menos 50 % de sus trabajos en temas de Economía de OpenAlex) que OpenAlex clasifica en otro campo, con afiliación {{PAIS_ADJ_F}} y escritos por al menos una persona economista: quien tiene al menos 2 trabajos elegibles y al menos 50 % de ellos en Economía o en revistas de economía. Los perfiles partidos se reúnen solo con ORCID. Se excluyen reseñas, editoriales, resúmenes de congreso, erratas y otros tipos no académicos, y se fusionan versiones del mismo trabajo (Tabla 2).</p>'+
  '<details><summary>La matemática</summary>'+
  '<p>Tasa de citas nuevas (prueba directa del núcleo):</p><div class="eqn"><div class="eq"><math display="block"><mrow><mi>E</mi><mo>[</mo><mi>Δ</mi><msub><mi>k</mi><mrow><mi>i</mi><mi>t</mi></mrow></msub><mo>]</mo><mo>=</mo><msup><mi>e</mi><mrow><msub><mi>α</mi><mrow><mi>a</mi><mo>(</mo><mi>i</mi><mo>,</mo><mi>t</mi><mo>)</mo></mrow></msub><mo>+</mo><msub><mi>γ</mi><mi>t</mi></msub></mrow></msup><mspace width="0.2em"/><msup><mrow><mo>(</mo><msub><mi>k</mi><mrow><mi>i</mi><mi>t</mi></mrow></msub><mo>+</mo><mn>1</mn><mo>)</mo></mrow><mi>β</mi></msup></mrow></math></div><span class="k">(1)</span></div>'+
  '<p>Modelo con aptitud y envejecimiento ('+ref("bb")+'; '+ref("wsb")+'), estimado por máxima verosimilitud con efectos aleatorios Poisson–Gamma:</p><div class="eqn"><div class="eq"><math display="block"><mrow><msub><mi>λ</mi><mrow><mi>i</mi><mi>t</mi></mrow></msub><mo>=</mo><msub><mi>η</mi><mi>i</mi></msub><mspace width="0.15em"/><msub><mi>A</mi><mi>t</mi></msub><mspace width="0.15em"/><mi>G</mi><mo>(</mo><msub><mi>a</mi><mrow><mi>i</mi><mi>t</mi></mrow></msub><mo>)</mo><mspace width="0.15em"/><msup><mrow><mo>(</mo><msub><mi>k</mi><mrow><mi>i</mi><mi>t</mi></mrow></msub><mo>+</mo><mn>1</mn><mo>)</mo></mrow><mi>β</mi></msup><mo>,</mo><mspace width="1em"/><msub><mi>η</mi><mi>i</mi></msub><mo>∼</mo><mi>Gamma</mi><mo>(</mo><mi>s</mi><mo>,</mo><mi>s</mi><mo>)</mo></mrow></math></div><span class="k">(2)</span></div>'+
  '<p>Aptitud posterior de cada artículo, con <i>D<sub>i</sub></i> sus citas y <i>E<sub>i</sub></i> las esperadas sin aptitud:</p><div class="eqn"><div class="eq"><math display="block"><mrow><msub><mi>η</mi><mi>i</mi></msub><mo>∣</mo><mtext>datos</mtext><mo>∼</mo><mi>Gamma</mi><mo>(</mo><mi>s</mi><mo>+</mo><msub><mi>D</mi><mi>i</mi></msub><mo>,</mo><mi>s</mi><mo>+</mo><msub><mi>E</mi><mi>i</mi></msub><mo>)</mo></mrow></math></div><span class="k">(3)</span></div>'+
  '<p>Ajuste de cola pesada (tipo Pareto), discreto:</p><div class="eqn"><div class="eq"><math display="block"><mrow><mi>p</mi><mo>(</mo><mi>c</mi><mo>)</mo><mo>=</mo><mfrac><msup><mi>c</mi><mrow><mo>−</mo><mi>α</mi></mrow></msup><mrow><mi>ζ</mi><mo>(</mo><mi>α</mi><mo>,</mo><msub><mi>c</mi><mi>min</mi></msub><mo>)</mo></mrow></mfrac><mo>,</mo><mspace width="0.6em"/><mi>c</mi><mo>≥</mo><msub><mi>c</mi><mi>min</mi></msub></mrow></math></div><span class="k">(4)</span></div>'+
  '<p>Varianza explicada por los gemelos, con <i>m̄<sub>−i</sub></i> el promedio de log(1 + citas) de los gemelos de <i>i</i> sin incluirlo y <i>b</i><sub>0</sub>, <i>b</i><sub>1</sub> una recalibración lineal:</p><div class="eqn"><div class="eq"><math display="block"><mrow><msup><mi>R</mi><mn>2</mn></msup><mo>=</mo><mn>1</mn><mo>−</mo><mfrac><mrow><mi>Var</mi><mo>(</mo><msub><mi>y</mi><mi>i</mi></msub><mo>−</mo><msub><mi>b</mi><mn>0</mn></msub><mo>−</mo><msub><mi>b</mi><mn>1</mn></msub><msub><mover><mi>m</mi><mo>¯</mo></mover><mrow><mo>−</mo><mi>i</mi></mrow></msub><mo>)</mo></mrow><mrow><mi>Var</mi><mo>(</mo><msub><mi>y</mi><mi>i</mi></msub><mo>)</mo></mrow></mfrac><mo>,</mo><mspace width="0.6em"/><msub><mi>y</mi><mi>i</mi></msub><mo>=</mo><mi>log</mi><mo>(</mo><mn>1</mn><mo>+</mo><msub><mi>c</mi><mi>i</mi></msub><mo>)</mo></mrow></math></div><span class="k">(5)</span></div>'+
  '</details>'+
  '<p><b>Años de las citas.</b> OpenAlex solo reporta citas por año desde 2012; para los años anteriores reconstruimos el año de cada cita a partir de los trabajos citantes (consultas por lotes de 100 trabajos). Cobertura agregada: '+pc(Q&&D.modelo_kernel.info_series?D.modelo_kernel.info_series.cobertura_agregada:0)+' de las citas; concordancia con los conteos anuales de OpenAlex para 2012–2025: '+pc(D.modelo_kernel.info_series?.B_vs_counts_by_year_2012_2025||0)+'.</p>'+
  pjMetodo()+'<p><b>Percentil del campo.</b> Posición de cada artículo entre todos los artículos del campo publicados el mismo año en OpenAlex (distribución completa de citas por año). En los artículos {{PAIS_ADJ_MPL}} de 2005–2014 (n = '+fmt(pm.n||0)+') la mediana es '+Math.round(100*(pm.mediana||0))+' '+ci((pm.mediana_IC95||[0,0]).map(v=>100*v),0)+' y el '+pc(pm.top10||0,1)+' '+cip(pm.top10_IC95||[0,0])+' está en el 10% mundial.</p>'+
  '<p><b>Perfiles de autor.</b> Fusionamos perfiles divididos de OpenAlex con reglas explícitas: mismo ORCID (R1, confianza alta); mismo nombre normalizado y un coautor en común (R2, alta); mismo nombre y la misma institución principal (R3, media); nombre compatible con coautor e institución en común (R4, media). Nunca fusionamos perfiles con ORCID distintos. Resultado: '+fmt(PM.perfiles)+' perfiles, '+fmt(PM.personas)+' personas, '+fmt(PM.fusionados)+' fusiones. También buscamos perfiles mezclados (nombres de pila incompatibles en un mismo perfil sin ORCID): '+PM.separados+' con evidencia suficiente para separarlos en esta versión.</p>'+
  tablaCalidad()+
  '<h2 id="limites"><span class="n">9</span>Método y limitaciones</h2>'+limites()+'<h3>Otras limitaciones</h3><ul class="lim"><li>OpenAlex no es exhaustivo: la cobertura de revistas latinoamericanas y de libros es menor que la de revistas indexadas internacionalmente, y las afiliaciones a veces faltan o están mal asignadas.</li><li>Las citas de OpenAlex son en promedio '+(RG.crossref?RG.crossref.razon.toFixed(2):"1.8")+' veces las de Crossref en una muestra estratificada (n = '+(RG.crossref?.n||280)+'; IC 95% '+ci(RG.crossref?.razon_IC95||[0,0])+'; correlación de Spearman '+CR.spearman.toFixed(2)+'): los niveles dependen de la fuente, aunque el orden casi no cambia.</li><li>El cuartil de revista usado para formar gemelos se calcula con el impacto actual de la revista, no con el de su año de publicación.</li><li>2026 es un año incompleto.</li><li>Las citas miden atención, no calidad ni utilidad social. Ninguna cifra de este sitio evalúa a personas.</li></ul>'+
  '<h2 id="nov"><span class="n">10</span>Novedades</h2>'+novedades()+
  cambios()+'<h2 id="datos"><span class="n">11</span>Datos y código</h2><ul class="dl"><li><a href="'+RAIZ+'datos/sitio.json" download>Datos del sitio (JSON)</a>: trabajos, autores, instituciones, posiciones del mapa, series anuales, gemelos y resultados de los modelos.</li><li><a href="'+RAIZ+'datos/tabla_maestra.csv" download>Tabla maestra de trabajos (CSV)</a>, con la fuente de cada dato.</li><li><a href="'+RAIZ+'datos/resultados.json" download>Resultados estadísticos (JSON)</a>: núcleo Π(k), modelo de aptitud, gemelos, colas, intervalos.</li><li><a href="'+RAIZ+'datos/codigo.zip" download>Código (ZIP)</a>: descarga, construcción, modelos, sitio y pruebas; se actualiza con <code>python3 actualizar.py</code>.</li><li><b>Reproducir todas las cifras</b>: <code>python3 reproducir.py</code> recalcula cada cifra a partir de los datos descargados, sin red y con semillas fijas, y compara con la versión publicada. Datos derivados: <a href="'+RAIZ+'datos/derivados/citas_por_anio.csv" download>citas por año</a>, <a href="'+RAIZ+'datos/derivados/kernel_acumulado.csv" download>kernel acumulado</a>, <a href="'+RAIZ+'datos/derivados/robustez_beta.csv" download>β en cada prueba de robustez</a>, <a href="'+RAIZ+'datos/derivados/colas_alternativas.csv" download>colas frente a alternativas</a> y el <a href="'+RAIZ+'datos/derivados/MANIFIESTO.json" download>manifiesto</a> (huellas SHA-256, semillas y versiones).</li></ul>'+
  '<h2 id="citar"><span class="n">12</span>Cómo citar</h2><div class="cite">Montiel, M. ('+(M.anio||2026)+'). <i>{{TITULO}}</i> (versión '+(M.version||"1.0")+') [sitio web y conjunto de datos]. Zenodo. '+(M.doi?'<a href="https://doi.org/'+M.doi+'">https://doi.org/'+M.doi+'</a>':"https://doi.org/10.5281/zenodo.XXXXXXX")+'</div>'+(M.doi_articulo2?'<div class="cite">Montiel, M. (2026). <i>Un mundo sin diferencias reproduce gran parte de la desigualdad de citas, pero no quién se queda arriba: evidencia preregistrada de la economía hecha en México</i> (versión 2.0) [preprint]. Zenodo. <a href="https://doi.org/'+M.doi_articulo2+'">https://doi.org/'+M.doi_articulo2+'</a></div>':'')+autoria()+
  '<h2 id="referencias"><span class="n">13</span>Referencias</h2><ol class="refs">'+Object.entries(REFS).sort((a,b)=>a[1][1].localeCompare(b[1][1])).map(([k,v])=>'<li id="ref-'+k+'">'+v[1]+(REFDOI[k]?' <a href="https://doi.org/'+REFDOI[k]+'">https://doi.org/'+REFDOI[k]+'</a>':REFISBN[k]?' ISBN '+REFISBN[k]+'.':"")+"</li>").join("")+"</ol>";
  const PIE=piePagina(M);
  if(PAGINA==="metodos"){
    $("cuerpo").innerHTML=CUERPO+'<h2 id="reportar"><span class="n">14</span>Reportar un dato</h2><p>Si un trabajo, una afiliación o una cita están mal, abre tu perfil en la <a href="'+RAIZ+'">portada</a> y pulsa «Reportar un error», del perfil o de cada trabajo. Las correcciones confirmadas entran en la actualización mensual. También hay <i>issues</i> públicos en el <a href="'+esc(M.repo||"https://github.com/incierto91/azarografia")+'">repositorio</a>.</p>'+veredictoMetodo()+vnMetodo()+otrasMetodo();
    $("pie").innerHTML=PIE;if(window.VIVO)VIVO.enlacesPie();indiceLateral();
    document.querySelectorAll(".fig3 .modes").forEach(m=>{m.outerHTML='<p class="small" style="text-align:center">Estas cuatro historias se pueden animar sobre la red en la <a href="'+RAIZ+'#fig1">portada</a>.</p>'});
    if($("rep3"))$("rep3").onclick=repetir;
    cuandoListo(()=>requestAnimationFrame(()=>{drawKernel($("f2"));drawFig3();drawBars();drawKacum();drawCcdfFit();drawImpacto();if(location.hash){const t=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(t)t.scrollIntoView()}}));
    let rt=0;addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{drawKernel($("f2"));drawFig3();drawBars();drawKacum();drawCcdfFit();drawImpacto()},200)});
    return}
  $("bienvenida").innerHTML="";$("cuerpo").innerHTML=portadaHTML(g,cm);$("pie").innerHTML=PIE;if(window.VIVO)VIVO.enlacesPie();
}
// ---------- portada corta (debajo de la red): tesis, tres cifras, cobertura y pie ----------
function portadaHTML(g,cm){const C=cm.valor||{},R2=g.R2||0,NE=g.no_explicada||0,p9=g.razon_p90_p10_mediana||0,ci9=g.razon_p90_p10_mediana_IC95||[0,0],ciR=g.R2_IC95||[0,0];
  return '<section class="portada">'+
   '<p class="tesisG">Cuando sale un artículo de {{CAMPO_CORTO}} en {{PAIS}} ya sabes el tema, la revista y quién lo firma. Con eso atinas a un tercio de sus citas. El resto llega sin avisar.</p>'+
   '<ul class="cifras">'+
    '<li><b>'+p9.toFixed(1)+'×</b><span class="l">Entre casi gemelos, al 10% de arriba le va '+Math.round(p9)+' veces mejor que al 10% de abajo.</span><span class="f">p90/p10 = '+p9.toFixed(1)+'× (IC 95% '+ci9[0].toFixed(1)+'–'+ci9[1].toFixed(1)+') · n = '+fmt(g.n||0)+' · mediana de razones entre gemelos · OpenAlex</span></li>'+
    '<li><b>'+pc(NE)+'</b><span class="l">El '+pc(NE)+' de lo que le pasa a un artículo no estaba escrito el día que salió.</span><span class="f">Lo visible al publicar explica '+pc(R2)+' (IC 95% '+pc(ciR[0])+'–'+pc(ciR[1])+') · n = '+fmt(g.n||0)+' · R² de log(1 + citas) · OpenAlex · Semantic Scholar: '+neFuentes()[0]+' sin explicar</span></li>'+
    '<li><b>'+pc(C.top1||0)+'</b><span class="l">El 1% más citado se lleva más de una cuarta parte de las citas. El promedio no describe a nadie.</span><span class="f">'+(100*(C.top1||0)).toFixed(1)+'% (IC 95% '+cip((cm.IC95||{}).top1||[0,0]).replace(/[\[\]%]/g,"")+'%) · n = '+fmt(cm.n||N)+' · bootstrap · OpenAlex</span></li>'+
   '</ul>'+
   '<p class="cobertura">'+fmt(N)+' trabajos y '+fmt(D.P.length)+' personas de {{CAMPO_CORTO}} en {{PAIS}} · OpenAlex.</p>'+
  '</section>'}
function otrasMetodo(){
  fetch("datos/otras/meta.json").then(r=>r.ok?r.json():null).then(m=>{const e=$("otrasMeta");if(m&&e)e.textContent=" A la fecha ("+m.fecha+"), el sitio revisó las obras de "+fmt(m.personas)+" personas y muestra "+fmt(m.obras)+" obras fuera del mapa."}).catch(()=>{});
  return '<h2 id="otras-obras"><span class="n">16</span>Otras obras de cada persona (fuera del mapa)</h2><p>El mapa tiene una regla fija: trabajos de economía (clasificados en Economía por OpenAlex, o de revistas de economía escritos por economistas), de tipo artículo, libro, capítulo, preprint, tesis, reporte o ponencia, con al menos una afiliación en México. Lo que una persona escribió fuera de esa regla existe igual. Cada perfil lo muestra aparte, como <b>otras obras</b>: título, año, revista, citas, enlace y motivo de exclusión (campo distinto, tipo excluido o versión sin afiliación en México).</p>'+
  '<p><b>No cambia nada.</b> Esas obras <b>no entran</b> en el '+((D.rigor||{}).gemelos||{}).razon_p90_p10_mediana.toFixed(1)+'×, el '+pc(((D.rigor||{}).gemelos||{}).no_explicada)+', el '+pc(((D.rigor||{}).concentracion_mx||{valor:{}}).valor.top1)+', los gemelos, el veredicto ni la calibración: todo se calcula solo sobre el mapa. <b>No hacemos</b> lo contrario: no reunimos perfiles por tener el mismo nombre, solo con un ORCID que los confirme. Se omiten paratextos y trabajos retractados. OpenAlex a veces mezcla homónimos: si algo no es tuyo, repórtalo.</p>'+
  '<p class="small">Fuente: OpenAlex (API pública, consulta <code>works?filter=author.id:…</code>); script <code>analisis/otras_obras.py</code>. OpenAlex limita el uso sin clave: la descarga avanza por lotes, primero las personas con afiliación en México y más trabajos en el mapa, y se reanuda donde se quedó; los perfiles que aún no se revisan lo dicen en su página.<span id="otrasMeta"></span></p>'}
function vnMetodo(){const V=D.vnmeta;if(!V)return "";const C=V.cal,p=x=>(100*x).toFixed(1)+" %",r=(t,k,cr)=>{const c=C[k];return '<tr><td>'+t+'</td><td>'+fmt(c.n)+'</td><td>'+(cr?p(c.crudo):'—')+'</td><td><b>'+p(c.v)+'</b> ['+p(c.ic[0])+'–'+p(c.ic[1])+']</td><td>'+p(c.meta)+'</td></tr>'};
  return '<h3 id="veredictos-nuevos">Veredictos nuevos: mil vidas paralelas</h3><p>Cada trabajo hasta 2016 con al menos 10 gemelos recibe, en cada vida paralela, las citas de un gemelo al azar. Son '+fmt(V.mundos)+' vidas por persona u obra. Los gemelos excluyen obras de coautores del mismo grupo (Louvain), para que nadie se compare consigo.</p>'+
  '<p>Seis veredictos: <b>Mil vidas paralelas</b> (citas totales), <b>Contra las probabilidades</b> (10 % superior), <b>Tu racha</b> (racha más larga sobre la mediana de los gemelos), <b>h en otros mundos</b>, <b>Despertar tardío</b> (lugar del trabajo más citado en la carrera) y <b>Tus gemelos con nombre</b> (tres gemelos con título y nombre públicos de OpenAlex).</p>'+
  '<p>Antes de calcular ninguno se fijó la prueba: cobertura del 80 % (o 10 % en la cola) con IC95 por grupos de coautoría. En crudo, solo «Despertar tardío» pasa. Los otros cinco pasan <b>solo recalibrados</b> contra autores comparables reales (validación cruzada de 5 pliegues por grupo de coautoría), y así se muestran. Donde no hay datos suficientes, no se muestra nada.</p>'+
  '<div class="tw"><table class="tabla"><caption><b>Tabla 10b.</b> Calibración de los veredictos nuevos. Personas elegibles: '+fmt(V.autores_elegibles)+' (6 trabajos o más); obras: '+fmt(V.obras)+'; carreras: '+fmt(V.carreras)+'.</caption><thead><tr><th></th><th>n</th><th>Crudo</th><th>Mostrado [IC95]</th><th>Meta</th></tr></thead><tbody>'+
  r("Mil vidas paralelas","mil_vidas",1)+r("Contra las probabilidades (persona)","contra_autor",1)+r("Contra las probabilidades (obra)","contra_obra",1)+r("Tu racha","racha",1)+r("h en otros mundos","h_otros_mundos",1)+r("Tus gemelos con nombre","gemelos_con_nombre",1)+
  '<tr><td>Despertar tardío (crudo)</td><td>'+fmt(C.despertar_tardio.n)+'</td><td><b>'+p(C.despertar_tardio.v)+'</b></td><td>['+p(C.despertar_tardio.ic[0])+'–'+p(C.despertar_tardio.ic[1])+']</td><td>'+p(C.despertar_tardio.meta)+'</td></tr></tbody></table></div>'+
  '<p class="small">Fuente: OpenAlex. Artículo y código: <a href="https://doi.org/10.5281/zenodo.24900946" rel="noopener">DOI 10.5281/zenodo.24900946</a>. Describe posiciones, no causas.</p>'}
function veredictoMetodo(){const V=D.veredicto;if(!V)return "";const T=V.calibracion,f=x=>x==null?"—":(100*x).toFixed(1)+" %";
  const fila=(k,v)=>'<tr><td>'+esc(k)+'</td><td>'+fmt(v.n)+'</td><td><b>'+f(v.cobertura)+'</b></td><td>'+f(v.por_encima)+'</td><td>'+f(v.por_debajo)+'</td></tr>';
  const bloque=(t,o)=>'<tr><th colspan="5" style="text-align:left;padding-top:10px">'+t+'</th></tr>'+Object.entries(o).filter(([k,v])=>v.n>=100).map(([k,v])=>fila(k,v)).join("");
  return '<h2 id="veredicto"><span class="n">15</span>Veredicto por trabajo y por persona</h2><p>Cada trabajo con al menos 10 gemelos recibe un <b>intervalo de predicción del 80 %</b> de sus citas, con el modelo de lo visible al publicar (el de la tesis: media de log(1 + citas) de sus gemelos sin incluirse, recalibrada y con efectos de época) y cuantiles empíricos de los residuos en log(1 + c) por subcampo, cuartil de revista y época. Todo es <b>fuera de muestra</b> (5 pliegues): ningún trabajo participa en su propio intervalo. Arriba del intervalo: «más de lo que se veía venir»; dentro: «lo que se veía venir»; abajo: «menos de lo que se veía venir». Es una cuenta, no un juicio.</p>'+
  '<p>Para una persona se suman las citas de sus trabajos de 3 años o más y se comparan con 4,000 simulaciones de esa suma, con cópula gaussiana que respeta la correlación entre sus trabajos (ρ = '+(T.personas.rho_entre_trabajos||0).toFixed(2)+', fuera de muestra); las colas se recalibran con las demás personas (conformal, 5 pliegues). Con menos de 3 años, o menos de 3 trabajos así: «aún es pronto». Si el intervalo de un trabajo es más ancho que el del 95 % de los demás: «sin información suficiente».</p>'+
  '<div class="tw"><table class="tabla"><caption><b>Tabla 10.</b> Cobertura fuera de muestra de los intervalos del 80 % (meta: 78–82 %). Trabajos con 3 años o más.</caption><thead><tr><th></th><th>n</th><th>Cobertura</th><th>Por encima</th><th>Por debajo</th></tr></thead><tbody>'+
  fila("Global",T.global)+bloque("Por subcampo",T.por_subcampo)+bloque("Por año de publicación",T.por_anio)+bloque("Por cuartil de revista",T.por_cuartil)+
  '<tr><th colspan="5" style="text-align:left;padding-top:10px">Personas (suma de citas)</th></tr><tr><td>3 o más trabajos de 3 años o más</td><td>'+fmt(T.personas.n_con_veredicto)+'</td><td><b>'+f(T.personas.cobertura)+'</b></td><td>—</td><td>—</td></tr></tbody></table></div>'+
  '<p class="small">Por los ceros, caer «por debajo» es menos frecuente que «por encima»: el intervalo no baja de 0. Trabajos de menos de 3 años: cobertura '+f(T.menos_de_3_anios.cobertura)+' (n = '+fmt(T.menos_de_3_anios.n)+'); por eso no reciben veredicto. Fuente: OpenAlex; script analisis/veredicto.py.</p>'+celdasFueraDeMeta(T)+gemelosDispersos()}
function celdasFueraDeMeta(T){const L=[];for(const g of ["por_subcampo","por_anio","por_cuartil"])for(const k in T[g]){const v=T[g][k];if(v.n>=200&&(v.cobertura<0.78||v.cobertura>0.82))L.push([k,v.n,v.cobertura])}
  if(!L.length)return "";return '<p class="small">Fuera de la meta de 78–82 %: '+L.map(x=>x[0]+' (n = '+fmt(x[1])+', '+(100*x[2]).toFixed(1)+' %)').join('; ')+'. Con ese n, la diferencia con 80 % cabe dentro del error de muestreo (dos errores estándar: ±'+L.map(x=>(200*Math.sqrt(0.16/x[1])).toFixed(1)).join(' y ±')+' puntos); no se recalibró a mano grupo por grupo.</p>'}
function gemelosDispersos(){const g=D.g;if(!g||!g.l)return '<p id="gdisp"></p>';let n=0,k=0;for(let i=0;i<g.l.length;i++)if(g.l[i]>=0){n++;if(g.p90[i]>=3*Math.max(g.p10[i],1)&&g.p90[i]-g.p10[i]>=10)k++}
  return '<p class="small">Bajo el veredicto puede aparecer «A muchos de tus casi gemelos, con lo mismo, les fue muy distinto». Solo sale si los datos lo sostienen: para un trabajo, que tenga al menos 10 gemelos, que el percentil 90 de sus citas sea al menos 3 veces el percentil 10 (tomando 1 si es 0) y que la diferencia sea de 10 citas o más; para una persona, que eso valga en al menos la mitad de sus trabajos con gemelos. Lo cumplen '+fmt(k)+' de '+fmt(n)+' trabajos con gemelos. Si no, la frase no aparece.</p>'}
function piePagina(M){const doi=M.doi?'https://doi.org/'+esc(M.doi):AM("datos");const u=(M||{}).donativos,repo=M.repo||"https://github.com/incierto91/azarografia";
  return '<nav class="pieN" aria-label="Pie de página"><a href="'+AM("")+'">Métodos</a><a href="'+RAIZ+'pulso/">Pulso</a><a href="#novedades">Novedades</a><a href="#buzon">Buzón</a><a href="'+AM("privacidad")+'">Privacidad</a><a href="'+esc(repo)+'" rel="noopener">Código</a><a href="'+RAIZ+'cambios/" title="Historial de versiones">v'+esc(M.version||"")+'</a>'+(M.doi_articulo?'<a href="https://doi.org/'+esc(M.doi_articulo)+'" rel="noopener">Artículo</a>':"")+(M.doi?'<a href="https://doi.org/'+esc(M.doi)+'" rel="noopener">Datos</a>':"")+
   '<span class="pieA">Mauricio Montiel · <a href="https://orcid.org/0009-0007-3344-6243" rel="noopener">ORCID</a> · datos al '+fechaCorta(M.fecha)+(u?' · <a class="kofi" href="'+esc(u)+'" target="_blank" rel="noopener">Ko-fi</a>':'')+'</span></nav>'}
// índice lateral de /metodos: se arma con los h2 (y las anclas clave de h3)
function indiceLateral(){const c=$("cuerpo");const hs=[...c.querySelectorAll("h2, h3#objeciones, h3#impacto, h3#privacidad, h3#cambios")];
  const slug=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40);
  hs.forEach(h=>{if(!h.id)h.id=slug(h.textContent)});
  const nav=document.createElement("nav");nav.id="toc";nav.setAttribute("aria-label","Índice");
  nav.innerHTML='<a class="tocH" href="'+RAIZ+'">← La red</a>'+hs.map(h=>'<a href="#'+h.id+'" class="'+(h.tagName==="H3"?"t3":"t2")+'">'+esc(h.textContent.replace(/^\d+/,""))+'</a>').join("");
  document.body.appendChild(nav);
  const links=[...nav.querySelectorAll("a[href^='#']")];const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){links.forEach(l=>l.classList.toggle("on",l.getAttribute("href")==="#"+e.target.id))}})},{rootMargin:"0px 0px -75% 0px"});hs.forEach(h=>io.observe(h))}
function csnTexto(m,w){if(!m||!m.alpha)return "";const ks=Object.keys(w),pass=ks.filter(k=>w[k].gof_p>=0.1).length,cut=ks.filter(k=>w[k].comparacion.potencia_con_corte.p<0.05).length,lnF=ks.filter(k=>w[k].comparacion.lognormal.R<0&&w[k].comparacion.lognormal.p<0.05).length;
  return "<p>En {{PAIS}} la cola (trabajos con al menos "+m.xmin+" citas, n = "+m.n_cola+") "+(m.gof_p>=0.05?"es compatible con":"se describe con")+" un ajuste de cola pesada (tipo Pareto) de exponente α = "+m.alpha.toFixed(2)+" (bondad de ajuste <i>p</i> = "+pg(m.gof_p)+(m.gof_p>=0.05?"), pero no":"; con el umbral del 5 % la prueba rechaza el ajuste de cola simple), y no")+" se distingue de una lognormal (<i>p</i> de Vuong = "+m.comparacion.lognormal.p.toFixed(2)+") y la prueba anidada favorece una Pareto con corte exponencial (potencia truncada) (<i>p</i> = "+m.comparacion.potencia_con_corte.p.toFixed(3)+"). En el mundo, el ajuste tipo Pareto pasa la prueba de ajuste en "+pass+" de "+ks.length+" cohortes; la lognormal ajusta significativamente mejor en "+lnF+" y la potencia con corte en "+cut+". Colas pesadas con un corte en el extremo son lo que se espera cuando el apego es sublineal y los artículos envejecen. La concentración extrema se sostiene en todas las muestras; la forma matemática exacta de la cola depende de la muestra.</p>"}
function tablaCalidad(){const Q=D.calidad_universo,CR=D.calidad_crossref,I=D.modelo_kernel.info_series||{};
  const r=(a,b)=>"<tr><td>"+a+"</td><td>"+b+"</td></tr>";
  return '<table class="dq"><caption><b>Tabla 2.</b> Calidad de los datos.</caption><thead><tr><th>Paso</th><th>Resultado</th></tr></thead><tbody>'+
  r("Trabajos con afiliación {{PAIS_ADJ_F}} descargados",fmt(Q.descargados_afiliacion_MX))+r("Candidatos de revistas {{PAIS_ADJ_FPL}} sin afiliación",fmt(Q.candidatos_revistas_MX_sin_afiliacion))+
  r("Recuperados por regla R1 / R2",fmt(Q.recuperados_R1)+" / "+fmt(Q.recuperados_R2))+r("Añadidos en la v1.4: revistas de economía en otro campo, de economistas",fmt((Q.origen_final||{}).hecho_en_mexico||0))+r("Excluidos por tipo no académico",fmt(Object.values(Q.excluidos_por_tipo).reduce((a,b)=>a+b,0)))+
  r("Versiones fusionadas (título y autor / DOI)",fmt(Q.fusiones_por_titulo_autor)+" / "+fmt(Q.fusiones_por_DOI))+r("Universo final",fmt(Q.universo_final))+
  r("Con DOI / con referencias",fmt(Q.con_doi)+" / "+fmt(Q.con_referencias))+r("Trabajos con años de cita reconstruidos",fmt(I.works_cubiertos||0))+
  r("Citas OpenAlex / Crossref (muestra n = "+(CR.con_crossref||CR.n)+")",CR.razon_total.toFixed(2)+"; Spearman "+CR.spearman.toFixed(2))+
  r("Personas con ORCID",fmt(D.personas_meta.con_orcid)+" de "+fmt(D.personas_meta.personas))+
  "</tbody></table>"+tablaFuentes()}
function tablaFuentes(){const F=D.fuentes_alt;if(!F||!F.length)return "";
  return '<table class="dq"><caption><b>Tabla 3.</b> Otras fuentes abiertas: cobertura, concordancia con OpenAlex y robustez de los resultados. Todas se consultaron sin clave ni registro; las que lo exigían o no respondían quedaron fuera.</caption><thead><tr><th>Fuente</th><th>Cobertura</th><th>Concordancia</th><th>Robustez</th></tr></thead><tbody>'+F.map(x=>"<tr>"+x.map(v=>"<td>"+esc(v)+"</td>").join("")+"</tr>").join("")+"</tbody></table>"}
function novedades(){const M=D.meta||{},nv=M.novedades;
  if(!nv||!nv.previa)return '<p>Esta es la primera versión pública de los datos ('+fechaLarga(M.fecha)+'). A partir de la siguiente actualización aquí aparecerán los trabajos nuevos y quién subió en la red.</p>';
  return '<p>Actualización del '+fechaLarga(M.fecha)+' (la anterior fue el '+fechaLarga(nv.previa)+'): <b>+'+fmt(nv.nuevos)+'</b> trabajos y <b>+'+fmt(nv.citas)+'</b> citas.</p>'+
   (nv.recientes&&nv.recientes.length?'<h3>Trabajos nuevos</h3><ul>'+nv.recientes.map(x=>"<li>"+esc(x[0])+" ("+esc(x[1])+")</li>").join("")+"</ul>":"")+
   (nv.suben&&nv.suben.length?'<h3>Quién recibió más citas nuevas</h3><ul>'+nv.suben.map(x=>"<li>"+esc(x[0])+": +"+fmt(x[1])+((x[1])===1?" cita":" citas")+"</li>").join("")+"</ul>":"")}
function drawBars(){
  const RG=D.rigor||{},g=RG.gemelos||{},vt=RG.ventaja_temprana||{};
  barChart($("f4"),[["Explicada por lo observable al nacer",g.R2,g.R2_IC95,"#1f5fa8"],["No explicada",g.no_explicada,g.no_explicada_IC95,"#0066cc"]]);
  barChart($("f5"),[["Si la posición temprana no importara",0.1,null,"#bbb"],["Modelo: aptitud igual para todos",vt.todos_iguales_P,null,"#7b9cc6"],["Datos reales",vt.P,vt.IC95,"#0066cc"]]);
}
function barChart(el,rows){if(!el)return;const [c,w,h]=canvas2d(el);const L=Math.min(250,w*0.42),R=50,top=18,bh=Math.min(34,(h-40)/rows.length-14);
  c.font="13px system-ui,-apple-system,sans-serif";c.textBaseline="middle";
  rows.forEach(([lab,v,ci_,col],k)=>{const y=top+k*(bh+18);const X=x=>L+x*(w-L-R);
    c.fillStyle="#333";c.textAlign="right";c.fillText(lab,L-10,y+bh/2);c.fillStyle="#eeebe2";c.fillRect(L,y,w-L-R,bh);c.fillStyle=col;c.fillRect(L,y,X(v||0)-L,bh);
    if(ci_){c.strokeStyle="#1c1d21";c.lineWidth=1.5;c.beginPath();c.moveTo(X(ci_[0]),y+bh/2);c.lineTo(X(ci_[1]),y+bh/2);c.moveTo(X(ci_[0]),y+4);c.lineTo(X(ci_[0]),y+bh-4);c.moveTo(X(ci_[1]),y+4);c.lineTo(X(ci_[1]),y+bh-4);c.stroke()}
    c.fillStyle="#1c1d21";c.textAlign="left";c.fillText(pc(v||0),X(Math.max(v||0,ci_?ci_[1]:0))+6,y+bh/2)});
  c.strokeStyle="#333";c.beginPath();const yb=top+rows.length*(bh+18)-10;c.moveTo(L,top-6);c.lineTo(L,yb);c.stroke();
  c.fillStyle="#555";c.font="11px system-ui,-apple-system,sans-serif";c.textAlign="center";for(const t of [0,0.25,0.5,0.75,1]){c.fillText(pc(t),L+t*(w-L-R),yb+10)}}

function pjMetodo(){const m=D.pj_meta;if(!m)return "";if(!D.pjG)return '<p id="pjm"></p>';const v=m.validacion_recalculo_directo||{},o=m.comparacion_openalex||{},s=m.sensibilidad_subcampo_vs_campo||{},mx=m.mexico||{};
  return '<p><b>Percentil justo.</b> Para cada trabajo calculamos p = (trabajos con menos citas + ½ de los empates) / n dentro del mismo subcampo de OpenAlex y año de publicación (artículos y revisiones juntos; otros tipos por separado), contra la distribución mundial completa ('+fmt(D.pjG.length)+' grupos; n mediana de comparación = '+fmt(m.n_comparacion.mediana)+', mínima = '+fmt(m.n_comparacion.min)+'). Si un subcampo tiene menos de 500 trabajos ese año subimos al campo completo y lo marcamos ('+fmt(m.cobertura.campo)+' trabajos); nunca mezclamos campos. Error estándar máximo por tamaño del grupo: '+(100*m.error_estandar.max).toFixed(1)+' puntos. '+
  (v.n?'Validación: al recontar directamente en OpenAlex una muestra estratificada (n = '+v.n+') la diferencia mediana fue '+(100*v.dif_abs_mediana).toFixed(1)+' puntos (máxima '+(100*v.dif_abs_max).toFixed(1)+'). ':'')+
  'No usamos el percentil que publica OpenAlex: asigna 0 a '+pc(o.openalex_cero_con_citas||0)+' de los trabajos con citas (Spearman con el nuestro '+(o.spearman||0).toFixed(2)+'). Frente al percentil de todo el campo, el de subcampo cambia la pertenencia al 10% superior en '+pc(s.cambia_top10||0,1)+' de los artículos. En {{PAIS}} (n = '+fmt(mx.n)+') la mediana del percentil justo es '+Math.round(100*mx.mediana)+' '+ci((mx.mediana_IC95||[0,0]).map(v=>100*v),0)+' y el '+pc(mx.top10,1)+' '+cip(mx.top10_IC95||[0,0])+' está en el 10% superior de su subcampo y año.</p>'}

function limites(){const RG=D.rigor||{},CS=(D.csn||{}).mx_todos||{},PM=D.personas_meta||{},Q=D.calidad_universo||{},I=(D.modelo_kernel||{}).info_series||{};
  const it=(t,b)=>'<h3>'+t+'</h3><p>'+b+'</p>';
  return it("Cobertura de OpenAlex","OpenAlex es un índice abierto y grande, pero no exhaustivo. Cubre mejor las revistas internacionales en inglés que las revistas latinoamericanas, los libros y los capítulos; algunas afiliaciones faltan o están mal asignadas. Por eso recuperamos trabajos de revistas {{PAIS_ADJ_FPL}} sin afiliación con reglas explícitas (Tabla 2) y contrastamos con Crossref, Semantic Scholar y SciELO {{PAIS}} (Tabla 3). Los conteos de citas cambian según la fuente: el orden se conserva mejor que los niveles.")+
  it("Citas antes de 2012","OpenAlex solo publica citas por año desde 2012. Para años anteriores reconstruimos el año de cada cita a partir de los trabajos citantes"+(I.cobertura_agregada?" (cobertura agregada: "+pc(I.cobertura_agregada)+" de las citas)":"")+". Las referencias antiguas están peor digitalizadas, así que las citas de trabajos viejos tienden a estar subcontadas, y las del año en curso están incompletas.")+
  it("Desambiguación de autores","Las personas se reconstruyen a partir de los perfiles algorítmicos de OpenAlex, fusionados con reglas documentadas (Métodos) y nunca con ORCID distintos: "+fmt(PM.perfiles||0)+" perfiles se agrupan en "+fmt(PM.personas||0)+" personas, "+fmt(PM.con_orcid||0)+" con ORCID. Aun así puede haber perfiles divididos u homónimos mezclados; cada perfil tiene un botón para reportarlo y las correcciones confirmadas se aplican en la actualización mensual.")+
  it("Ajuste de cola pesada (tipo Pareto)",(CS.alpha?"La cola de citas "+(CS.gof_p>=0.05?"es compatible con":"se describe con")+" una cola tipo Pareto (α = "+CS.alpha.toFixed(2)+", c<sub>min</sub> = "+CS.xmin+", n de la cola = "+CS.n_cola+", bondad de ajuste p = "+pg(CS.gof_p)+(CS.gof_p>=0.05?"":"; con el umbral del 5 % la prueba rechaza el ajuste de cola simple")+"), y no se distingue estadísticamente de una lognormal, y una Pareto con corte exponencial (potencia truncada) ajusta mejor. ":"")+"Decimos «colas pesadas» con esa salvedad: la concentración extrema está bien medida; la forma matemática exacta de la cola depende de la muestra ("+ref("csn")+").")+
  it("Lecturas relacionadas","El impacto de un artículo dentro de una carrera es en buena parte aleatorio ("+ref("sinatra")+"); la atención a los trabajos decae con el tiempo de forma regular ("+ref("candia")+"), y muchas influencias reales no se citan ("+ref("meng")+"), así que las citas son un indicador incompleto. El cálculo es reproducible con herramientas abiertas, en la línea de "+ref("gates")+".")+
  '<h3>Lo que este sitio NO afirma</h3><ul class="lim"><li>No afirma que las citas sigan una Pareto pura (la potencia truncada y la lognormal ajustan igual o mejor; Tabla 4) ni que todo sea azar: la aptitud de cada trabajo pesa más que el apego (Tabla 5).</li><li>No mide la calidad, el valor ni el mérito de ninguna persona o artículo: las citas miden atención, no calidad.</li><li>No es una evaluación institucional, un ranking oficial ni un documento con validez ante el SNII, la SECIHTI o cualquier institución.</li><li>No afirma causalidad: el apego preferencial, los gemelos y el modelo de aptitud describen regularidades y cotas, no por qué un artículo concreto recibió sus citas.</li><li>No afirma que la cola tipo Pareto sea la forma exacta de la distribución.</li><li>No predice el futuro de un artículo: el modelo de «ventaja temprana» no pasó la validación de calibración fuera de muestra y por eso no se publican probabilidades individuales.</li><li>No recomienda cómo «ganarle» al efecto Mateo: lo describe como una regularidad de los sistemas de citas.</li></ul>'}
function cambios(){const C=((D.meta||{}).cambios)||[];if(!C.length)return "";
  return '<h3 id="cambios">Registro de cambios</h3><ul class="lim">'+C.map(c=>'<li><b>'+esc(c.version)+'</b> ('+fechaLarga(c.fecha)+'): '+esc(c.cambios)+'</li>').join("")+'</ul>'}
function autoria(){const M=D.meta||{};return '<h3>Autoría</h3><p>Concepción, datos, análisis y sitio: <b>Mauricio Montiel</b>, ingeniero en finanzas (UPP) y maestro en economía aplicada (El Colef). <a href="https://orcid.org/0009-0007-3344-6243" rel="noopener">ORCID 0009-0007-3344-6243</a>.</p>'+
  '<p class="small">'+(M.doi_articulo2?'Artículo v2.0 (mil vidas paralelas, preregistrado): <a href="https://doi.org/'+esc(M.doi_articulo2)+'" rel="noopener">https://doi.org/'+esc(M.doi_articulo2)+'</a> · ':'')+(M.doi_articulo?'Artículo v1: <a href="https://doi.org/'+esc(M.doi_articulo)+'" rel="noopener">https://doi.org/'+esc(M.doi_articulo)+'</a> · ':'')+'DOI del conjunto de datos y del código: '+(M.doi?'<a href="https://doi.org/'+esc(M.doi)+'" rel="noopener">https://doi.org/'+esc(M.doi)+'</a>':'<i>pendiente (se asignará en Zenodo)</i>')+' · Repositorio de código y datos: '+(M.repo?'<a href="'+esc(M.repo)+'" rel="noopener">'+esc(M.repo)+'</a>':'<i>pendiente</i>')+' · Datos de base: OpenAlex (CC0).</p>'+
  '<h3 id="privacidad">Privacidad (LFPDPPP)</h3><p class="small">Sin anuncios, sin rastreadores de terceros, sin cookies de seguimiento. '+(M.analitica?'Las visitas se miden con Cloudflare Web Analytics, sin cookies ni datos personales.':'Sin analítica de visitas; si se activa, será Cloudflare Web Analytics, sin cookies.')+' Lo que sigues se guarda solo en tu navegador. Contamos visitas en totales diarios: personas distintas por día, páginas vistas, origen (?ref= o el sitio que te enlazó), país y ciudad. Para no contarte dos veces usamos un código irreversible que cambia cada día y se borra al día siguiente. No guardamos tu IP, no usamos cookies para contarte y no te identificamos. Dejamos fuera a los bots y a quienes mantienen el sitio. Con «No rastrear» no se cuenta.</p>'+
  '<p class="small"><b>Responsable:</b> Mauricio Montiel, persona física, contacto <a href="mailto:'+esc(M.privacidad||"montiel.caos@gmail.com")+'">'+esc(M.privacidad||"montiel.caos@gmail.com")+'</a>. <b>Datos, solo si tú los das:</b> tu correo, para las novedades o los avisos mensuales que elijas, con doble confirmación; tu ORCID iD y nombre, si reclamas tu perfil; lo que escribas en el buzón y un correo opcional para responderte. Contra abusos se guarda una huella cifrada de la IP, que cambia cada día. No pedimos datos sensibles ni los vendemos o compartimos, salvo con el encargado que los aloja: Cloudflare (sitio, base de datos y envío de correos). <b>Derechos ARCO y revocación:</b> cada correo trae un enlace de baja en un clic. Para acceder, rectificar, cancelar u oponerte, o revocar tu consentimiento, escribe al contacto: respondemos en máximo 20 días hábiles. Los datos de suscripción se borran al darte de baja (queda la constancia de la baja). Los mensajes del buzón se conservan hasta 12 meses. Los cambios a este aviso se publican aquí con su fecha (versión 2026-12-05).</p>'}

function kacumHTML(){const KA=D.kacum,RB=D.robustez||{};if(!KA)return "";const P=KA.paneles;
  return '<figure class="wide"><div class="smult">'+P.map((p,i)=>'<div><div class="smt"><b>'+esc(p.panel)+'</b><br>pendiente '+p.pendiente.toFixed(2)+' '+ci(p.pendiente_IC95)+(p.pendiente_k5?' · k ≥ 5: '+p.pendiente_k5.toFixed(2)+' '+ci(p.pendiente_k5_IC95):'')+'</div><canvas class="ch sm" id="fk'+i+'"></canvas></div>').join("")+'</div><figcaption><b>Figura 5b.</b> Kernel acumulado κ(<i>k</i>) = Σ<sub>1 ≤ <i>k′</i> ≤ <i>k</i></sub> Π(<i>k′</i>) ('+ref("jnb")+'), con la tasa relativa de citas nuevas controlada por edad y año. Puntos: estimación; líneas de referencia: pendiente 1 (gris, sin apego: todos reciben lo mismo) y pendiente 2 (negra punteada, apego lineal de Barabási y Albert); banda gris: 95% de 50 réplicas con las citas nuevas barajadas entre trabajos de la misma edad, año y subcampo (nulo sin apego). Pendiente ajustada por mínimos cuadrados ponderados en 1 ≤ <i>k</i> ≤ <i>k</i><sub>99</sub> (percentil 99 de <i>k</i>; solo valores con n ≥ 20) con IC 95% por bootstrap por trabajo (B = 100). n: '+P.map(p=>esc(p.panel)+" "+fmt(p.n_obs)+" obs.").join("; ")+' Si Π(<i>k</i>) ∝ <i>k</i><sup>β</sup>, la pendiente es β + 1. Aquí queda entre 1 y 2 en todos los paneles y muy por encima del nulo barajado (≈ 1): ponderada por n (dominada por los trabajos con pocas citas) es '+P.map(p=>p.pendiente.toFixed(2)).join(", ")+'; para k ≥ 5 (16 puntos espaciados logarítmicamente, sin ponderar) sube a '+P.map(p=>p.pendiente_k5.toFixed(2)).join(", ")+', cerca del apego lineal en la cola. '+(RB.nulo_barajado?'Un nulo más exigente, que baraja los años de las citas entre trabajos de la misma cohorte (conserva el grado final de cada uno y el total de citas de cada año), reproduce la curva: pendiente '+RB.nulo_barajado.kappa_pendiente_nulo_media.toFixed(2)+' frente a '+RB.nulo_barajado.kappa_pendiente_observada.toFixed(2)+' observada. ':'')+'Es apego aparente: no separa la aptitud persistente de cada trabajo; al controlarla con efectos aleatorios (sección 5) el efecto puro baja a β = '+(((D.beta_re||{}).beta)||((D.modelo_aptitud||{}).beta_modelo)||0).toFixed(2)+'.</figcaption></figure>'}
function drawKacum(){const KA=D.kacum;if(!KA)return;KA.paneles.forEach((p,i)=>{const el=$("fk"+i);if(!el)return;const k1=p.kappa[0]||1e-3;const x1=p.k[p.k.length-1];
  const ys=p.kappa.concat(p.nulo_hi).filter(v=>v>0);
  logPlot(el,{x0:0.8,x1:x1*1.25,y0:Math.min(...ys)*0.6,y1:Math.max(...ys,k1*x1*x1)*1.6,xl:"citas acumuladas, k",yl:"κ(k)",
    series:[{band:p.k.map((k,j)=>[k,Math.max(1e-6,p.nulo_hi[j]),Math.max(1e-6,p.nulo_lo[j])]),color:"#cfcac0",alpha:0.8},
      {pts:[[1,k1],[x1,k1*x1]],color:"#999",width:1.4},{pts:[[1,k1],[x1,k1*x1*x1]],color:"#1c1d21",width:1.4,dash:[5,4]},
      {dots:true,pts:p.k.map((k,j)=>[k,Math.max(1e-6,p.kappa[j]),2.8]),color:"#1f5fa8"}]})})}
function ccdfFitHTML(){const m=(D.csn||{}).mx_todos;if(!m||!m.alpha)return "";
  return '<figure><canvas class="ch" id="f6"></canvas><figcaption><b>Figura 4.</b> Distribución complementaria acumulada de citas de los '+fmt(N)+' trabajos del mapa, P(X ≥ x), con todos los valores observados (sin agrupar en intervalos; '+ref("csn")+'). Recta: ajuste de cola pesada (tipo Pareto) discreto, ajustado por máxima verosimilitud, sólida desde <i>x</i><sub>min</sub> = '+m.xmin+' (n de la cola = '+m.n_cola+') y punteada hacia atrás, donde no se ajustó (zona sombreada). α̂ = '+m.alpha.toFixed(2)+' '+ci(m.alpha_ic95)+' (bootstrap); bondad de ajuste (KS) <i>p</i> = '+pg(m.gof_p)+'; frente a lognormal <i>R</i> = '+m.comparacion.lognormal.R.toFixed(2)+' (<i>p</i> = '+m.comparacion.lognormal.p.toFixed(2)+'); frente a potencia con corte exponencial <i>p</i> = '+m.comparacion.potencia_con_corte.p.toFixed(3)+'. Lectura: cola pesada, '+(m.gof_p>=0.05?'compatible con una cola tipo Pareto':'con rechazo del ajuste de cola simple al 5 %')+', no distinguible de lognormal; el corte exponencial ajusta mejor.</figcaption></figure>'}
function drawCcdfFit(){const el=$("f6");const m=(D.csn||{}).mx_todos;if(!el||!m)return;const R=D.nodes.map(n=>n[4]).filter(v=>v>=1).sort((a,b)=>a-b);const n=D.nodes.length;
  const pts=[];for(let i=0;i<R.length;i++){if(i===0||R[i]!==R[i-1])pts.push([R[i],(R.length-i)/n])}
  const pmin=R.filter(v=>v>=m.xmin).length/n,xm=R[R.length-1];const f=x=>pmin*Math.pow(x/m.xmin,1-m.alpha);
  logPlot(el,{x0:0.8,x1:xm*1.5,y0:0.5/n,y1:1,xl:"citas, x",yl:"P(X ≥ x)",yf:v=>v>=0.01?pc(v):(100*v).toFixed(v<0.001?2:1)+"%",shade:[0.8,m.xmin],shadeL:"no ajustado",
    notes:["α̂ = "+m.alpha.toFixed(2)+" "+ci(m.alpha_ic95),"xmin = "+m.xmin+" · n cola = "+m.n_cola,"KS p = "+pg(m.gof_p),"vs lognormal R = "+m.comparacion.lognormal.R.toFixed(2)+" (p = "+m.comparacion.lognormal.p.toFixed(2)+")","vs corte exp. p = "+m.comparacion.potencia_con_corte.p.toFixed(3)],
    series:[{dots:true,pts:pts.map(p=>[p[0],p[1],1.8]),color:"#1c1d21"},{pts:[[1,f(1)],[m.xmin,f(m.xmin)]],color:"#0066cc",width:1.6,dash:[5,4]},{pts:[[m.xmin,f(m.xmin)],[xm,f(xm)]],color:"#0066cc",width:2}]})}

// ---------- Sección 7: pruebas contra la tesis (datos/robustez.json, analisis/robustez.py) ----------
function neFuentes(){const G=(((D.robustez||{}).otras_fuentes||{}).robustez_gemelos)||{};const a=(G.s2||{}).frac_no_explicada,b=(G.oa_s2||{}).frac_no_explicada;return [a==null?"—":Math.round(100*a)+"%",b==null?"—":Math.round(100*b)+"%"]}
function robustezHTML(){const R=D.robustez;if(!R)return "";const RG=D.rigor||{},g=RG.gemelos||{},FA=(R.otras_fuentes||{}),S2=(FA.robustez_csn||{}).s2||{},cr=(FA.crossref||{}),NB=R.nulo_barajado,M=R.modelo;
  const f2=x=>x==null?"—":x.toFixed(2),pv=p=>p<0.001?"p < 0.001":"p = "+(p<0.01?p.toFixed(3):p.toFixed(2));
  const cel=(x,alt)=>{const c=x.comparacion[alt];if(!c)return "<td>—</td>";const w=x.gana[alt];const lab=w==="potencia"?"potencia":w==="empate"?"empate":(alt==="lognormal"?"lognormal":alt==="exponencial"?"exponencial":"truncada");return '<td class="'+(w==="potencia"?"ok":w==="empate"?"":"no")+'">'+lab+' ('+pv(c.p)+')</td>'};
  const fila=(nm,x)=>'<tr><td>'+nm+'</td><td>'+fmt(x.n_cola)+'</td><td>'+f2(x.alpha)+'</td><td>'+x.xmin+'</td>'+cel(x,"exponencial")+cel(x,"lognormal")+cel(x,"potencia_con_corte")+'</tr>';
  const C=R.colas,sub=Object.keys(C).filter(k=>k.startsWith("subcampo_")),pub=Object.keys(C).filter(k=>k.startsWith("publicados_"));
  const mund=Object.entries(R.mundo_por_anio),pierde=mund.filter(([y,x])=>x.gana.lognormal==="lognormal").map(([y])=>y),pierdeC=mund.filter(([y,x])=>x.gana.potencia_con_corte==="potencia_con_corte").map(([y])=>y);
  const xmLN=R.xmin_fijos.filter(x=>x.gana.lognormal==="lognormal").map(x=>x.xmin);
  const t4='<table class="rob rob4"><caption><b>Tabla 4.</b> La cola frente a otras distribuciones ('+ref("csn")+'; prueba de Vuong para no anidadas, razón de verosimilitud χ² para la potencia truncada). En cada celda gana la distribución indicada si <i>p</i> &lt; 0.1; «empate» = los datos no las distinguen.</caption><thead><tr><th>Conjunto</th><th>n cola</th><th>α̂</th><th>x<sub>min</sub></th><th>vs exponencial</th><th>vs lognormal</th><th>vs potencia truncada</th></tr></thead><tbody>'+
    fila("{{PAIS}}, todos los trabajos",C.todos)+fila("{{PAIS}}, sin autocitas (serie por año)",C.sin_autocitas_serieB)+sub.map(k=>fila("Subcampo: "+esc(k.slice(9)),C[k])).join("")+pub.map(k=>fila("Publicados "+k.slice(11),C[k])).join("")+
    R.xmin_fijos.map(x=>fila("x<sub>min</sub> fijo = "+x.xmin,x)).join("")+mund.map(([y,x])=>fila("Mundo, "+esc(D.meta.campo?D.meta.campo.corto:"")+" "+y,x)).join("")+
    (S2.alpha?'<tr><td>Semantic Scholar (submuestra con DOI)</td><td>'+fmt(S2.n_cola)+'</td><td>'+f2(S2.alpha)+'</td><td>'+S2.xmin+'</td><td class="ok">potencia</td><td class="'+(S2.lognormal_p<0.1&&S2.lognormal_R<0?"no":"")+'">'+(S2.lognormal_p<0.1&&S2.lognormal_R<0?"lognormal":"empate")+' ('+pv(S2.lognormal_p)+')</td><td class="'+(S2.corte_p<0.1?"no":"")+'">'+(S2.corte_p<0.1?"truncada":"empate")+' ('+pv(S2.corte_p)+')</td></tr>':"")+'</tbody></table>';
  const mf=(nm,x,extra)=>'<tr><td>'+nm+'</td><td>'+f2(x.beta)+(x.IC95?' '+ci(x.IC95):'')+'</td><td>'+(x.LR_contra_completo!=null?fmt(x.LR_contra_completo):"—")+'</td><td>'+(x.dAIC!=null?fmt(x.dAIC):"—")+'</td><td>'+extra+'</td></tr>';
  const t5='<table class="rob"><caption><b>Tabla 5.</b> Modelos de la dinámica de citas: tasa = aptitud · año · edad · (k + 1)<sup>β</sup>, con aptitud Gamma ('+ref("hhg")+'; familia de '+ref("bb")+' y '+ref("wsb")+'). LR = 2 × diferencia de log-verosimilitud frente al modelo completo; ΔAIC &gt; 10 = el modelo restringido pierde claramente. n = '+fmt(M.aptitud_y_apego.n_obs)+' observaciones trabajo-año.</caption><thead><tr><th>Modelo</th><th>β</th><th>LR</th><th>ΔAIC</th><th>Lectura</th></tr></thead><tbody>'+
    mf("Aptitud + apego (completo)",M.aptitud_y_apego,"el mejor de los cuatro")+mf("Solo aptitud, sin apego (β = 0)",M.solo_aptitud_beta0,"pierde; pero en el nulo sin apego este LR ya vale "+fmt(NB.LR_solo_aptitud_nulo_media)+" (máximo "+fmt(NB.LR_solo_aptitud_nulo_max)+"), así que solo el exceso indica apego")+
    mf("Apego lineal de Barabási–Albert con aptitud (β = 1)",M.apego_lineal_beta1,"pierde: el apego es mucho menor que lineal")+mf("Apego sin aptitud (todos iguales)",M.apego_sin_aptitud,"pierde por mucho: las diferencias entre trabajos son indispensables")+
    '<tr><td>Nulo barajado ('+NB.n+' réplicas; conserva grados y tiempos, sin apego)</td><td>'+f2(NB.beta_media)+' ['+NB.beta_rango.map(f2).join(", ")+']</td><td>—</td><td>—</td><td>el estimador da β ≈ '+f2(NB.beta_media)+' aun sin apego; exceso observado '+f2(NB.exceso_beta)+' '+ci(NB.exceso_beta_IC95_aprox)+'; el observado supera a las '+NB.n+' réplicas (p empírico = '+f2(NB.p_empirico_beta)+')</td></tr></tbody></table>';
  const V=R.ventanas,SB=R.subcampos,MU=R.muestra,DS=R.desambiguacion,CO=R.concentracion,AU=R.sin_autocitas;
  const bl=o=>Object.entries(o).map(([k,x])=>esc(k)+": "+f2(x.beta)).join("; ");
  const ok='<td class="ok">se sostiene</td>',no='<td class="no">no se sostiene</td>',pa=t=>'<td class="pa">'+t+'</td>',na='<td>—</td>';
  const r=(t,a,b,c,nota)=>'<tr><td>'+t+'</td>'+a+b+c+'<td>'+nota+'</td></tr>';
  const t6='<table class="rob"><caption><b>Tabla 6.</b> Qué se sostiene y qué no. Cola pesada: afirmación (b). Apego: <i>Π(k)</i> crece con <i>k</i> (β &gt; 0), la prueba de la Sección 5. Gemelos: afirmación (a). La afirmación (c) tiene su propia prueba (Figura 7). Las cifras salen de <code>datos/robustez.json</code>.</caption><thead><tr><th>Prueba</th><th>Cola pesada</th><th>Apego</th><th>Gemelos</th><th>Cifras</th></tr></thead><tbody>'+
    r("Ventanas de años de cita",ok,pa("signo sí, magnitud no"),na,"β por ventana: "+bl(V)+"; α por periodo de publicación: "+pub.map(k=>k.slice(11)+" "+f2(C[k].alpha)).join(", "))+
    r("Sin autocitas ("+pc(AU.autocitas.proporcion,1)+" de las citas)",ok,ok,na,"β = "+f2(AU.modelo.beta)+" "+ci(AU.modelo.IC95)+"; 1% más citado: "+pc(CO.trabajos_serieB_sin_autocitas.top1,1)+" sin autocitas frente a "+pc(CO.trabajos_serieB_con_autocitas.top1,1)+" con ellas")+
    r("Por subcampo",ok,ok,na,"β: "+bl(SB)+"; α: "+sub.map(k=>esc(k.slice(9))+" "+f2(C[k].alpha)).join(", "))+
    r("Umbral x<sub>min</sub> distinto",ok,na,na,"α va de "+f2(R.xmin_fijos[0].alpha)+" (x<sub>min</sub> = "+R.xmin_fijos[0].xmin+") a "+f2(R.xmin_fijos[R.xmin_fijos.length-1].alpha)+" (x<sub>min</sub> = "+R.xmin_fijos[R.xmin_fijos.length-1].xmin+"); siempre le gana a la exponencial. La <b>Pareto pura no se sostiene</b>: la truncada gana casi siempre y la lognormal gana con x<sub>min</sub> ≤ "+(xmLN.length?Math.max(...xmLN):"—"))+
    r("Otra fuente: Semantic Scholar (submuestra)",ok,na,ok,"α = "+f2(S2.alpha)+" ("+(S2.lognormal_p<0.1&&S2.lognormal_R<0?"lognormal gana":"lognormal y cola no se distinguen")+"); gemelos: "+neFuentes()[0]+" de la varianza de log(1 + citas) no explicada con S2 frente a "+neFuentes()[1]+" con OpenAlex; Spearman S2–OpenAlex = "+f2((FA.semantic_scholar||{}).spearman))+
    r("Otra fuente: Crossref (n = "+fmt(cr.n||0)+")",ok,na,na,"OpenAlex cuenta "+f2(cr.razon)+"× las citas de Crossref "+ci(cr.razon_IC95||[0,0])+": los niveles cambian, el orden se mantiene")+
    r("Reglas de desambiguación",ok,na,na,"1% de personas más citado: "+pc(DS.perfiles_openalex_sin_fusionar.top1,1)+" (perfiles sin fusionar), "+pc(DS.reglas_del_sitio.top1,1)+" (reglas del sitio), "+pc(DS.agresiva_inicial_y_apellido.top1,1)+" (fusión agresiva por inicial y apellido)")+
    r("Tamaño de muestra (25% y 50% de los trabajos, 3 sorteos)",pa("sí; α inestable"),ok,na,"β: "+Object.entries(MU).map(([f,L])=>Math.round(100*f)+"%: "+L.map(x=>f2(x.beta)).join(", ")).join("; ")+"; α: "+Object.entries(MU).map(([f,L])=>L.map(x=>f2(x.alpha)).join(", ")).join("; "))+
    r("Nulo que conserva grados y tiempos",na,pa("crecimiento de Π(k): no prueba apego; apego propio pequeño"),na,"pendiente de κ(k): nulo "+f2(NB.kappa_pendiente_nulo_media)+" frente a "+f2(NB.kappa_pendiente_observada)+" observada; β: nulo "+f2(NB.beta_media)+" frente a "+f2(M.aptitud_y_apego.beta)+" (exceso "+f2(NB.exceso_beta)+")")+
    r("Gemelos (intervalo por bootstrap)",na,na,ok,"lo visible al nacer explica "+pc(g.R2||0)+" ["+(g.R2_IC95||[0,0]).map(x=>Math.round(100*x)).join(", ")+"]%; razón p90/p10 entre gemelos: "+(g.razon_p90_p10_mediana||"—")+" (mediana)")+'</tbody></table>';
  const RS=D.resumen_r2||null,AD=D.auditoria||null,TL=D.taleb||null;
  const t8=(TL&&AD)?(()=>{const G_=TL.gemelos_media_sin_el_propio,RV=TL.ridge_visible_cv5,RT=TL.ridge_visible_temporal,f=x=>x==null?"—":f2(x),
    fila=(nm,k,fn)=>'<tr><td>'+nm+'</td><td>'+fn(G_)+'</td><td>'+fn(RV)+'</td><td>'+fn(RT)+'</td></tr>';
    return '<table class="rob"><caption><b>Tabla 8.</b> El «ataque de Taleb»: con colas gruesas, R² y varianzas informan poco, así que medimos lo mismo de otras formas. Tres predictores de lo que se ve al publicar, siempre fuera de muestra: la media de sus gemelos sin el propio trabajo (la del R² publicado); una regresión ridge con todas las variables visibles, validada en 5 pliegues; y la misma validada en el tiempo (entrena con el pasado, predice 2009–2016). Top 10% y 1% dentro de cada año de publicación. Fuente: <code>datos/taleb.json</code>.</caption><thead><tr><th>Medida</th><th>Gemelos</th><th>Ridge, 5 pliegues</th><th>Ridge, temporal</th></tr></thead><tbody>'+
    fila("R² en log(1 + citas) (la escala del 35% publicado)",0,x=>f(x.R2_log1p))+fila("R² en citas (niveles)",0,x=>f(x.R2_niveles_citas))+fila("Spearman² (rangos)",0,x=>f(x.spearman_al_cuadrado))+
    fila("Pseudo-R² de regresión cuantílica, mediana",0,x=>f(x.pseudoR2_cuantil_50))+fila("Pseudo-R² de regresión cuantílica, p90",0,x=>f(x.pseudoR2_cuantil_90))+
    fila("Top 10%: AUC",0,x=>f(x.top10.AUC))+fila("Top 10%: de los que el modelo pone arriba, cuántos lo están",0,x=>pc(x.top10.precision_a_k))+
    fila("Top 1%: AUC",0,x=>f(x.top1.AUC))+fila("Top 1%: de los que el modelo pone arriba, cuántos lo están",0,x=>pc(x.top1.precision_a_k))+'</tbody></table>'+
    '<p>Todas las medidas que son fracciones quedan por debajo de la mitad. Aun así, lo visible <i>ordena</i> bastante bien (AUC de '+f2(G_.top10.AUC)+' a '+f2(RT.top1.AUC)+'), y un modelo más rico llega a R² de '+f2(RV.R2_log1p)+' en 5 pliegues y '+f2(RT.R2_log1p)+' en el tiempo. No acierta a los grandes éxitos: de los trabajos que pone en el 1% superior, solo '+pc(RV.top1.precision_a_k)+' lo están.</p>'})():"";
  const t9=AD?(()=>{const S=AD.especificaciones_resumen,C=AD.cobertura,E=AD.edad;
    return '<table class="rob"><caption><b>Tabla 9.</b> Auditoría adversaria: el R² de gemelos (escala log(1 + citas)) en submuestras y con otras definiciones. Fuente: <code>datos/auditoria.json</code>.</caption><thead><tr><th>Prueba</th><th>n</th><th>R²</th></tr></thead><tbody>'+
    [["Oficial",AD.oficial],["Solo en español",C.es],["Solo en inglés",C.en],["Con DOI",C.con_doi],["Sin DOI",C.sin_doi],["Solo con afiliación en México",C.solo_afiliacion_mx],["Semantic Scholar (su propia cuenta de citas)",C.s2_subconjunto],
     ["Edad ≥ 20 años",E.edad_20_o_mas],["Ventana fija: citas 2016–2026 de trabajos de 2006–2012",E.ventana_fija_citas_2016_2026_publicados_2006_2012]].filter(x=>x[1]).map(([t,x])=>'<tr><td>'+t+'</td><td>'+fmt(x.n)+'</td><td>'+(x.R2==null?"—":f2(x.R2))+'</td></tr>').join("")+
    '<tr><td>'+S.n_especificaciones+' definiciones de gemelos (cada nivel solo, combinaciones; mínimo de 5, 10 o 20 gemelos)</td><td>—</td><td>mediana '+f2(S.R2_mediana)+' (de '+f2(S.R2_min)+' a '+f2(S.R2_max)+')</td></tr></tbody></table>'})():"";
  const ob=(q,a)=>'<details class="obj"><summary>'+q+'</summary><p>'+a+'</p></details>';
  const objs=
   ob("«No es azar: los más citados son mejores.»","Puede ser en parte, y el sitio no lo descarta. El modelo con aptitud propia de cada trabajo ajusta mucho mejor que el de trabajos iguales (Tabla 5, LR = "+fmt(M.apego_sin_aptitud.LR_contra_completo)+"), y una vez descontado el nulo el apego es pequeño ("+f2(NB.exceso_beta)+"). Lo que el sitio afirma es otra cosa: entre gemelos, trabajos iguales en lo que se ve al publicar, lo visible explica solo el "+pc(g.R2||0)+" de la varianza de log(1 + citas), y la razón entre el gemelo del percentil 90 y el del 10 es de "+(g.razon_p90_p10_mediana||"—")+". Esa dispersión incluye calidad que no observamos <i>y</i> azar; no los separamos, y por eso no decimos «todo es azar».")+
   (RS?ob("«¿No será calidad que no medimos?»","Puede ser, y no lo descartamos: por eso decimos «lo que no se ve venir al publicar» y no «azar» a secas. El "+pc(g.no_explicada||0)+" sin explicar es un techo para el azar: ahí cabe también la calidad que no queda en los metadatos. Lo probamos de frente con una prueba preregistrada ("+esc(RS.preregistro)+"): agregamos el contenido del resumen de cada artículo (TF-IDF y 100 componentes SVD) a todas las variables visibles. En los "+fmt(RS.n_con_resumen)+" artículos con resumen ("+fmt(RS.n_sin_resumen)+" no lo tienen), el R² fuera de muestra pasa de "+f2(RS.sub.R2_base)+" a "+f2(RS.sub.R2_base_mas_resumen)+" (ΔR² = "+f2(RS.sub.delta_R2)+", IC 95% "+ci(RS.sub.delta_R2_IC95)+"); en la validación temporal, ΔR² = "+RS.sub_temporal.map(t=>f2(t.delta_R2)).join(" y ")+". El resumen casi no agrega. Eso no prueba que la calidad no importe: una buena idea puede no notarse en el resumen. Prueba que lo que se puede leer al publicar no anticipa mucho más."):"")+
   (TL?ob("«Con colas gruesas el R² no sirve (Taleb).»","Tiene razón en que una sola varianza puede engañar. Nuestro 35% está en escala log(1 + citas), no en citas; en citas sin transformar, los gemelos explican solo "+pc(TL.gemelos_media_sin_el_propio.R2_niveles_citas)+". Por eso lo medimos también con rangos (Spearman² = "+f2(TL.gemelos_media_sin_el_propio.spearman_al_cuadrado)+"), con regresión cuantílica (pseudo-R² "+f2(TL.gemelos_media_sin_el_propio.pseudoR2_cuantil_50)+" en la mediana y "+f2(TL.gemelos_media_sin_el_propio.pseudoR2_cuantil_90)+" en el p90) y con la capacidad de señalar el top 1% (Tabla 8). Todas las fracciones quedan por debajo de la mitad. Lo visible sí ordena bien en promedio (AUC ≈ 0.8), pero falla con los grandes éxitos: de los que pone en el top 1%, acierta "+pc(TL.ridge_visible_cv5.top1.precision_a_k)+" con el mejor modelo."):"")+
   (TL?ob("«Un modelo mejor que los gemelos explicaría mucho más.»","Explica más, y lo publicamos. Una regresión ridge con todas las variables visibles llega a R² = "+f2(TL.ridge_visible_cv5.R2_log1p)+" fuera de muestra en 5 pliegues y "+f2(TL.ridge_visible_temporal.R2_log1p)+" cuando se entrena con el pasado y se predice el futuro, que es la pregunta honesta «al publicar». Sigue siendo menos de la mitad. La cifra de portada («un tercio») es la de gemelos; con el mejor modelo visible sería «algo más de un tercio» en el tiempo y «casi la mitad» mezclando años."):"")+
   (AD?ob("«Elegiste las variables para que saliera un tercio.»","Repetimos el cálculo con "+AD.especificaciones_resumen.n_especificaciones+" definiciones de gemelos (cada nivel solo y combinado, con mínimos de 5, 10 y 20 gemelos): el R² va de "+f2(AD.especificaciones_resumen.R2_min)+" a "+f2(AD.especificaciones_resumen.R2_max)+", con mediana "+f2(AD.especificaciones_resumen.R2_mediana)+" (Tabla 9). Ninguna pasa de la mitad. La prueba del resumen se escribió antes de ver datos y su resultado se publica tal como salió."):"")+
   ob("«OpenAlex es incompleto o sesgado.»","Sí cubre peor las revistas latinoamericanas y las citas antiguas (Sección 9). "+(AD?"Donde la cobertura es peor, lo visible explica <i>menos</i>, no más: R² = "+f2(AD.cobertura.es.R2)+" en español frente a "+f2(AD.cobertura.en.R2)+" en inglés, y "+f2(AD.cobertura.sin_doi.R2)+" sin DOI frente a "+f2(AD.cobertura.con_doi.R2)+" con DOI (Tabla 9). ":"")+"Repetimos el análisis con Semantic Scholar en "+fmt((FA.semantic_scholar||{}).encontrados||0)+" trabajos: la cola sigue siendo pesada (α = "+f2(S2.alpha)+") y la dispersión entre gemelos casi no cambia ("+neFuentes()[0]+" frente a "+neFuentes()[1]+"). Crossref cuenta "+f2(cr.razon?1/cr.razon:0)+"× las citas de OpenAlex, pero el orden se mantiene. Cambian los niveles, no la cola pesada ni la dispersión entre gemelos.")+
   ob("«La desambiguación de autores lo distorsiona.»","La cola pesada y los gemelos son sobre trabajos, no sobre personas, así que no dependen de quién es quién. La regla del impacto aleatorio sí usa carreras; por eso exige al menos 10 trabajos por persona. Para las cifras por persona probamos tres reglas: el 1% más citado concentra "+pc(DS.perfiles_openalex_sin_fusionar.top1,1)+", "+pc(DS.reglas_del_sitio.top1,1)+" y "+pc(DS.agresiva_inicial_y_apellido.top1,1)+" de las citas (Tabla 6).")+
   ob("«Es efecto de la edad: los viejos tienen más citas.»",""+(AD?"Con una ventana fija (citas de 2016 a 2026 para trabajos de 2006 a 2012) el R² baja a "+f2(AD.edad.ventana_fija_citas_2016_2026_publicados_2006_2012.R2)+", y con 20 años o más es "+f2(AD.edad.edad_20_o_mas.R2)+": el truncamiento no fabrica la cifra. ":"")+"Todas las comparaciones controlan la edad. Π(k) compara trabajos de la misma edad y año calendario; κ(k) se presenta por paneles de edad (Figura 5b); los gemelos son del mismo año; el percentil justo compara el mismo año y subcampo en todo el mundo; la Tabla 4 separa por periodo de publicación.")+
   ob("«Es el tamaño del campo: finanzas se cita más que economía regional.»","Por eso el percentil justo compara cada trabajo con su subcampo y año en todo OpenAlex, sin mezclar campos (Sección 8). La cola pesada y el apego modesto se repiten dentro de cada subcampo: β = "+bl(SB)+" y la cola es pesada en los tres (Tablas 4 y 6).")+
   ob("«Son autocitas y cárteles de citas.»","Las autocitas son el "+pc(AU.autocitas.proporcion,1)+" de las citas. Quitarlas no cambia β ("+f2(AU.modelo.beta)+" frente a "+f2(M.aptitud_y_apego.beta)+") y la concentración incluso sube un poco. No medimos cárteles entre grupos que se citan entre sí. Es una limitación: un cártel inflaría a pocos trabajos, y eso engordaría la cola, no la dispersión entre gemelos ni el apego.")+
   ob("«Correlación no es causalidad.»","De acuerdo. El sitio no afirma que las citas pasadas <i>causen</i> las futuras. Con datos de observación, el apego y la aptitud persistente se confunden (el nulo de la Tabla 5 lo muestra). La prueba causal es experimental, como en "+ref("sdw")+": mundos paralelos con las mismas canciones dieron éxitos distintos. Aquí solo mostramos que los datos son compatibles con esa lectura y cuánto apego cabe en ellos.")+
   ob("«Entonces el motor es el efecto Mateo.»","No lo presentamos así. Π(k) crece con k (Figura 5b), pero un nulo sin apego que conserva el grado final de cada trabajo y el calendario de citas ya reproduce casi todo ese crecimiento: el apego propio que sobra es β ≈ "+f2(NB.exceso_beta)+" "+ci(NB.exceso_beta_IC95_aprox)+" (Tabla 5). Ese nulo es conservador: al fijar los totales atribuye a la aptitud toda la desigualdad final, incluida la que la atención temprana imprevista y el apego pudieron generar, así que la cifra es más un piso que un techo. Separar apego y aptitud con datos de observación es un problema de identificación abierto: "+ref("wsb")+" lo resuelven suponiendo una forma para la trayectoria de cada artículo; nosotros, con una aptitud Gamma por trabajo. Lo que resiste cualquier lectura es la dispersión entre gemelos.")+
   ob("«Si todo es azar, el esfuerzo no sirve.»","Los datos no dicen eso. La aptitud de cada trabajo pesa (Tabla 5) y lo visible al nacer explica un tercio de las citas (en escala logarítmica). Sinatra y coautores ("+ref("sinatra")+") encuentran que el impacto de un trabajo combina una capacidad estable de quien lo hace con un componente aleatorio en cada proyecto. Cuál de tus trabajos despega, en buena parte, no se ve venir; seguir haciéndolos es lo que te da más oportunidades.");
  return '<h2 id="robustez"><span class="n">7</span>¿Resiste? Pruebas contra la tesis</h2>'+
   '<p><b>Afirmamos.</b> (a) Entre gemelos hay una dispersión muy grande: lo visible explica el '+pc(g.R2||0)+' de la varianza de log(1 + citas) y el percentil 90 tiene '+(g.razon_p90_p10_mediana||0).toFixed(1)+' veces las citas del percentil 10. (b) La cola es muy pesada: el 1% más citado concentra el '+pc((RG.concentracion_mx||{valor:{}}).valor.top1||0)+' de las citas. '+((D.impacto&&D.impacto.se_cumple)?'(c) En una carrera, el trabajo de mayor impacto puede llegar en cualquier momento. ':'(c) Nada afirmamos sobre cuándo llega el mejor trabajo de una carrera: la prueba fijada de antemano ya no se cumple con el universo actual (sección 7). ')+'<b>Resultó modesto:</b> el apego preferencial; descontado el nulo, β ≈ '+f2(NB.exceso_beta)+'. <b>No afirmamos</b> una Pareto pura, que todo sea azar ni que la calidad no importe.</p>'+
   '<p>Las pruebas buscan romper estas afirmaciones: distribuciones alternativas, modelo de solo aptitud, nulos, otras ventanas, sin autocitas, por subcampo, otros umbrales, otra fuente, otra desambiguación y muestras menores. Todo se reproduce con <code>python3 reproducir.py</code> y semillas fijas (Sección 11).</p>'+
   t4+'<p>El ajuste tipo Pareto siempre le gana a la exponencial, pero casi nunca es la única candidata. La potencia truncada gana en la mayoría de los conjuntos. La lognormal gana '+(pierde.length?'en los años del mundo '+pierde.join(", ")+', ':'')+(xmLN.length?'con x<sub>min</sub> ≤ '+Math.max(...xmLN)+', ':'')+'sin autocitas y en Semantic Scholar; en los demás casos empata. '+(pierdeC.length?'Frente a la truncada, la potencia pura pierde en el mundo en '+pierdeC.join(", ")+'. ':'')+'Por eso decimos «cola muy pesada», no «Pareto pura».</p>'+
   t5+'<p>El modelo de apego sin diferencias entre trabajos (Barabási–Albert con envejecimiento) ajusta peor. El de solo aptitud también pierde, pero aun sin apego nuestro estimador da β ≈ '+f2(NB.beta_media)+'. El apego sobre el nulo es real ('+NB.n+' de '+NB.n+' réplicas quedan por debajo) y pequeño ('+f2(NB.exceso_beta)+').</p>'+
   t6+t8+t9+impactoHTML()+'<h3 id="objeciones">Objeciones y respuestas</h3>'+objs}

// ---------- Portada: tres pilares con cifra y n ----------
function pilares(g,cm){const el=$("pilares");if(!el)return;
  el.innerHTML='<li><b>'+(g.razon_p90_p10_mediana||0).toFixed(1)+'×</b>Entre gemelos, artículos iguales en lo que se ve al publicar, el del percentil 90 tiene '+(g.razon_p90_p10_mediana||0).toFixed(1)+' veces las citas del percentil 10. Misma receta, otro planeta.<span class="n">mediana; n = '+fmt(g.n||0)+' artículos</span></li>'+
   '<li><b>'+pc(g.R2||0)+'</b>Lo visible al publicar explica apenas un tercio de la varianza de log(1 + citas); el '+pc(g.no_explicada||0)+' queda sin explicar. Después siempre aparece alguien que lo explica.<span class="n">n = '+fmt(g.n||0)+'; se confirma con Semantic Scholar</span></li>'+
   '<li><b>'+pc((cm.valor||{}).top1||0)+'</b>El 1% más citado reúne el '+pc((cm.valor||{}).top1||0)+' de todas las citas: aquí el promedio no describe a nadie.<span class="n">n = '+fmt(cm.n||N)+' trabajos</span></li>'}
// ---------- Sección 7: regla del impacto aleatorio (datos/impacto_aleatorio.json, analisis/impacto_aleatorio.py) ----------
function impactoHTML(){const I=D.impacto;if(!I)return "";const p=I.principal,s=I.sin_normalizar;
  const pv=x=>x<0.001?"&lt; 0.001":x.toFixed(x<0.01?3:2),f2=x=>x.toFixed(2);
  const fila=x=>'<tr><td>'+esc(x.caso)+'</td><td>'+fmt(x.n_personas)+'</td><td>'+pv(x.KS_uniforme.p)+'</td><td>'+pv(x.chi2_quintiles.p)+'</td><td>'+pv(x.KS_contra_barajadas.p)+'</td><td>'+f2(x.media_rel)+' '+ci(x.media_rel_IC95)+'</td><td class="'+(x.KS_uniforme.p>=0.05&&x.chi2_quintiles.p>=0.05&&x.KS_contra_barajadas.p>=0.05?'ok">uniforme':'no">no uniforme')+'</td></tr>';
  const v=I.c10_medio_por_anio||{};
  if(!I.se_cumple)return '<h3 id="impacto">¿Cuándo llega el mejor trabajo? La regla del impacto aleatorio</h3>'+
  '<p>Sinatra y coautores ('+ref("sinatra")+') encontraron que, en carreras de varias ciencias, el trabajo de mayor impacto de una persona puede ser cualquiera de su secuencia. Fijamos de antemano un criterio para ver si eso vale aquí: con el impacto normalizado por año y las personas con al menos '+I.NMIN+' trabajos publicados hasta '+I.anio_c10+', las tres pruebas de uniformidad (Kolmogorov–Smirnov contra la uniforme, χ² por quintiles y comparación con carreras barajadas) deben dar <i>p</i> ≥ 0.05. Con el universo actual (<b>n = '+fmt(p.n_personas)+' personas</b>) <b>el criterio no se cumple</b>: KS <i>p</i> = '+pv(p.KS_uniforme.p)+', χ² por quintiles <i>p</i> = '+pv(p.chi2_quintiles.p)+' y barajadas <i>p</i> = '+pv(p.KS_contra_barajadas.p)+'; la posición media es '+f2(p.media_rel)+' '+ci(p.media_rel_IC95)+', frente a 0.50 esperado. Con el universo anterior (204 personas) las tres pruebas daban <i>p</i> ≥ 0.05. Por eso ya no afirmamos esa regla, no la usamos en ningún texto del sitio y dejamos de mostrar el dato por perfil. La tabla muestra todos los casos calculados.</p>'+
  '<table class="rob"><caption><b>Tabla 7.</b> Regla del impacto aleatorio: pruebas de uniformidad de la posición relativa del trabajo de mayor impacto. <i>p</i> ≥ 0.05 en las tres pruebas = compatible con la uniforme. Posición media con IC 95% por bootstrap (uniforme: 0.50). Cifras de <code>datos/impacto_aleatorio.json</code>.</caption><thead><tr><th>Caso</th><th>n carreras</th><th>KS vs uniforme</th><th>χ² quintiles</th><th>KS vs barajadas</th><th>Posición media</th><th>Lectura</th></tr></thead><tbody>'+
  [p].concat([s],I.robustez||[]).map(fila).join("")+'</tbody></table>';
  return '<h3 id="impacto">¿Cuándo llega el mejor trabajo? La regla del impacto aleatorio</h3>'+
  '<p>Sinatra y coautores ('+ref("sinatra")+') encontraron que, en carreras de varias ciencias, el trabajo de mayor impacto de una persona puede ser cualquiera de su secuencia: el primero, uno de en medio o el último, con la misma probabilidad. Lo probamos con las '+fmt(p.n_personas)+' personas del mapa que tienen al menos '+I.NMIN+' trabajos publicados hasta '+I.anio_c10+' (mediana: '+p.N_mediana+' trabajos). Medimos el impacto con las citas de los primeros 10 años (<i>c</i><sub>10</sub>), para que todos los trabajos tengan la misma ventana, y lo dividimos entre el <i>c</i><sub>10</sub> medio de los trabajos del mapa del mismo año ('+ref("radicchi")+'), porque ese promedio pasó de '+(v["2000"]||0).toFixed(1)+' en 2000 a '+(v["2015"]||0).toFixed(1)+' en 2015. Los trabajos posteriores a '+I.anio_c10+' no entran porque aún no cumplen 10 años. Si la regla vale, la posición relativa del mejor trabajo en la carrera se reparte de forma uniforme.</p>'+
  '<figure class="wide"><div class="smult"><div><div class="smt"><b>Impacto normalizado por año</b> (prueba principal)<br>n = '+fmt(p.n_personas)+' carreras</div><canvas class="ch sm" id="f7a"></canvas></div><div><div class="smt"><b>Sin normalizar</b> (c<sub>10</sub> crudo)<br>n = '+fmt(s.n_personas)+' carreras</div><canvas class="ch sm" id="f7b"></canvas></div></div><figcaption><b>Figura 7.</b> Posición relativa del trabajo de mayor impacto dentro de cada carrera, en diez intervalos del primero (izquierda) al último (derecha). Barras: proporción observada. Puntos: promedio de 200 carreras barajadas (mismos trabajos en orden aleatorio). Línea punteada: 10%, lo esperado si el mejor trabajo puede llegar en cualquier momento. Impacto: <i>c</i><sub>10</sub>, citas en los primeros 10 años; a la izquierda, dividido entre el promedio de su año de publicación. Personas con al menos '+I.NMIN+' trabajos publicados hasta '+I.anio_c10+'; empates en el máximo resueltos al azar; semilla fija.</figcaption></figure>'+
  '<p>Con el impacto normalizado, <b>la regla se cumple</b>: la prueba de Kolmogorov–Smirnov contra la uniforme da <i>p</i> = '+pv(p.KS_uniforme.p)+', la χ² por quintiles <i>p</i> = '+pv(p.chi2_quintiles.p)+' y la comparación con carreras barajadas <i>p</i> = '+pv(p.KS_contra_barajadas.p)+'; la posición media es '+f2(p.media_rel)+' '+ci(p.media_rel_IC95)+', frente a 0.50 esperado. Se sostiene con al menos 20 trabajos y en carreras que empezaron antes de 2000 (Tabla 7). Sin normalizar, el mejor trabajo parece llegar al final (posición media '+f2(s.media_rel)+'), pero eso refleja que cada año se reparten más citas, no que las personas mejoren con el tiempo; con citas totales sin ventana, el sesgo se invierte y el mejor parece llegar al principio, porque los trabajos viejos tuvieron más años para acumular. En {{CAMPO_DE_PAIS}}, el mejor trabajo de una carrera puede llegar en cualquier momento.</p>'+
  '<table class="rob"><caption><b>Tabla 7.</b> Regla del impacto aleatorio: pruebas de uniformidad de la posición relativa del trabajo de mayor impacto. <i>p</i> ≥ 0.05 en las tres pruebas = compatible con la uniforme. Posición media con IC 95% por bootstrap (uniforme: 0.50). Cifras de <code>datos/impacto_aleatorio.json</code>.</caption><thead><tr><th>Caso</th><th>n carreras</th><th>KS vs uniforme</th><th>χ² quintiles</th><th>KS vs barajadas</th><th>Posición media</th><th>Lectura</th></tr></thead><tbody>'+
  [p].concat([s],I.robustez||[]).map(fila).join("")+'</tbody></table>'}
function drawImpacto(){const I=D.impacto;if(!I||!I.se_cumple)return;
  [["f7a",I.principal],["f7b",I.sin_normalizar]].forEach(([id,x])=>{const el=$(id);if(!el||!x)return;const [c,w,h]=canvas2d(el);
    const L=40,R=10,T=14,B=30,pw=w-L-R,ph=h-T-B,n=x.hist10.reduce((s,v)=>s+v,0),ob=x.hist10.map(v=>v/n),nb=x.hist10_barajadas.map(v=>v/n);
    const ym=Math.max(0.2,...ob,...nb)*1.12,Y=v=>T+ph-v/ym*ph,bw=pw/10;
    c.font="11px system-ui,-apple-system,sans-serif";c.textBaseline="middle";c.textAlign="right";c.strokeStyle="#ece9e0";c.fillStyle="#555";
    for(let v=0;v<=ym;v+=0.05){c.beginPath();c.moveTo(L,Y(v));c.lineTo(L+pw,Y(v));c.stroke();c.fillText(Math.round(100*v)+"%",L-5,Y(v))}
    ob.forEach((v,k)=>{c.fillStyle=id==="f7a"?"#1f5fa8":"#9aa3b0";c.fillRect(L+k*bw+3,Y(v),bw-6,Y(0)-Y(v))});
    c.setLineDash([5,4]);c.strokeStyle="#0066cc";c.lineWidth=1.6;c.beginPath();c.moveTo(L,Y(0.1));c.lineTo(L+pw,Y(0.1));c.stroke();c.setLineDash([]);
    c.fillStyle="#1c1d21";nb.forEach((v,k)=>{c.beginPath();c.arc(L+(k+0.5)*bw,Y(v),3.2,0,7);c.fill()});
    c.strokeStyle="#333";c.lineWidth=1;c.beginPath();c.moveTo(L,T);c.lineTo(L,Y(0));c.lineTo(L+pw,Y(0));c.stroke();
    c.fillStyle="#555";c.textAlign="center";c.textBaseline="top";c.fillText("primero",L+bw*0.5,Y(0)+5);c.fillText("posición en la carrera →",L+pw/2,Y(0)+5);c.fillText("último",L+pw-bw*0.5,Y(0)+5);
    c.textAlign="right";c.fillText("KS "+(x.KS_uniforme.p<0.001?"p < 0.001":"p = "+x.KS_uniforme.p.toFixed(2)),L+pw-4,T)})}
