// Red 3D (visualización principal). three.js incluido en el sitio (vendor/three, licencia MIT).
// Nodos = trabajos (los mismos del mapa plano); aristas = esqueleto por filtro de disparidad (α = 0.05).
// Posiciones 3D precalculadas (analisis/layout_3d.py): x, y del ForceAtlas2 del mapa plano y z por tema.
// Rigor: radio = K_RADIO·√citas en unidades del mundo (área ∝ citas), escala fija, sin brillos que agranden.
import * as THREE from "./vendor/three/three.module.js";
const $=id=>document.getElementById(id);
const Q=new URLSearchParams(location.search);
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches||Q.get("movimiento")==="reducido";
const K_RADIO=1.1,R_MIN=1.5;            // escala congelada: no se reescala con los datos de cada mes
const PAL=[0x8fb0d6,0x9cc3c0,0xd8c79e,0xc9a0a0,0xb2a6d0,0x93bfd6,0xc8b48f,0xa6b9cf,0xd2ae96,0x9cb9a1,0xc2a7bd,0xb6c29a,0xa1a8cc,0x7f889c];   // sobria: tonos apagados de igual luminosidad; «Otros temas» en gris
const C_GE=new THREE.Color(0x9fd0ff);
const C_YO=new THREE.Color(0xffb35c),C_CO=new THREE.Color(0x7fd8c6),C_CI=new THREE.Color(0xe9dcb8);
const R3={activo:false,listo:false,calidad:null,movimiento_reducido:RM};window.R3=R3;
let renderer,scene,camera,cv,wrap,NN,P,Eb,Ef,Wf,adjI,adjJ,adjW,rad,base,cur,meshS,meshB,idxS,idxB,pts,edges,pathLine=null,citeLines=null,pulse=null;
let haces=null,hzE=null,hzSeg=0,exactas=false,MX=0,MY=0,MZ=0,composer=null,bloomPass=null,OT=null,cbI=null,cbJ=null,foco=null,tour=null,hovI=-1,etiq=[],vel={yaw:0,pitch:0,px:0,py:0},zoomT=0,dtS=[],ptrDown=false;
let orbit={yaw:0.55,pitch:0.32,dist:3000,t:new THREE.Vector3()},autoRot=!RM,idleUntil=0,flight=null,hist=null,clock=null,lastT=0,fpsS=[],sel=null,centro=0;
const now=()=>clock!=null?clock:performance.now()/1000;
function detect(){const f=Q.get("calidad");if(f==="alta"||f==="ligera")return f;
  const mob=matchMedia("(pointer:coarse)").matches&&Math.max(screen.width,screen.height)<1100;
  let weak=(navigator.deviceMemory||8)<=2||(navigator.hardwareConcurrency||8)<=2;
  try{const c=document.createElement("canvas"),g=c.getContext("webgl2")||c.getContext("webgl");if(!g)return null;const e=g.getExtension("WEBGL_debug_renderer_info");
    const r=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):"";R3.gpu=r;if(/swiftshader|llvmpipe|software|mali-4|adreno \(tm\) [2-4]\d\d|powervr sgx/i.test(r))weak=true}catch(e){return null}
  return (mob||weak||RM)?"ligera":"alta"}
async function cargar(){const b=await (await fetch("datos/red3d.bin")).arrayBuffer();const h=new Uint32Array(b,4,4);NN=h[0];let o=20;
  const p=new Float32Array(b,o,NN*3);o+=NN*12;Eb=new Uint32Array(b,o,h[1]*2);o+=h[1]*8;Ef=new Uint32Array(b,o,h[2]*2);o+=h[2]*8;Wf=new Uint8Array(b,o,h[2]);o+=h[2];if(h[3]===1){o+=(4-o%4)%4;OT=new Int32Array(b,o,NN)}
  {const E=D.E,c=new Uint32Array(NN+1);for(let k=1;k<E.length;k+=2)c[E[k]+1]++;for(let i=0;i<NN;i++)c[i+1]+=c[i];cbI=c;cbJ=new Uint32Array(E.length/2);const f=c.slice();for(let k=0;k<E.length;k+=2)cbJ[f[E[k+1]]++]=E[k]}
  P=new Float32Array(NN*3);let mx=0,my=0,mz=0;for(let i=0;i<NN;i++){mx+=p[3*i];my+=p[3*i+1];mz+=p[3*i+2]}mx/=NN;my/=NN;mz/=NN;MX=mx;MY=my;MZ=mz;
  for(let i=0;i<NN;i++){P[3*i]=p[3*i]-mx;P[3*i+1]=-(p[3*i+1]-my);P[3*i+2]=p[3*i+2]-mz}   // y hacia arriba: de frente se ve como el mapa plano
  const deg=new Uint32Array(NN+1);for(let k=0;k<Ef.length;k++)deg[Ef[k]+1]++;for(let i=0;i<NN;i++)deg[i+1]+=deg[i];
  adjI=deg;adjJ=new Uint32Array(Ef.length);adjW=new Float32Array(Ef.length);const fill=deg.slice();
  for(let e=0;e<Wf.length;e++){const a=Ef[2*e],b2=Ef[2*e+1],w=Wf[e]/10;adjJ[fill[a]]=b2;adjW[fill[a]++]=w;adjJ[fill[b2]]=a;adjW[fill[b2]++]=w}
  centro=(D.red3d&&D.red3d.centro)||0}
const V=i=>new THREE.Vector3(P[3*i],P[3*i+1],P[3*i+2]);
R3.uI={value:RM?1:0};R3.intro0=null;R3.reintro=()=>{R3.intro0=null;R3.volo=false;R3.uI.value=RM?1:0};
function demora(){const d=new Float32Array(NN);let mx=1;for(let i=0;i<NN;i++){d[i]=Math.hypot(P[3*i],P[3*i+1],P[3*i+2]);mx=Math.max(mx,d[i])}
  for(let i=0;i<NN;i++){const h=((i*2654435761)>>>0)/4294967296;d[i]=0.85*Math.pow(d[i]/mx,0.8)+0.15*h}return d}
function colores(){base=new Float32Array(NN*3);const c=new THREE.Color();for(let i=0;i<NN;i++){c.setHex(PAL[(D.ct[i]||0)%PAL.length]);base[3*i]=c.r*0.95;base[3*i+1]=c.g*0.95;base[3*i+2]=c.b*0.95}cur=base.slice()}
function construir(){
  const W=wrap.clientWidth,H=wrap.clientHeight,alta=R3.calidad==="alta";
  renderer=new THREE.WebGLRenderer({canvas:cv,antialias:alta,alpha:true,powerPreference:alta?"high-performance":"low-power",preserveDrawingBuffer:Q.has("grabar")});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,alta?2:1.5));renderer.setSize(W,H,false);renderer.setClearColor(0x04050a,alta?1:0);
  scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x04050a,0.00016);
  if(alta){const bc=document.createElement("canvas");bc.width=bc.height=256;const bg=bc.getContext("2d"),gr=bg.createRadialGradient(141,115,0,141,115,180);gr.addColorStop(0,"#0c1322");gr.addColorStop(0.6,"#060912");gr.addColorStop(1,"#020306");bg.fillStyle=gr;bg.fillRect(0,0,256,256);
    scene.background=new THREE.CanvasTexture(bc);scene.background.colorSpace=THREE.SRGBColorSpace}
  camera=new THREE.PerspectiveCamera(50,W/H,4,30000);scene.add(camera);
  scene.add(new THREE.AmbientLight(0xffffff,0.62));const dl=new THREE.DirectionalLight(0xffffff,1.0);dl.position.set(0.4,0.6,1);camera.add(dl);
  rad=new Float32Array(NN);for(let i=0;i<NN;i++)rad[i]=Math.max(R_MIN,K_RADIO*Math.sqrt(D.nodes[i][4]));
  colores();
  // neuronas: núcleo brillante + membrana (fresnel) + halo aditivo tenue. El disco sólido mide exactamente rad[i]; el halo (hasta 1.9·r,
  // alfa ≤ 0.09) no codifica nada y no cambia el tamaño. Niebla exponencial por profundidad.
  const FRAG="varying vec3 vc;varying vec2 vu;varying float vf;varying float vb;void main(){float d=length(vu);if(d>1.9)discard;float e=.04+.55*vb;"+
    "float c=1.-smoothstep(1.-e,1.+e,d);float nz=sqrt(max(0.,1.-d*d));float rim=pow(1.-nz,2.4);"+
    "vec3 cc=vc*(.22+.5*nz)+vc*rim*1.1*(1.-vb)+vec3(1.,.98,.95)*.8*(1.-.7*vb)*smoothstep(.26+.3*vb,0.,d);float h=clamp(1.-(d-1.)/.9,0.,1.);"+
    "vec3 col=cc*c+vc*1.2*(1.-c);float al=.46*(1.-.4*vb)*c+.04*h*h*(1.-c);gl_FragColor=vec4(col*vf,al);}";
  R3.uDof={fz:{value:1000},dof:{value:0}};
  const FOG=0.00021;
  if(alta){ // una InstancedMesh de cuadrados orientados a la cámara: 2 triángulos por trabajo
    idxB=[...Array(NN).keys()];idxS=[];meshS=null;
    const mat=new THREE.ShaderMaterial({uniforms:{fogD:{value:FOG},fz:R3.uDof.fz,dof:R3.uDof.dof,uI:R3.uI},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:"attribute float dl;uniform float uI;uniform float fogD,fz,dof;varying vec3 vc;varying vec2 vu;varying float vf;varying float vb;void main(){vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float r=length(instanceMatrix[0].xyz);vu=position.xy*1.9;c.xy+=vu*r;"+
        "\n#ifdef USE_INSTANCING_COLOR\nvc=instanceColor;\n#else\nvc=vec3(1.);\n#endif\nfloat z=-c.z;vf=exp(-fogD*fogD*z*z)*clamp((uI*1.5-dl)/0.5,0.,1.)*(1.+1.6*exp(-pow((uI*1.5-dl-.12)/.07,2.))*step(uI,.999));vb=clamp(dof*abs(z-fz)/max(fz,1.),0.,1.);gl_Position=projectionMatrix*c;}",fragmentShader:FRAG});
    meshB=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),mat,NN);meshB.frustumCulled=false;
    const m=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3();
    for(let i=0;i<NN;i++){p.set(P[3*i],P[3*i+1],P[3*i+2]);s.setScalar(rad[i]);m.compose(p,q,s);meshB.setMatrixAt(i,m)}
    meshB.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(NN*3),3);meshB.geometry.setAttribute("dl",new THREE.InstancedBufferAttribute(demora(),1));scene.add(meshB)
  }else{ // versión ligera: puntos con el mismo radio en unidades del mundo y el mismo sombreado
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("color",new THREE.BufferAttribute(cur,3));g.setAttribute("r",new THREE.BufferAttribute(rad,1));g.setAttribute("dl",new THREE.BufferAttribute(demora(),1));
    const mat=new THREE.ShaderMaterial({uniforms:{k:{value:1},fogD:{value:FOG},uI:R3.uI},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:"attribute float r;attribute float dl;attribute vec3 color;uniform float uI;uniform float k,fogD;varying vec3 vc;varying float vf;varying float vs;varying float vb;void main(){vb=0.;vc=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float z=-mv.z;vf=exp(-fogD*fogD*z*z)*clamp((uI*1.5-dl)/0.5,0.,1.)*(1.+1.6*exp(-pow((uI*1.5-dl-.12)/.07,2.))*step(uI,.999));gl_PointSize=max(2.,3.8*r*k/z);}",
      fragmentShader:FRAG.replace("void main(){float d","void main(){vec2 vu=(gl_PointCoord-.5)*3.8;float d").replace("varying vec2 vu;","")});
    pts=new THREE.Points(g,mat);scene.add(pts)}
  pintar();addEventListener("resize",tam);controles();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{sinapsis();cargarHaces();if(sel||foco)edges.material.uniforms.base.value=0.04;if(alta)setTimeout(posprocesado,250)}))}
// sinapsis: esqueleto por filtro de disparidad, curvas suaves (Bézier cuadrática, 6 tramos) y finas; brillan más cerca de la cámara y del camino
// ---------- todas las citas, agrupadas (FDEB 3D, Holten y van Wijk 2009; analisis/haces_3d.py) ----------
// Cada línea es una cita real entre dos trabajos del mapa; el agrupamiento solo curva su trayectoria. De lejos se ven haces entre
// temas (la opacidad suma: más citas, más luz); al acercarse, cada línea se va enderezando hacia su recta («se deshilan»);
// «Líneas exactas» muestra las rectas sin agrupar.
async function cargarHaces(){if(haces||Q.get("haces")==="no")return;try{const b=await (await fetch("datos/haces3d.bin")).arrayBuffer();const h=new Uint32Array(b,4,3),M=h[0],K=h[1],qs=h[2];
  hzE=new Uint32Array(b,16,M*2);const q=new Int16Array(b,16+M*8,M*K*3);construirHaces(M,K,qs,q)}catch(e){console.warn("sin haces:",e)}}
function construirHaces(M,K,qs,q){const alta=R3.calidad==="alta",SEG=alta?18:5;hzSeg=SEG;const nv=M*SEG*2,pos=new Float32Array(nv*3),rec=alta?new Float32Array(nv*3):null,col=new Float32Array(nv*3),hi=new Float32Array(nv);
  const C=[],cp=(i)=>{};let o=0;const pt=new Float32Array((K+2)*3),pa=new THREE.Vector3();
  for(let e=0;e<M;e++){const ia=hzE[2*e],ib=hzE[2*e+1];pt[0]=P[3*ia];pt[1]=P[3*ia+1];pt[2]=P[3*ia+2];
    for(let k=0;k<K;k++){const j=3*(e*K+k);pt[3*(k+1)]=q[j]/qs-MX;pt[3*(k+1)+1]=-(q[j+1]/qs-MY);pt[3*(k+1)+2]=q[j+2]/qs-MZ}
    pt[3*(K+1)]=P[3*ib];pt[3*(K+1)+1]=P[3*ib+1];pt[3*(K+1)+2]=P[3*ib+2];
    const n=K+2,cr=(u,out)=>{const f=u*(n-1),k=Math.min(n-2,Math.floor(f)),t=f-k,i0=Math.max(0,k-1),i1=k,i2=k+1,i3=Math.min(n-1,k+2),t2=t*t,t3=t2*t;
      for(let d=0;d<3;d++){const p0=pt[3*i0+d],p1=pt[3*i1+d],p2=pt[3*i2+d],p3=pt[3*i3+d];out[d]=0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3)}};
    const X=[0,0,0];
    for(let s=0;s<SEG;s++)for(const u of [s/SEG,(s+1)/SEG]){cr(u,X);pos[3*o]=X[0];pos[3*o+1]=X[1];pos[3*o+2]=X[2];
      if(rec){rec[3*o]=pt[0]+(pt[3*(K+1)]-pt[0])*u;rec[3*o+1]=pt[1]+(pt[3*(K+1)+1]-pt[1])*u;rec[3*o+2]=pt[2]+(pt[3*(K+1)+2]-pt[2])*u}
      for(let d=0;d<3;d++)col[3*o+d]=base[3*ia+d]*(1-u)+base[3*ib+d]*u;o++}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("rec",new THREE.BufferAttribute(rec||pos,3));g.setAttribute("color",new THREE.BufferAttribute(col,3));g.setAttribute("hi",new THREE.BufferAttribute(hi,1));
  const U={base:{value:alta?0.02:0.034},fogD:{value:0.00021},uI:R3.uI,uExact:{value:exactas?1:0},uDim:{value:0},uNear:{value:420},uFar:{value:1500}};
  haces=new THREE.LineSegments(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:"attribute vec3 rec;attribute vec3 color;attribute float hi;uniform float base,fogD,uI,uExact,uDim,uNear,uFar;varying vec3 vc;varying float va;void main(){"+
      "vec4 m0=modelViewMatrix*vec4(position,1.);float z0=-m0.z;float m=uExact>.5?1.:.8*smoothstep(uFar,uNear,z0);vec3 p=mix(position,rec,m);"+
      "vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float z=-mv.z;float h=step(.5,hi);"+
      "float a=base*exp(-fogD*fogD*z*z)*clamp(uI*1.6-.7,0.,1.)*(1.+.35*exp(-z/500.));a*=mix(1.,mix(.16,7.,h),uDim);vc=mix(color,vec3(1.,.84,.6),h*uDim);va=a;}",
    fragmentShader:"varying vec3 vc;varying float va;void main(){gl_FragColor=vec4(mix(vc,vec3(.84,.9,1.),.3)*1.15,min(va,.95));}"}));
  haces.frustumCulled=false;scene.add(haces);if(edges)edges.visible=false;R3.haces={aristas:M,vertices:nv,segmentos:SEG};
  if(sel)marcarHaces(sel.works);else if(foco)marcarHaces(new Set([foco.i]))}
// resalta las citas de un conjunto de trabajos (hechas o recibidas) con trazo propio
function marcarHaces(S){if(!haces)return;const h=haces.geometry.attributes.hi.array,n=hzSeg*2;h.fill(0);
  if(S)for(let e=0;e<hzE.length/2;e++)if(S.has(hzE[2*e])||S.has(hzE[2*e+1]))h.fill(1,e*n,(e+1)*n);haces.geometry.attributes.hi.needsUpdate=true}
function sinapsis(){const alta=R3.calidad==="alta",FOG=0.00021;
  const n=Eb.length/2,SEG=alta?6:3,nv=n*SEG*2,ep=new Float32Array(nv*3),ec=new Float32Array(nv*3),dp=new Float32Array(nv).fill(1e9);
  const hs=k=>{let h=(k*2654435761)>>>0;h^=h>>>13;h=Math.imul(h,1274126177)>>>0;return (h>>>8)/16777216};
  const A=new THREE.Vector3(),B=new THREE.Vector3(),M=new THREE.Vector3(),dir=new THREE.Vector3(),pr=new THREE.Vector3(),up=new THREE.Vector3(0.3,1,0.2).normalize(),X=new THREE.Vector3();let o=0;
  for(let e=0;e<n;e++){const ia=Eb[2*e],ib=Eb[2*e+1];A.set(P[3*ia],P[3*ia+1],P[3*ia+2]);B.set(P[3*ib],P[3*ib+1],P[3*ib+2]);dir.subVectors(B,A);const L=dir.length();
    pr.crossVectors(dir,up).normalize().applyAxisAngle(dir.clone().normalize(),6.2832*hs(e));M.addVectors(A,B).multiplyScalar(0.5).addScaledVector(pr,L*0.16*(0.4+hs(e+77)));
    for(let s2=0;s2<SEG;s2++)for(const t of [s2/SEG,(s2+1)/SEG]){const u=1-t;X.set(u*u*A.x+2*u*t*M.x+t*t*B.x,u*u*A.y+2*u*t*M.y+t*t*B.y,u*u*A.z+2*u*t*M.z+t*t*B.z);
      ep[3*o]=X.x;ep[3*o+1]=X.y;ep[3*o+2]=X.z;for(let k=0;k<3;k++)ec[3*o+k]=base[3*ia+k]*u+base[3*ib+k]*t;o++}}
  const eg=new THREE.BufferGeometry();eg.setAttribute("position",new THREE.BufferAttribute(ep,3));eg.setAttribute("color",new THREE.BufferAttribute(ec,3));eg.setAttribute("dp",new THREE.BufferAttribute(dp,1));
  edges=new THREE.LineSegments(eg,new THREE.ShaderMaterial({uniforms:{base:{value:alta?0.095:0.085},fogD:{value:FOG},uI:R3.uI},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:"attribute vec3 color;attribute float dp;uniform float base,fogD,uI;varying vec3 vc;varying float va;void main(){vc=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float z=-mv.z;"+
      "va=base*(1.+0.7*exp(-z/450.)+3.5*exp(-dp/110.))*exp(-fogD*fogD*z*z)*clamp(uI*1.6-0.6,0.,1.);}",
    fragmentShader:"varying vec3 vc;varying float va;void main(){gl_FragColor=vec4(mix(vc,vec3(.8,.86,1.),.35)*1.2,min(va,.8));}"}));scene.add(edges)}
// bloom suave (UnrealBloomPass de los ejemplos de three r187, incluido en vendor/three/addons; MSAA ×4 en el búfer intermedio)
async function posprocesado(){if(composer||R3.calidad!=="alta"||Q.get("bloom")==="no")return;
  try{const [{EffectComposer},{RenderPass},{UnrealBloomPass},{ShaderPass},{CopyShader}]=await Promise.all(["postprocessing/EffectComposer.js","postprocessing/RenderPass.js","postprocessing/UnrealBloomPass.js","postprocessing/ShaderPass.js","shaders/CopyShader.js"].map(f=>import("./vendor/three/addons/"+f)));
    if(R3.calidad!=="alta")return;const W=wrap.clientWidth,H=wrap.clientHeight,pr=renderer.getPixelRatio();
    const rt=new THREE.WebGLRenderTarget(W*pr,H*pr,{type:THREE.HalfFloatType,samples:renderer.capabilities.isWebGL2?4:0});
    composer=new EffectComposer(renderer,rt);composer.setPixelRatio(pr);composer.setSize(W,H);composer.addPass(new RenderPass(scene,camera));
    bloomPass=new UnrealBloomPass(new THREE.Vector2(W,H),0.28,0.6,0.55);composer.addPass(bloomPass);composer.addPass(new ShaderPass(CopyShader));R3.bloom=true}catch(e){console.warn("sin bloom:",e);composer=null}}
function dibujar(){if(composer)composer.render();else renderer.render(scene,camera)}
function pintar(){
  if(meshB){for(const [mesh,L] of [[meshB,idxB]]){const a=mesh.instanceColor.array;L.forEach((i,k)=>{a[3*k]=cur[3*i];a[3*k+1]=cur[3*i+1];a[3*k+2]=cur[3*i+2]});mesh.instanceColor.needsUpdate=true}}
  else{pts.geometry.attributes.color.array.set(cur);pts.geometry.attributes.color.needsUpdate=true}}
function tam(){if(!renderer)return;const W=wrap.clientWidth,H=wrap.clientHeight;renderer.setSize(W,H,false);if(composer)composer.setSize(W,H);camera.aspect=W/H;camera.updateProjectionMatrix()}
// ---------- cámara y controles ----------
function orbitPos(o){return new THREE.Vector3(o.t.x+o.dist*Math.cos(o.pitch)*Math.sin(o.yaw),o.t.y+o.dist*Math.sin(o.pitch),o.t.z+o.dist*Math.cos(o.pitch)*Math.cos(o.yaw))}
function controles(){let drag=null,ptrs=new Map(),pinch=0,mid=null,moved=0,pan=false,lt=0;zoomT=orbit.dist;
  const ocupado=()=>{idleUntil=now()+12};
  cv.addEventListener("contextmenu",e=>e.preventDefault());
  cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];moved=0;lt=performance.now();
    pan=e.button===2||e.shiftKey||e.ctrlKey;vel.yaw=vel.pitch=vel.px=vel.py=0;ptrDown=true;cv.style.cursor="grabbing";ocupado()});
  cv.addEventListener("pointermove",e=>{if(!ptrs.has(e.pointerId)){hover(e);return}ptrs.set(e.pointerId,[e.clientX,e.clientY]);
    if(ptrs.size===2){const [p1,p2]=[...ptrs.values()],d=Math.hypot(p1[0]-p2[0],p1[1]-p2[1]),m=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2];
      if(pinch)zoomT=Math.min(9000,Math.max(60,zoomT*pinch/d));if(mid&&!flight)desplazar(m[0]-mid[0],m[1]-mid[1]);pinch=d;mid=m;moved+=99;return}
    if(!drag||flight)return;const t=performance.now(),dte=Math.max(8,t-lt)/1000;lt=t;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];moved+=Math.abs(dx)+Math.abs(dy);drag=[e.clientX,e.clientY];
    if(pan){desplazar(dx,dy);vel.px=0.7*vel.px+0.3*dx/dte;vel.py=0.7*vel.py+0.3*dy/dte}
    else{const dyaw=-dx*0.0045,dp=e.pointerType==="touch"?0:dy*0.0045;orbit.yaw+=dyaw;orbit.pitch=Math.max(-1.45,Math.min(1.45,orbit.pitch+dp));
      vel.yaw=0.7*vel.yaw+0.3*dyaw/dte;vel.pitch=0.7*vel.pitch+0.3*dp/dte}ocupado()});
  const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2){pinch=0;mid=null}if(drag&&moved<6)clic(e);
    if(performance.now()-lt>90)vel.yaw=vel.pitch=vel.px=vel.py=0;   // soltó quieto: sin inercia
    if(RM)vel.yaw=vel.pitch=vel.px=vel.py=0;drag=null;ptrDown=ptrs.size>0;cv.style.cursor=""};
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
  cv.addEventListener("pointerleave",()=>{hovI=-1;$("tip").style.display="none"});
  cv.addEventListener("wheel",e=>{if(flight)return;e.preventDefault();zoomT=Math.min(9000,Math.max(60,zoomT*Math.exp(e.deltaY*0.0011)));ocupado()},{passive:false});
  cv.addEventListener("dblclick",()=>{salirFoco();inicioSuave()});
  cv.tabIndex=0;
  cv.addEventListener("keydown",e=>{const k=e.key;let h=true;
    if(k==="ArrowLeft")orbit.yaw+=0.08;else if(k==="ArrowRight")orbit.yaw-=0.08;else if(k==="ArrowUp")orbit.pitch=Math.min(1.45,orbit.pitch+0.06);else if(k==="ArrowDown")orbit.pitch=Math.max(-1.45,orbit.pitch-0.06);
    else if(k==="+"||k==="=")zoomT=Math.max(60,zoomT*0.85);else if(k==="-")zoomT=Math.min(9000,zoomT*1.18);else h=false;if(h){e.preventDefault();ocupado()}});
  addEventListener("keydown",e=>{if(!R3.activo||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target,esc_=t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.isContentEditable);if(!esc_&&(e.key==="h"||e.key==="H"||e.key==="Home")){e.preventDefault();R3.inicio()}});
  addEventListener("keydown",e=>{if(e.key!=="Escape"||!R3.activo)return;if(flight)saltar();else if(tour)cerrarRecorrido();else if(foco)salirFoco()})}
function desplazar(dx,dy){const s=orbit.dist*0.0012,m=camera.matrixWorld.elements;
  orbit.t.x+=-dx*s*m[0]+dy*s*m[4];orbit.t.y+=-dx*s*m[1]+dy*s*m[5];orbit.t.z+=-dx*s*m[2]+dy*s*m[6]}
function proyectar(i,v){v.set(P[3*i],P[3*i+1],P[3*i+2]).project(camera);return v}
function pick(e){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,W=r.width,H=r.height,v=new THREE.Vector3();
  const f=H/2/Math.tan(camera.fov*Math.PI/360);let b=-1,bd=1e9;
  for(let i=0;i<NN;i++){proyectar(i,v);if(v.z>1||v.z<-1)continue;const px=(v.x+1)/2*W,py=(1-v.y)/2*H,dz=camera.position.distanceTo(V(i));const rp=Math.max(6,rad[i]*f/dz);
    const d=Math.hypot(px-x,py-y);if(d<rp&&dz<bd){bd=dz;b=i}}return [b,x,y]}
let hovT=0;function hover(e){if(flight||ptrDown||performance.now()-hovT<50)return;hovT=performance.now();const [i,x,y]=pick(e);const t=$("tip");hovI=i;
  if(i<0){t.style.display="none";cv.style.cursor="";return}cv.style.cursor="pointer";
  const au=D.nodes[i][6].slice(0,3).map(a=>esc(D.auth[a][1])).join(", ")+(D.nodes[i][6].length>3?" y otros":"");
  t.innerHTML=workLine(i)+(au?'<small>'+au+'</small>':'')+'<small><b>'+fmt(D.nodes[i][4])+'</b> citas · clic para viajar</small>';t.style.display="block";
  t.style.left=Math.min(x+14,wrap.clientWidth-310)+"px";t.style.top=Math.min(y+14,wrap.clientHeight-120)+"px"}
function clic(e){const [i]=pick(e);if(i<0)return;$("tip").style.display="none";enfocar(i)}
function inicio(){flight=null;orbit.t.set(0,0,0);orbit.dist=zoomT=Math.min(3000,2400*Math.max(1,camera.aspect<1?1.9/camera.aspect:1));idleUntil=0}
function vistaInicial(){return {yaw:yawBien(orbit.yaw),pitch:0.32,dist:Math.min(3000,2400*Math.max(1,camera.aspect<1?1.9/camera.aspect:1)),t:new THREE.Vector3()}}
function inicioSuave(){volarA(vistaInicial(),null,()=>{idleUntil=0})}
// ---------- viaje: camino más corto real en la red, desde el centro del campo y pasando por un coautor ----------
function dijkstra(src){const dist=new Float64Array(NN).fill(Infinity),prev=new Int32Array(NN).fill(-1),H=[];dist[src]=0;H.push([0,src]);
  const up=()=>{let k=H.length-1;while(k){const p=(k-1)>>1;if(H[p][0]<=H[k][0])break;[H[p],H[k]]=[H[k],H[p]];k=p}};
  const dn=()=>{let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<H.length&&H[l][0]<H[m][0])m=l;if(r<H.length&&H[r][0]<H[m][0])m=r;if(m===k)break;[H[m],H[k]]=[H[k],H[m]];k=m}};
  while(H.length){const [d,u]=H[0];const L=H.pop();if(H.length){H[0]=L;dn()}if(d>dist[u])continue;
    for(let k=adjI[u];k<adjI[u+1];k++){const v=adjJ[k],nd=d+1/adjW[k];if(nd<dist[v]){dist[v]=nd;prev[v]=u;H.push([nd,v]);up()}}}return [dist,prev]}
function camino(prev,t){const c=[];for(let u=t;u>=0;u=prev[u])c.unshift(u);return c}
function rutaHacia(s){const ws=[...s.works],t=ws.reduce((a,b)=>D.nodes[b][4]>D.nodes[a][4]?b:a,ws[0]);
  const [d0,p0]=dijkstra(centro);let via=-1,bd=Infinity;
  for(const c of s.co){for(let k=adjI[c];k<adjI[c+1];k++)if(s.works.has(adjJ[k])&&d0[c]<bd){bd=d0[c];via=c}}  // trabajo de un coautor unido a tus trabajos
  let ruta;if(via>=0&&isFinite(bd)){const [,p1]=dijkstra(via);ruta=camino(p0,via).concat(camino(p1,t).slice(1))}else ruta=isFinite(d0[t])?camino(p0,t):[centro,t];
  return {ruta,t,via}}
function viajar(s){const {ruta,t,via}=rutaHacia(s);R3.ultimaRuta={ruta:ruta.map(i=>D.nodes[i][9]),destino:D.nodes[t][9],via:via>=0?D.nodes[via][9]:null};
  if(pathLine){scene.remove(pathLine);pathLine.geometry.dispose()}
  if(edges){const pa=edges.geometry.attributes.position.array,dd=edges.geometry.attributes.dp.array,R=ruta.map(V),q=new THREE.Vector3(),ln=new THREE.Line3();
    for(let v=0;v<dd.length;v++){q.set(pa[3*v],pa[3*v+1],pa[3*v+2]);let m=1e9;for(let k=0;k+1<R.length;k++){ln.set(R[k],R[k+1]);m=Math.min(m,ln.closestPointToPoint(q,true,new THREE.Vector3()).distanceTo(q))}dd[v]=m}
    edges.geometry.attributes.dp.needsUpdate=true}
  const g=new THREE.BufferGeometry().setFromPoints(ruta.map(V));pathLine=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffe3b8,transparent:true,opacity:0.85,depthWrite:false}));scene.add(pathLine);
  const tp=V(t),fin={yaw:yawBien(orbit.yaw+0.5),pitch:0.28,dist:Math.max(620,rad[t]*30),t:tp.clone()};
  const step=Math.max(1,Math.ceil(ruta.length/6)),ctrl=[camera.position.clone()];
  for(let k=0;k<ruta.length-1;k+=step){const p=V(ruta[k]),out=p.clone().normalize();ctrl.push(p.add(out.multiplyScalar(260)).add(new THREE.Vector3(0,140,0)))}  // a un lado del camino: se ve la red, no se atraviesan esferas
  ctrl.push(orbitPos(fin));
  const curva=new THREE.CatmullRomCurve3(ctrl,false,"centripetal");const L=curva.getLength();
  flight={curva,t0:now(),dur:RM?0:Math.min(5.5,Math.max(4.5,4.5+L/6000)),fin,mira:tp,ruta};salirFoco(true);$("r3skip").hidden=RM;
  if(RM)terminarViaje()}
function terminarViaje(){if(!flight)return;const f=flight;orbit.yaw=f.fin.yaw;orbit.pitch=f.fin.pitch;orbit.dist=zoomT=f.fin.dist;orbit.t.copy(f.fin.t);flight=null;$("r3skip").hidden=true;
  R3.uDof.dof.value=0;vel.yaw=vel.pitch=vel.px=vel.py=0;if(f.alFinal){idleUntil=now()+25;f.alFinal()}else{idleUntil=now()+1e9;iniciarHistoria()}}
// vuelo suave de la cámara a una órbita final: curva Catmull-Rom con un punto alto a un lado, 2 a 4 s (instantáneo con movimiento reducido)
function volarA(fin,mira,alFinal){if(!camera)return;const A=camera.position.clone(),B=orbitPos(fin),L=A.distanceTo(B);
  const M=A.clone().lerp(B,0.5),side=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3(0,1,0));if(side.lengthSq()<1)side.set(1,0,0);
  M.addScaledVector(side.normalize(),L*0.18).add(new THREE.Vector3(0,L*0.12,0));
  const curva=new THREE.CatmullRomCurve3(L<1?[A,B.clone().add(new THREE.Vector3(0,0,1))]:[A,M,B],false,"centripetal");
  flight={curva,t0:now(),dur:RM?0:Math.min(3,Math.max(1.5,1.3+L/3000)),fin,mira:mira||fin.t.clone(),alFinal:alFinal||(()=>{})};
  $("r3skip").hidden=true;if(RM)terminarViaje()}
const yawBien=y=>{y=Math.atan2(Math.sin(y),Math.cos(y));return Math.max(-0.8,Math.min(0.8,y))};
function orbitaHacia(i,dist){return {yaw:yawBien(orbit.yaw+0.35),pitch:0.24,dist:dist||Math.max(380,rad[i]*30),t:V(i)}}

function saltar(){if(flight){terminarViaje()}}
R3.volarA=volarA;
const ease=u=>u*u*u*(u*(u*6-15)+10);
// ---------- historia: pulsos por cada cita recibida, año por año ----------
function iniciarHistoria(){if(!sel)return;const ws=[...sel.works];const y0=Math.min(...ws.map(n=>D.nodes[n][1])),Y1=2026;
  const ev=[];const inn=new Map();
  for(let k=0;k<D.E.length;k+=2){const a=D.E[k],b=D.E[k+1];if(sel.works.has(b)&&!sel.works.has(a)){const y=D.nodes[a][1];ev.push([y,a,b]);const key=b*4096+y;inn.set(key,(inn.get(key)||0)+1)}}
  for(const n of ws){const s=D.ser[n];for(let k=0;k<s.length;k+=2){const y=Y0+s[k],c=s[k+1],ext=c-(inn.get(n*4096+y)||0);for(let j=0;j<ext;j++)ev.push([y,-1-j,n])}}
  ev.sort((p,q)=>p[0]-q[0]||p[2]-q[2]||p[1]-q[1]);
  const cap=R3.calidad==="alta"?260:90,porAnio=new Map();ev.forEach(e=>porAnio.set(e[0],(porAnio.get(e[0])||0)+1));
  const kmax=Math.max(1,...porAnio.values()),k=Math.max(1,Math.ceil(kmax/cap));      // 1 pulso = k citas (igual en todos los años)
  const sel2=[];let c=0;for(const e of ev){if(c%k===0)sel2.push(e);c++}
  const hsh=(a,b)=>{let h=(a*2654435761^b*40503)>>>0;h^=h>>>15;h=Math.imul(h,2246822507)>>>0;return (h>>>8)/16777216};
  const src=new Float32Array(sel2.length*3),dst=new Float32Array(sel2.length*3),t0=new Float32Array(sel2.length);
  sel2.forEach((e,i)=>{const [y,a,b]=e;const B=V(b);let A;if(a>=0)A=V(a);else{const u=hsh(b,y*97-a),v=hsh(y,b*31+a);const th=6.2832*u,ph=Math.acos(2*v-1);A=B.clone().add(new THREE.Vector3(Math.sin(ph)*Math.cos(th),Math.sin(ph)*Math.sin(th),Math.cos(ph)).multiplyScalar(520))}
    src.set([A.x,A.y,A.z],3*i);dst.set([B.x,B.y,B.z],3*i);t0[i]=(y-y0)+hsh(i,y)*0.85});
  // líneas de las citas desde trabajos del mapa (aristas reales de cita)
  if(citeLines){scene.remove(citeLines);citeLines.geometry.dispose()}
  const inl=ev.filter(e=>e[1]>=0),lp=new Float32Array(inl.length*6);inl.forEach((e,i)=>{const A=V(e[1]),B=V(e[2]);lp.set([A.x,A.y,A.z,B.x,B.y,B.z],6*i)});
  const lg=new THREE.BufferGeometry();lg.setAttribute("position",new THREE.BufferAttribute(lp,3));lg.setDrawRange(0,0);
  citeLines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xe9dcb8,transparent:true,opacity:0.22,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(citeLines);
  if(pulse){scene.remove(pulse);pulse.geometry.dispose()}
  const pg=new THREE.BufferGeometry();pg.setAttribute("position",new THREE.BufferAttribute(new Float32Array(sel2.length*3),3));pg.setAttribute("a",new THREE.BufferAttribute(new Float32Array(sel2.length),1));
  if(R3.cola){scene.remove(R3.cola);R3.cola.geometry.dispose()}
  const cg=new THREE.BufferGeometry();cg.setAttribute("position",new THREE.BufferAttribute(new Float32Array(sel2.length*6),3));cg.setAttribute("a",new THREE.BufferAttribute(new Float32Array(sel2.length*2),1));
  R3.cola=new THREE.LineSegments(cg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,vertexShader:"attribute float a;varying float va;void main(){va=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying float va;void main(){gl_FragColor=vec4(1.,.86,.55,va);}"}));R3.cola.frustumCulled=false;scene.add(R3.cola);
  pulse=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:{px:{value:(R3.calidad==="alta"?5.0:4.0)*Math.min(devicePixelRatio||1,2)}},
    vertexShader:"attribute float a;varying float va;uniform float px;void main(){va=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=a>0.?px:0.;}",
    fragmentShader:"varying float va;void main(){vec2 d=gl_PointCoord-.5;float q=dot(d,d);if(q>.25)discard;gl_FragColor=vec4(1.,.92,.68,va*(1.-q*3.));}"}));
  pulse.frustumCulled=false;scene.add(pulse);
  const tot={};for(const [y,n] of porAnio)tot[y]=n;
  hist={y0,Y1,src,dst,t0,n:sel2.length,k,tot,inl:inl.map(e=>e[0]),ini:now(),seg:Math.min(0.55,9/(Y1-y0+1)),play:!RM,pos:RM?(Y1-y0+1):0,total:ev.length};
  timeline(true)}
function pasoHistoria(dt){if(!hist)return;const h=hist;if(h.play){h.pos+=dt/h.seg;if(h.pos>=h.Y1-h.y0+1.2){h.pos=h.Y1-h.y0+1.2;h.play=false;$("r3tlp").textContent="▶"}}
  const a=pulse.geometry.attributes.a.array,p=pulse.geometry.attributes.position.array,T=0.9;
  const ca=R3.cola.geometry.attributes.a.array,cp=R3.cola.geometry.attributes.position.array;
  for(let i=0;i<h.n;i++){const u=(h.pos-h.t0[i])/T;if(u<0||u>1.15||RM){a[i]=0;ca[2*i]=ca[2*i+1]=0;continue}
    const uh=Math.min(1,u),ut=Math.max(0,u-0.16),eh=uh*uh*(3-2*uh),et=ut*ut*(3-2*ut),f=u>1?(1.15-u)/0.15:Math.min(1,u*8);
    for(let k=0;k<3;k++){const s0=h.src[3*i+k],d0=h.dst[3*i+k]-s0;p[3*i+k]=s0+d0*eh;cp[6*i+k]=s0+d0*eh;cp[6*i+3+k]=s0+d0*et}
    a[i]=u>1?0:0.95*f;ca[2*i]=0.9*f;ca[2*i+1]=0}
  R3.cola.geometry.attributes.a.needsUpdate=true;R3.cola.geometry.attributes.position.needsUpdate=true;
  pulse.geometry.attributes.a.needsUpdate=true;pulse.geometry.attributes.position.needsUpdate=true;
  const yr=h.y0+Math.floor(h.pos);let m=0;while(m<h.inl.length&&h.inl[m]<=yr)m++;citeLines.geometry.setDrawRange(0,m*2);timeline(false)}
function timeline(full){const el=$("r3tl");if(!hist){el.hidden=true;return}el.hidden=false;const h=hist,c=$("r3tlc");
  if(full){const d=Math.min(devicePixelRatio||1,2);c.width=c.clientWidth*d;c.height=c.clientHeight*d}
  const g=c.getContext("2d"),W=c.width,H=c.height,ny=h.Y1-h.y0+1,mx=Math.max(1,...Object.values(h.tot)),bw=W/ny,yr=Math.min(h.Y1,h.y0+Math.floor(h.pos));
  g.clearRect(0,0,W,H);for(let y=h.y0;y<=h.Y1;y++){const v=h.tot[y]||0,bh=(H-14*(W/c.clientWidth))*v/mx;g.fillStyle=y<=yr?"#e9dcb8":"#3a4466";g.fillRect((y-h.y0)*bw+1,H-bh,Math.max(1,bw-2),bh)}
  let acc=0;for(let y=h.y0;y<=yr;y++)acc+=h.tot[y]||0;
  $("r3tly").textContent=yr+" · "+fmt(h.tot[yr]||0)+((h.tot[yr]||0)===1?" cita":" citas")+" ese año · "+fmt(acc)+" acumuladas";
  if(full)$("r3tlk").textContent=(RM?"Movimiento reducido: sin pulsos animados. ":"")+"1 pulso = "+h.k+(h.k===1?" cita":" citas")+" · dorado: desde un trabajo del mapa · desde fuera: citas de trabajos que no están en el mapa"}
// ---------- leyenda de tamaño: radio real a la distancia del centro de la vista ----------
function leyenda(){const c=$("r3leg");if(!c)return;const d=Math.min(devicePixelRatio||1,2),W=c.clientWidth,H=c.clientHeight;if(c.width!==W*d||c.height!==H*d){c.width=W*d;c.height=H*d}
  const g=c.getContext("2d");g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);g.fillStyle="rgba(0,0,0,0.004)";g.fillRect(0,0,1,1);
  const dist=camera.position.distanceTo(flight?flight.mira:orbit.t),f=c.closest(".frame").clientHeight/2/Math.tan(camera.fov*Math.PI/360),s=f/dist;
  g.font="10.5px system-ui,-apple-system,sans-serif";g.textBaseline="top";g.textAlign="left";g.fillStyle="#9aa4c0";g.fillText("ÁREA ∝ CITAS · ESCALA FIJA",0,0);
  g.fillStyle="#7d88a8";g.fillText("a la distancia del centro de la vista",0,14);
  [10,100,1000].forEach((v,k)=>{const r=K_RADIO*Math.sqrt(v)*s,rr=Math.min(17,Math.max(0.8,r)),cx=36+k*78,cy=57;
    g.beginPath();g.arc(cx,cy,rr,0,7);g.strokeStyle="#c9d3ee";g.lineWidth=1;g.setLineDash(r>17?[3,3]:[]);g.stroke();g.setLineDash([]);
    g.fillStyle="#c9d3ee";g.textAlign="center";g.fillText(fmt(v)+((v)===1?" cita":" citas")+"",cx,80)});
  g.textAlign="left";g.fillStyle="#7d88a8";g.fillText("punteado: no cabe · el halo no cuenta",0,97)}
function marcas(){const c=$("r3ov");if(!c)return;const d=Math.min(devicePixelRatio||1,2),W=wrap.clientWidth,H=wrap.clientHeight;if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=W*d;c.height=H*d}
  const g=c.getContext("2d");g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);if(flight&&(now()-flight.t0)/flight.dur<0.7)return;
  {const f=H/2/Math.tan(camera.fov*Math.PI/360),v=new THREE.Vector3(),ring=(i,col,w,extra)=>{proyectar(i,v);if(v.z>1)return null;const x=(v.x+1)/2*W,y=(1-v.y)/2*H,rp=rad[i]*f/camera.position.distanceTo(V(i));
      g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(x,y,rp+extra,0,7);g.stroke();return [x,y,rp]};
    if(hovI>=0&&!ptrDown)ring(hovI,"rgba(255,255,255,.75)",1,4);
    g.font="400 11.5px system-ui,-apple-system,sans-serif";g.textBaseline="middle";g.shadowColor="#000";const wr=wrap.getBoundingClientRect(),usados=[];for(const id of ["r3fi","r3tour","srch","r3leg","r3tl","r3temas"]){const el=$(id);if(!el||el.hidden||!el.offsetParent)continue;const q=el.getBoundingClientRect();usados.push([q.left-wr.left-6,q.top-wr.top+(q.height)/2,q.width+12,q.height/2+8])}
    {const q=document.querySelector(".r3bar");if(q&&q.offsetParent){const b=q.getBoundingClientRect();usados.push([b.left-wr.left,b.top-wr.top+b.height/2,b.width,b.height/2+6])}}
    const choca=(x,y,w)=>usados.some(u=>Math.abs(u[1]-y)<(u[3]||7.5)+7.5&&x<u[0]+u[2]&&x+w>u[0]);
    for(const e of etiq){const r=ring(e.i,e.col,0.9,5);if(!r||!e.txt)continue;const der=r[0]>W*0.62,w=g.measureText(e.txt).width,x0=der?r[0]-r[2]-12-w:r[0]+r[2]+12;let y=r[1];
      let xx=x0;if(choca(xx,y,w)){const alt=der?r[0]+r[2]+12:r[0]-r[2]-12-w;if(!choca(alt,y,w))xx=alt}const y0=y;for(let k=0;k<6&&choca(xx,y,w);k++)y=y0+(k%2?-1:1)*16*(Math.floor(k/2)+1);if(choca(xx,y,w)||xx<4||xx+w>W-4)continue;usados.push([xx,y,w,0]);
      g.shadowBlur=8;g.fillStyle=e.col;g.textAlign="left";g.fillText(e.txt,xx,y);g.shadowBlur=0}}
  if(!sel)return;
  const f=H/2/Math.tan(camera.fov*Math.PI/360),v=new THREE.Vector3();let tgt=-1,tm=-1;for(const i of sel.works)if(D.nodes[i][4]>tm){tm=D.nodes[i][4];tgt=i}
  g.strokeStyle="#ffc98a";g.lineWidth=1.2;
  for(const i of sel.works){proyectar(i,v);if(v.z>1)continue;const x=(v.x+1)/2*W,y=(1-v.y)/2*H,rp=rad[i]*f/camera.position.distanceTo(V(i));g.globalAlpha=i===tgt?1:0.6;g.beginPath();g.arc(x,y,rp+(i===tgt?6:3.5),0,7);g.stroke()}
  g.globalAlpha=1;if(tgt>=0){proyectar(tgt,v);if(v.z<=1){const x=(v.x+1)/2*W,y=(1-v.y)/2*H,rp=rad[tgt]*f/camera.position.distanceTo(V(tgt));
    g.font="400 12px system-ui,-apple-system,sans-serif";g.fillStyle="#ffe2c2";g.textAlign="left";g.textBaseline="middle";g.shadowColor="#000";g.shadowBlur=6;
    {const t="Tu trabajo más citado · "+fmt(tm)+((tm)===1?" cita":" citas")+"",w=g.measureText(t).width;let xx=x+rp+12;if(xx+w>W-8)xx=x-rp-12-w;if(xx<8)xx=Math.max(8,W-8-w);g.fillText(t,xx,y)}g.shadowBlur=0}}}
// ---------- foco en un trabajo: viaje, resaltado (sus autores, quién lo cita) y ficha con ganchos ----------
const corto=(s,n=46)=>s.length>n?s.slice(0,n-1)+"…":s;
const autoresDe=i=>[...new Set(D.nodes[i][6].map(a=>D.pa[a]).filter(p=>p!=null))];
const citantes=i=>{const r=[];for(let k=cbI[i];k<cbI[i+1];k++)r.push(cbJ[k]);return r.sort((x,y)=>D.nodes[y][4]-D.nodes[x][4])};
const masCitado=(ws,sin)=>{let b=-1;for(const n of ws)if(n!==sin&&(b<0||D.nodes[n][4]>D.nodes[b][4]))b=n;return b};
function colorFoco(){if(!foco)return;const i=foco.i;cur=base.slice();const DIM=new THREE.Color(0x121827);
  for(let k=0;k<NN;k++){cur[3*k]=base[3*k]*0.06+DIM.r*0.42;cur[3*k+1]=base[3*k+1]*0.06+DIM.g*0.42;cur[3*k+2]=base[3*k+2]*0.06+DIM.b*0.42}
  const put=(k,c,f=1)=>{cur[3*k]=c.r*f;cur[3*k+1]=c.g*f;cur[3*k+2]=c.b*f};
  for(const k of foco.ci)put(k,C_CI,0.95);for(const k of foco.co)put(k,C_CO,1.0);if(foco.gem>=0)put(foco.gem,C_GE,1.7);put(i,C_YO,1.9);pintar();if(edges)edges.material.uniforms.base.value=0.04}
const FIL={t:-1,y:9999};let AN0=0,AN1=9999;
const filtroOn=()=>FIL.t>=0||FIL.y<AN1;
function fcol(){cur=base.slice();if(!filtroOn())return;for(let k=0;k<NN;k++){if((FIL.t>=0&&(D.ct[k]||0)!==FIL.t)||(FIL.y<AN1&&D.nodes[k][1]>FIL.y)){cur[3*k]*=0.07;cur[3*k+1]*=0.07;cur[3*k+2]*=0.07}}}
function filtrar(){if(foco||sel||tour){if(tour)cerrarRecorrido();salirFoco(true);sel=null;etiq=[];marcarHaces(null);if(haces)haces.material.uniforms.uDim.value=0;for(const id of ["r3fi","r3tl"]){const el=$(id);if(el)el.hidden=true}}
  fcol();pintar();if(edges)edges.material.uniforms.base.value=R3.calidad==="alta"?0.095:0.085;
  const on=filtroOn();$("r3ay").textContent=FIL.y;$("r3lim").hidden=!on;$("r3tem").classList.toggle("on",on);
  document.querySelectorAll("#r3temas .r3t").forEach(x=>x.setAttribute("aria-pressed",String(+x.dataset.k===FIL.t)))}
function limpiarRastro(){if(pathLine)pathLine.visible=false;if(citeLines)citeLines.visible=false;if(R3.cola)R3.cola.visible=false;if(pulse)pulse.visible=false}
function enfocar(i,o={}){if(!window.LISTO){addEventListener("azar-listo",()=>enfocar(i,o),{once:true});return}if(!R3.listo||i==null||i<0)return;if(!R3.activo)R3.tresD();limpiarRastro();
  hist=null;if(pulse)pulse.visible=false;if(R3.cola)R3.cola.visible=false;if(citeLines)citeLines.visible=false;$("r3tl").hidden=true;
  const ps=autoresDe(i),co=new Set();for(const p of ps)for(const n of PW[p])if(n!==i)co.add(n);
  foco={i,ps,co,ci:citantes(i),gem:o.gem!=null?o.gem:-1,nota:o.nota||"",kco:0,kci:0};sel=null;colorFoco();marcarHaces(new Set(foco.gem>=0?[i,foco.gem]:[i]));
  etiq=[{i,txt:corto(D.nodes[i][0])+" · "+fmt(D.nodes[i][4])+((D.nodes[i][4])===1?" cita":" citas")+"",col:"#ffd2a1"}];
  if(foco.gem>=0)etiq.push({i:foco.gem,txt:"su gemelo · "+fmt(D.nodes[foco.gem][4])+((D.nodes[foco.gem][4])===1?" cita":" citas")+"",col:"#bfe0ff"});
  const fin=foco.gem>=0?(()=>{const A=V(i),B=V(foco.gem),m=A.clone().lerp(B,0.5);const d=new THREE.Vector3().subVectors(B,A);return {yaw:yawBien(Math.atan2(d.x,d.z)+Math.PI/2),pitch:0.42,dist:Math.max(520,A.distanceTo(B)*1.25),t:m}})():orbitaHacia(i);
  volarA(fin,fin.t,()=>{});fichaTrabajo(i);R3.foco=D.nodes[i][9]}
function salirFoco(silencioso){if(!foco&&!etiq.length)return;foco=null;etiq=[];marcarHaces(null);if(!silencioso){fcol();pintar();if(edges)edges.material.uniforms.base.value=R3.calidad==="alta"?0.095:0.085}
  if(!sel&&$("r3fi"))$("r3fi").hidden=true}
const NIVEL=["misma revista, mismo año, mismo número de autores (1, 2, 3 o 4+) y mismo rango de referencias (0, 1–9, 10–24, 25–49 o 50+)","misma revista, mismo bienio y mismo tipo de documento","revistas del mismo cuartil de impacto, mismo año, mismo tema, mismo número de autores, mismo idioma y mismo tipo de documento","revistas del mismo cuartil de impacto, mismo bienio, mismo subcampo, mismo idioma, mismo tipo de documento y mismo rango de referencias","revistas del mismo cuartil de impacto, mismo trienio, mismo subcampo y mismo tipo de documento"];
function botonesHTML(tipo){return '<div class="r3gan">'+
  '<button class="dchip" data-g="co">'+(tipo==="p"?"VISITAR COAUTOR":"VISITAR A SU AUTOR")+'</button>'+
  '<button class="dchip" data-g="ci">'+(tipo==="p"?"QUIÉN ME CITA":"QUIÉN LO CITA")+'</button>'+
  '<button class="dchip" data-g="ge">UN GEMELO CON OTRO DESTINO</button>'+
  '<button class="dchip" data-g="az">SORPRÉNDEME</button></div>'}
function fichaTrabajo(i){if(!window.LISTO){addEventListener("azar-listo",()=>fichaTrabajo(i),{once:true});return}const el=$("r3fi");if(!el)return;if(window.VIVO&&VIVO.cargarObra){VIVO.cargarVN();VIVO.cargarObra(D.nodes[i][9])}const nd=D.nodes[i],g=D.g,ps=foco.ps;
  const au=ps.slice(0,6).map(p=>'<a href="#" data-p="'+p+'">'+esc(D.P[p][0])+'</a>').join(", ")+(ps.length>6?" y otros":"");
  const gl=g&&g.l[i]>=0?'<p class="r3gm">Sus '+fmt(g.n[i])+' gemelos ('+NIVEL[g.l[i]]+') van de '+fmt(Math.round(g.p10[i]))+' a '+fmt(Math.round(g.p90[i]))+' citas entre el percentil 10 y el 90.</p>':"";
  let nota=foco.nota;if(foco.gem>=0){const j=foco.gem,c1=D.nodes[i][4],c2=D.nodes[j][4];
    nota='Gemelo de «'+esc(corto(D.nodes[j][0],60))+'»: '+(g&&g.l[j]>=0?NIVEL[g.l[j]]:"mismas características ex ante")+'. Uno tiene '+fmt(Math.max(c1,c2))+((Math.max(c1,c2))===1?' cita':' citas')+' y el otro '+fmt(Math.min(c1,c2))+'. Al publicarse eran iguales en eso; el destino, no.'}
  el.innerHTML='<button class="r3x" aria-label="Cerrar ficha">×</button><div class="r3cle">TRABAJO</div><b>'+esc(nd[0])+'</b><small>'+nd[1]+' · '+esc(nd[2]||"sin revista")+'</small>'+(window.VIVO?VIVO.cabecera("t",i)+'<p class="r3sh">'+VIVO.boton("t",i)+'</p>':'')+
    (au?'<p class="r3au">'+au+'</p>':'')+'<p class="r3n"><b>'+fmt(nd[4])+'</b> citas'+(nd[7]>0?' · percentil justo '+Math.round(nd[7]*100):'')+'</p>'+gl+
    (nota?'<p class="r3nota">'+nota+'</p>':'')+(window.VIVO&&VIVO.secundarios("t",i)?'<p class="vva">'+VIVO.secundarios("t",i)+'</p>':'')+botonesHTML("t")+
    '<p class="r3cl"><span class="r3cle"><i style="background:#ffb35c"></i>este trabajo</span> <span class="r3cle"><i style="background:#7fd8c6"></i>otros de sus autores</span> <span class="r3cle"><i style="background:#e9dcb8"></i>quién lo cita (en el mapa)</span> '+(foco.gem>=0?' <span class="r3cle"><i style="background:#5fe3ff"></i>su gemelo</span> ':'')+'</p>';
  el.hidden=false;ganchos(el,"t")}
function fichaPersona(s){if(!window.LISTO){addEventListener("azar-listo",()=>fichaPersona(s),{once:true});return}const el=$("r3fi");if(!el)return;const ps=s.ps,ws=[...s.works],t=masCitado(ws,-1),tot=ws.reduce((x,n)=>x+D.nodes[n][4],0);
  el.innerHTML='<button class="r3x" aria-label="Cerrar ficha">×</button><div class="r3cle">PERFIL</div><b>'+ps.map(p=>esc(D.P[p][0])).join(" · ")+'</b>'+
    '<small>'+fmt(ws.length)+(ws.length===1?' trabajo':' trabajos')+' en el mapa · '+fmt(tot)+((tot)===1?' cita':' citas')+'</small>'+(window.VIVO?VIVO.cabecera("p",ps)+'<p class="r3sh">'+VIVO.boton("p",ps)+'</p>':'')+(t>=0?'<p class="r3n">Tu trabajo más citado: «'+esc(corto(D.nodes[t][0],70))+'», '+fmt(D.nodes[t][4])+((D.nodes[t][4])===1?' cita':' citas')+'.</p>':'')+(window.VIVO?'<p class="vva">'+VIVO.secundarios("p",ps)+'</p>':'')+
    botonesHTML("p")+'<p class="r3cl"><span class="r3cle"><i style="background:#ffb35c"></i>tus trabajos</span> <span class="r3cle"><i style="background:#7fd8c6"></i>de tus coautores</span> <span class="r3cle"><i style="background:#e9dcb8"></i>quién te cita o citas</span> </p>';
  el.hidden=false;ganchos(el,"p")}
function ganchos(el,tipo){el.querySelector(".r3x").onclick=()=>{el.hidden=true};if(window.VIVO)VIVO.enganchar(el);
  el.querySelectorAll("a[data-p]").forEach(x=>x.onclick=e=>{e.preventDefault();goPersons([+x.dataset.p])});
  el.querySelectorAll("button[data-g]").forEach(b=>{const g=b.dataset.g,r=gancho(g,tipo,true);if(r===null){b.disabled=true;b.title=g==="ci"?"Nadie del mapa lo cita todavía":g==="ge"?"No tiene al menos 10 gemelos":"Sin coautores en el mapa"}
    b.onclick=()=>gancho(g,tipo,false)})}
R3.gancho=g=>gancho(g,foco?"t":"p",false);
// cada gancho: devuelve null si no aplica; si probar=false, hace el viaje
function gancho(g,tipo,probar){
  if(g==="az"){if(!probar){let i=0;for(let k=0;k<50;k++){i=Math.floor(Math.random()*NN);if(D.nodes[i][6].length)break}enfocar(i,{nota:"Un trabajo al azar entre "+fmt(NN)+"."})}return 1}
  if(tipo==="t"&&foco){const i=foco.i;
    if(g==="co"){const ps=foco.ps;if(!ps.length)return null;if(!probar){const p=ps[foco.kco++%ps.length];goPersons([p])}return 1}
    if(g==="ci"){if(!foco.ci.length)return null;if(!probar){const j=foco.ci[foco.kci%foco.ci.length],k=foco.kci+1;enfocar(j,{nota:"Cita a «"+esc(corto(D.nodes[i][0],60))+"» ("+k+" de "+foco.ci.length+" que lo citan en el mapa)."})}return 1}
    if(g==="ge"){const j=OT?OT[i]:-1;if(j<0)return null;if(!probar)enfocar(j,{gem:i});return 1}}
  if(tipo==="p"&&sel){const s=sel;
    if(g==="co"){const L=[...s.coP.entries()].sort((x,y)=>y[1]-x[1]);if(!L.length)return null;if(!probar){R3.kco=(R3.kco||0);const p=L[R3.kco++%L.length][0];goPersons([p])}return 1}
    if(g==="ci"){const L=[];for(const w of s.works)for(const c of citantes(w))if(!s.works.has(c))L.push(c);if(!L.length)return null;
      if(!probar){const u=[...new Set(L)].sort((x,y)=>D.nodes[y][4]-D.nodes[x][4]);R3.kci=(R3.kci||0);const j=u[R3.kci++%u.length];enfocar(j,{nota:"Este trabajo te cita. Es el más citado de los "+fmt(u.length)+" trabajos del mapa que te citan; vuelve a pulsar para ver otro."})}return 1}
    if(g==="ge"){const t=masCitado([...s.works],-1),j=OT&&t>=0?OT[t]:-1;if(j<0)return null;if(!probar)enfocar(j,{gem:t});return 1}}
  return null}
// ---------- recorrido guiado: 5 paradas con datos reales, cada una con su n y su fuente ----------
function paradas(){const RG=D.rigor||{},gm=RG.gemelos||{},cm=RG.concentracion_mx||{valor:{}},I=D.impacto,RB=(D.robustez||{}).nulo_barajado||{},rg=(D.red3d||{}).recorrido_gemelos;
  const pcs=x=>(100*x).toFixed(0)+"%",ord=[...Array(NN).keys()].sort((x,y)=>D.nodes[y][4]-D.nodes[x][4]),top=ord.slice(0,Math.ceil(NN/100));
  const L=[{t:"Un campo entero",x:"Unos pocos puntos enormes y miles que casi no se ven. Cada punto es un trabajo de economía con al menos un autor en México; su área es proporcional a sus citas. Los colores son temas; las líneas tenues, el esqueleto de la red.",n:"n = "+fmt(NN)+" trabajos",f:"OpenAlex",
      ir:()=>{salirFoco();volarA(vistaInicial(),null,()=>{})}},
    {t:"Pocos se llevan mucho",x:"Brillan solo los trabajos del 1% más citado. Entre todos reúnen el "+pcs((cm.valor||{}).top1||0)+" de las citas del campo. Aquí el promedio no describe a nadie.",n:"n = "+fmt(cm.n||NN)+" trabajos; top 1% = "+fmt(top.length),f:"OpenAlex; concentración en datos/rigor.json",
      ir:()=>{salirFoco(true);cur=base.slice();const T=new Set(top);for(let k=0;k<NN;k++){if(!T.has(k)){cur[3*k]*=0.1;cur[3*k+1]*=0.1;cur[3*k+2]*=0.12}else{cur[3*k]*=1.05;cur[3*k+1]*=1.05;cur[3*k+2]*=1.05}}pintar();if(edges)edges.material.uniforms.base.value=0.08;
        etiq=[{i:ord[0],txt:"el más citado · "+fmt(D.nodes[ord[0]][4])+((D.nodes[ord[0]][4])===1?" cita":" citas")+"",col:"#f3e6c4"}];const c=new THREE.Vector3();top.forEach(k=>c.add(V(k)));c.multiplyScalar(1/top.length);volarA({yaw:0.45,pitch:0.34,dist:2600,t:c},c,()=>{})}}];
  if(rg){const [h,l]=rg.par;L.push({t:"Gemelos con otro destino",x:"Estos dos son gemelos del nivel más estricto: misma revista, mismo año, mismo número de autores y mismo rango de referencias. Uno tiene "+fmt(D.nodes[h][4])+((D.nodes[h][4])===1?" cita":" citas")+" y el otro "+fmt(D.nodes[l][4])+". Misma receta, otro planeta. Y no es un caso raro: entre gemelos (iguales en lo que se ve al publicar), el del percentil 90 suele tener "+(gm.razon_p90_p10_mediana||0).toFixed(1)+" veces las citas del percentil 10.",n:"mediana; n = "+fmt(gm.n||0)+" artículos con 10 años o más; par mostrado: el contraste más claro del nivel más estricto",f:"OpenAlex; analisis/gemelos.py",
      ir:()=>{enfocar(h,{gem:l});$("r3fi").hidden=true}});
    L.push({t:"Un tercio",x:"Aquí brilla todo su grupo de gemelos, más claro cuantas más citas. Lo que se ve al publicar (revista o su cuartil, año, tema, autores, idioma, tipo y referencias) explica apenas el "+pcs(gm.R2||0)+" de la varianza de log(1 + citas); el "+pcs(gm.no_explicada||0)+" queda sin explicar: no estaba escrito en ningún lado el día que salieron. Con Semantic Scholar sale casi igual.",n:"R² en n = "+fmt(gm.n||0)+" artículos",f:"OpenAlex y Semantic Scholar; analisis/gemelos.py",
      ir:()=>{salirFoco(true);const G=rg.grupo,mx=Math.max(1,...G.map(k=>D.nodes[k][4]));cur=base.slice();for(let k=0;k<NN;k++){cur[3*k]*=0.1;cur[3*k+1]*=0.1;cur[3*k+2]*=0.12}
        for(const k of G){const f=0.25+0.75*Math.log1p(D.nodes[k][4])/Math.log1p(mx);cur[3*k]=C_CI.r*f;cur[3*k+1]=C_CI.g*f;cur[3*k+2]=C_CI.b*f}pintar();if(edges)edges.material.uniforms.base.value=0.06;
        const gs=[...G].sort((x,y)=>D.nodes[y][4]-D.nodes[x][4]);etiq=gs.map((k,j)=>({i:k,txt:j===0||j===gs.length-1?fmt(D.nodes[k][4])+((D.nodes[k][4])===1?" cita":" citas")+"":"",col:"#e9dcb8"}));const c=new THREE.Vector3();G.forEach(k=>c.add(V(k)));c.multiplyScalar(1/G.length);let r=0;G.forEach(k=>r=Math.max(r,V(k).distanceTo(c)));volarA({yaw:-0.35,pitch:0.4,dist:Math.max(800,r*2.4),t:c},c,()=>{})}})}
  L.push({t:"El mejor trabajo, en cualquier momento",x:(I&&I.se_cumple?"En una carrera, el artículo más citado puede ser el primero, el último o cualquiera de en medio, con la misma probabilidad (la regla del impacto aleatorio de Sinatra y Barabási). ":"")+"Y el «rico se hace más rico» existe pero pesa poco: descontado lo que ya reproduce un reparto al azar, el apego preferencial añade β ≈ "+(RB.exceso_beta!=null?RB.exceso_beta.toFixed(2):"0.03")+". Menos de lo que cuentan los manuales. Ahora te toca: búscate.",
    n:(I&&I.se_cumple?"n = "+fmt(I.principal.n_personas)+" personas con 10 o más trabajos (KS p = "+I.principal.KS_uniforme.p.toFixed(2)+"); ":"")+"apego: nulo barajado",f:"OpenAlex; analisis/impacto_aleatorio.py y analisis/robustez.py",
    ir:()=>{salirFoco();volarA(vistaInicial(),null,()=>{autoRot=!RM;idleUntil=0})},fin:true});
  return L}
function recorrido(k){if(!window.LISTO){addEventListener("azar-listo",()=>recorrido(k),{once:true});return}limpiarRastro();if(!tour)tour={L:paradas(),k:0};tour.k=Math.max(0,Math.min(tour.L.length-1,k));const s=tour.L[tour.k],el=$("r3tour");
  if($("r3fi"))$("r3fi").hidden=true;hist=null;if(pulse)pulse.visible=false;if(R3.cola)R3.cola.visible=false;$("r3tl").hidden=true;autoRot=false;
  el.innerHTML='<div class="r3cle">RECORRIDO · '+(tour.k+1)+' DE '+tour.L.length+'</div><b>'+s.t+'</b><p>'+s.x+'</p><p class="r3src">'+s.n+' · Fuente: '+s.f+'</p>'+
    '<div class="r3gan"><button class="dchip" id="r3ta"'+(tour.k?'':' disabled')+'>← ANTERIOR</button>'+(s.fin?'<button class="dchip" id="r3tb">BÚSCATE</button>':'<button class="dchip" id="r3ts">SIGUIENTE →</button>')+'<button class="dchip" id="r3tx">SALIR</button></div>';
  el.hidden=false;$("r3ta").onclick=()=>recorrido(tour.k-1);if($("r3ts"))$("r3ts").onclick=()=>recorrido(tour.k+1);$("r3tx").onclick=cerrarRecorrido;
  if($("r3tb"))$("r3tb").onclick=()=>{cerrarRecorrido();const q=$("q");if(q){q.focus()}};s.ir();R3.parada=tour.k}
function cerrarRecorrido(){tour=null;$("r3tour").hidden=true;salirFoco();R3.parada=null}
R3.exactas=v=>{exactas=!!v;if(haces)haces.material.uniforms.uExact.value=exactas?1:0};R3.recorrido=k=>recorrido(k||0);R3.enfocar=i=>enfocar(i);R3.empujar=(vy,vp)=>{vel.yaw=vy;vel.pitch=vp||0;idleUntil=now()+12};   // solo para grabar la inercia en video
// ---------- tarjeta para compartir: ego-red 3D (sus trabajos al centro, coautores y quién cita), resto tenue ----------
function lineasEgo(s){const g=new THREE.Group(),mk=(pares,col,op)=>{if(!pares.length)return;const p=new Float32Array(pares.length*6);pares.forEach(([x,y],k)=>{p.set([P[3*x],P[3*x+1],P[3*x+2],P[3*y],P[3*y+1],P[3*y+2]],6*k)});
    const ge=new THREE.BufferGeometry();ge.setAttribute("position",new THREE.BufferAttribute(p,3));g.add(new THREE.LineSegments(ge,new THREE.LineBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending})))};
  if(!haces)mk(s.links.slice(0,600),0xe9dcb8,0.16);   // con haces, sus citas ya van iluminadas y agrupadas
  mk(s.colinks.slice(0,400),0x7fd8c6,0.1);return g}
function envolver(g,txt,x,y,w,lh,max){const ws=txt.split(/\s+/);let l="",n=0;for(let k=0;k<ws.length;k++){const t=l?l+" "+ws[k]:ws[k];
    if(g.measureText(t).width>w&&l){if(n===max-1){let u=l;while(g.measureText(u+"…").width>w&&u.length)u=u.slice(0,-1);g.fillText(u.replace(/[\s,;:.]+$/,"")+"…",x,y+n*lh);return n+1}g.fillText(l,x,y+n*lh);n++;l=ws[k]}else l=t}
  if(l){g.fillText(l,x,y+n*lh);n++}return n}
R3.tarjeta=(W,H,opc={})=>{let s=sel||(typeof S!=="undefined"&&S.sel);const tI=opc.t!=null?+opc.t:-1;
  // tarjeta de un trabajo: su ego-red es el trabajo, los otros trabajos de sus autores y quién lo cita
  if(tI>=0&&R3.listo){const ps=autoresDe(tI),co=new Set();for(const p of ps)for(const n of (PW[p]||[]))if(n!==tI)co.add(n);const ci=citantes(tI);s={ps,works:new Set([tI]),co,cites:new Set(ci),links:ci.slice(0,600).map(k=>[k,tI]),colinks:[]}}
  if(!R3.listo||!s)return null;
  const p0=s.ps[0],ws=[...s.works],E=[...ws,...s.co,...s.cites];
  // colores de la ego-red
  const guarda=cur.slice();cur=base.slice();const DIM=new THREE.Color(0x121827);for(let i=0;i<NN;i++){cur[3*i]=base[3*i]*0.05+DIM.r*0.38;cur[3*i+1]=base[3*i+1]*0.05+DIM.g*0.38;cur[3*i+2]=base[3*i+2]*0.05+DIM.b*0.38}
  const put=(i,c,f)=>{cur[3*i]=c.r*f;cur[3*i+1]=c.g*f;cur[3*i+2]=c.b*f};for(const i of s.cites)put(i,C_CI,0.95);for(const i of s.co)put(i,C_CO,1.0);for(const i of ws)put(i,C_YO,ws.length>20?0.95:1.25);pintar();
  const eb=edges?edges.material.uniforms.base.value:0;if(edges)edges.material.uniforms.base.value=0.035;const vis=[pathLine,citeLines,R3.cola,pulse].map(o=>o&&o.visible);limpiarRastro();
  marcarHaces(new Set(ws));if(haces)haces.material.uniforms.uDim.value=1;const L=lineasEgo(s);scene.add(L);
  // encuadre: centro en sus trabajos; radio que cubre al 85% de su ego-red
  const c=new THREE.Vector3();ws.forEach(i=>c.add(V(i)));c.multiplyScalar(1/ws.length);const ds=E.map(i=>V(i).distanceTo(c)).sort((x,y)=>x-y);
  const r=Math.min(1500,Math.max(140,ds[Math.floor(0.76*(ds.length-1))]||140)),fov=camera.fov*Math.PI/180,dist=r/Math.tan(fov/2)*1.08;
  const pos0=camera.position.clone(),q0=camera.quaternion.clone(),asp0=camera.aspect,uI0=R3.uI.value,dof0=R3.uDof.dof.value;
  const o={yaw:opc.yaw!=null?opc.yaw:0.42,pitch:0.3,dist,t:c};camera.position.copy(orbitPos(o));camera.lookAt(c);camera.aspect=W/H;camera.setViewOffset(W,H,-0.19*W,0,W,H);camera.updateProjectionMatrix();
  R3.uI.value=1;R3.uDof.dof.value=0;
  const pr0=renderer.getPixelRatio(),sz=new THREE.Vector2();renderer.getSize(sz);renderer.setPixelRatio(1);renderer.setSize(W,H,false);if(composer)composer.setSize(W,H);dibujar();
  const out=document.createElement("canvas");out.width=W;out.height=H;const g=out.getContext("2d");g.fillStyle="#04050a";g.fillRect(0,0,W,H);g.drawImage(renderer.domElement,0,0,W,H);
  // anillo en su trabajo más citado
  const t=masCitado(ws,-1),v=V(t).project(camera),x=(v.x+1)/2*W,y=(1-v.y)/2*H,rp=rad[t]*(H/2/Math.tan(fov/2))/camera.position.distanceTo(V(t));
  // foco suave (anotación 2D, no cambia el disco): un resplandor tenue sobre cada uno de sus trabajos, para que se vean aunque tengan pocas citas
  g.globalCompositeOperation="lighter";const hf=H/2/Math.tan(fov/2);for(const w of ws.slice(0,60)){const q=V(w).project(camera);if(q.z>1)continue;const px=(q.x+1)/2*W,py=(1-q.y)/2*H,rr=Math.max(26,rad[w]*hf/camera.position.distanceTo(V(w))*3.2);
    const gg=g.createRadialGradient(px,py,0,px,py,rr);gg.addColorStop(0,"rgba(255,179,92,"+(0.3/Math.max(1,Math.sqrt(ws.length/3))).toFixed(3)+")");gg.addColorStop(1,"rgba(255,179,92,0)");g.fillStyle=gg;g.beginPath();g.arc(px,py,rr,0,7);g.fill();
    g.fillStyle="rgba(255,230,200,.9)";g.beginPath();g.arc(px,py,1.6,0,7);g.fill()}g.globalCompositeOperation="source-over";
  g.strokeStyle="rgba(255,210,161,.9)";g.lineWidth=1.6;g.beginPath();g.arc(x,y,Math.max(14,rp+9),0,7);g.stroke();
  // restaura la vista del sitio
  scene.remove(L);L.traverse(o=>{if(o.geometry)o.geometry.dispose()});camera.clearViewOffset();camera.aspect=asp0;camera.position.copy(pos0);camera.quaternion.copy(q0);camera.updateProjectionMatrix();
  renderer.setPixelRatio(pr0);renderer.setSize(sz.x,sz.y,false);if(composer)composer.setSize(sz.x,sz.y);R3.uI.value=uI0;R3.uDof.dof.value=dof0;
  cur=guarda;pintar();if(edges)edges.material.uniforms.base.value=eb;[pathLine,citeLines,R3.cola,pulse].forEach((o,k)=>{if(o)o.visible=vis[k]});
  // textos: velo a la izquierda, nombre grande, su dato, marca y URL (legibles en miniatura)
  const gr=g.createLinearGradient(0,0,W*0.62,0);gr.addColorStop(0,"rgba(4,5,10,.94)");gr.addColorStop(0.62,"rgba(4,5,10,.72)");gr.addColorStop(1,"rgba(4,5,10,0)");g.fillStyle=gr;g.fillRect(0,0,W,H);
  const M=64,TW=W*0.47;g.textBaseline="alphabetic";g.textAlign="left";
  g.fillStyle="#ffb35c";[[0,0],[13,-7],[22,5]].forEach(([dx,dy],k)=>{g.beginPath();g.arc(M+4+dx,M+6+dy,k?3:4.5,0,7);g.fill()});g.strokeStyle="rgba(255,179,92,.5)";g.lineWidth=1.2;g.beginPath();g.moveTo(M+4,M+6);g.lineTo(M+17,M-1);g.lineTo(M+26,M+11);g.stroke();
  g.font="500 21px system-ui,-apple-system,sans-serif";g.fillStyle="#e9dcb8";if("letterSpacing" in g)g.letterSpacing="4px";g.fillText("AZAROGRAFÍA",M+44,M+14);if("letterSpacing" in g)g.letterSpacing="0px";
  const nd=tI>=0?D.nodes[tI]:null,nombre=nd?nd[0]:D.P[p0][0];let fs=nd?46:66;const fmin=nd?30:44,lmax=nd?3:2;g.font="500 "+fs+"px system-ui,-apple-system,sans-serif";while(g.measureText(nombre).width>TW*(lmax-0.1)&&fs>fmin){fs-=2;g.font="500 "+fs+"px system-ui,-apple-system,sans-serif"}
  g.fillStyle="#ffffff";const nl=envolver(g,nombre,M,M+(nd?104:118),TW,fs*1.08,lmax);let yy=M+(nd?104:118)+(nl-1)*fs*1.08;
  const tot=ws.reduce((x,n)=>x+D.nodes[n][4],0);g.font="400 21px system-ui,-apple-system,sans-serif";g.fillStyle="#9aa4bd";yy+=40;
  if(nd){let sub=nd[1]+(nd[2]?" · "+nd[2]:"");while(g.measureText(sub+" · "+fmt(nd[4])+((nd[4])===1?" cita":" citas")+"").width>TW&&sub.length>8)sub=sub.slice(0,-2);g.fillText((sub!==nd[1]+(nd[2]?" · "+nd[2]:"")?sub.replace(/\s+$/,"")+"…":sub)+" · "+fmt(nd[4])+((nd[4])===1?" cita":" citas")+"",M,yy)}
  else g.fillText(fmt(ws.length)+(ws.length===1?" trabajo":" trabajos")+" · "+fmt(tot)+((tot)===1?" cita":" citas")+"",M,yy);
  const dato=opc.dato||(nd?"":(typeof hdText==="function"?hdText(p0,"su",64):""));g.font="400 29px system-ui,-apple-system,sans-serif";g.fillStyle="#f3e6c4";yy+=58;if(dato)yy+=(envolver(g,dato,M,yy,TW,39,(nl>1?4:5)+(H>650?1:0))-1)*39;
  const url=(siteURL?siteURL():location.origin+"/").replace(/^https?:\/\//,"").replace(/\/$/,"")+(nd?"/t/"+nd[9]:"/a/"+D.auth[D.P[p0][1][0]][0]);
  g.font="500 22px system-ui,-apple-system,sans-serif";g.fillStyle="#c8d0e4";g.fillText(url,M,H-M+8);if(opc.fuente){g.font="400 15px system-ui,-apple-system,sans-serif";g.fillStyle="#8d97ae";envolver(g,opc.fuente,M,H-M-40,TW,19,2)}
  g.font="400 15px system-ui,-apple-system,sans-serif";g.textAlign="right";const lx=W-40;let ly=H-40;
  (nd?[["quién lo cita","#e9dcb8"],["otros de sus autores","#7fd8c6"],["este trabajo","#ffb35c"]]:[["quién lo cita","#e9dcb8"],["coautores","#7fd8c6"],["sus trabajos","#ffb35c"]]).forEach(([tx,col])=>{g.fillStyle="#aab3c8";g.fillText(tx,lx,ly);const w=g.measureText(tx).width;g.fillStyle=col;g.beginPath();g.arc(lx-w-12,ly-5,5,0,7);g.fill();ly-=24});
  g.fillStyle="#7d879f";g.fillText("área ∝ citas · escala fija",lx,ly-2);
  return out};
// resalta un conjunto de trabajos (panel «Lo nuevo de lo que sigues»): atenúa el resto, marca sus haces y encuadra
R3.resaltar=(ns,txt)=>{if(!R3.listo||!ns||!ns.length)return;if(!R3.activo)R3.tresD();salirFoco(true);sel=null;limpiarRastro();
  cur=base.slice();const DIM=new THREE.Color(0x121827);for(let i=0;i<NN;i++){cur[3*i]=base[3*i]*0.08+DIM.r*0.4;cur[3*i+1]=base[3*i+1]*0.08+DIM.g*0.4;cur[3*i+2]=base[3*i+2]*0.08+DIM.b*0.4}
  for(const i of ns){cur[3*i]=C_YO.r*1.2;cur[3*i+1]=C_YO.g*1.2;cur[3*i+2]=C_YO.b*1.2}pintar();marcarHaces(new Set(ns));if(haces)haces.material.uniforms.uDim.value=1;
  etiq=ns.slice(0,3).map(i=>({i,txt:corto(D.nodes[i][0],48)+(txt?" · "+txt:""),col:"#ffd2a1"}));
  const c=new THREE.Vector3();ns.forEach(i=>c.add(V(i)));c.multiplyScalar(1/ns.length);const r=Math.max(260,...ns.map(i=>V(i).distanceTo(c)));
  autoRot=false;volarA({yaw:yawBien(orbit.yaw+0.3),pitch:0.3,dist:Math.min(3000,r*2.3),t:c},c,()=>{})};
R3.tarjetaPNG=async(W,H,mime,q)=>{await document.fonts.load("500 60px system-ui,-apple-system,sans-serif");await document.fonts.load("400 30px system-ui,-apple-system,sans-serif");await document.fonts.load("500 22px system-ui,-apple-system,sans-serif");const c=R3.tarjeta(W||1200,H||630);return c?c.toDataURL(mime||"image/png",q||0.9):null};
// ---------- bucle ----------
let rotV=0;function tick(){const t=now(),dt=Math.min(0.05,Math.max(0,t-(lastT||t)));lastT=t;
  if(R3.intro0==null)R3.intro0=t;if(!RM){const u=Math.min(1,(t-R3.intro0)/2.6);R3.uI.value=u;if(u<1&&!flight&&!ptrDown&&!sel&&!foco){const e=1-Math.pow(1-u,3);orbit.dist=zoomT*(1.28-0.28*e)}}
  if(!RM&&!R3.volo&&R3.uI.value>=1&&t-R3.intro0>3.4){R3.volo=true;if(!flight&&!ptrDown&&!sel&&!foco&&!tour&&!filtroOn()&&idleUntil<=now()){
    let m=0;for(let i=1;i<NN;i++)if(D.nodes[i][4]>D.nodes[m][4])m=i;const fin=orbitaHacia(m,1250);etiq=[{i:m,txt:"el más citado · "+fmt(D.nodes[m][4])+((D.nodes[m][4])===1?" cita":" citas")+"",col:"#f3e6c4"}];volarA(fin,fin.t,()=>{})}}
  if(flight){const u=Math.max(0,Math.min(1,(t-flight.t0)/flight.dur)),e=ease(u);camera.position.copy(flight.curva.getPointAt(e));
    const ahead=flight.curva.getPointAt(Math.min(1,e+0.06)),w=Math.min(1,Math.max(0,(u-0.45)/0.5)),lk=ahead.lerp(flight.mira,w*w*(3-2*w));camera.lookAt(lk);
    R3.uDof.fz.value=camera.position.distanceTo(flight.mira);R3.uDof.dof.value=RM?0:0.85*Math.sin(Math.PI*u);
    if(u>=1)terminarViaje()}
  else{const k=Math.exp(-3.2*dt);orbit.yaw+=vel.yaw*dt;orbit.pitch=Math.max(-1.45,Math.min(1.45,orbit.pitch+vel.pitch*dt));if(vel.px||vel.py)desplazar(vel.px*dt,vel.py*dt);
    vel.yaw*=k;vel.pitch*=k;vel.px*=k;vel.py*=k;if(Math.abs(vel.px)+Math.abs(vel.py)<2)vel.px=vel.py=0;
    if(R3.uI.value>=1||RM)orbit.dist+=(zoomT-orbit.dist)*(1-Math.exp(-6*dt));
    const on=(autoRot&&t>idleUntil&&!ptrDown&&!RM)?1:0;rotV+=(on-rotV)*(1-Math.exp(-0.8*dt));
    if(rotV>0.001){R3.fase=(R3.fase==null?Math.asin(Math.max(-1,Math.min(1,yawBien(orbit.yaw)/0.75))):R3.fase)+dt*0.05*rotV;const obj=0.75*Math.sin(R3.fase);orbit.yaw+=(obj-orbit.yaw)*(1-Math.exp(-0.5*dt*rotV))}else R3.fase=null;camera.position.copy(orbitPos(orbit));camera.lookAt(orbit.t)}
  if(pts)pts.material.uniforms.k.value=wrap.clientHeight*renderer.getPixelRatio()/2/Math.tan(camera.fov*Math.PI/360);
  if(haces)haces.material.uniforms.uDim.value=(sel||foco)?1:(tour?0.55:0);pasoHistoria(dt);dibujar();leyenda();marcas();
  if(clock==null&&dt>0){dtS.push(dt);if(dtS.length>240)dtS.shift()}
  if(clock==null&&R3.calidad==="alta"&&!Q.get("calidad")){fpsS.push(dt);if(fpsS.length===150){const m=fpsS.slice(30).reduce((a,b)=>a+b,0)/120;R3.fps=Math.round(1/m);
    if(m>0.034){R3.degradado=true;if(composer){composer=null;R3.bloom=false;fpsS=[]}else cambiarCalidad("ligera")}}}}
R3.fpsAhora=()=>{if(dtS.length<30)return null;const s=dtS.slice(-180),m=s.reduce((a,b)=>a+b,0)/s.length;return Math.round(10/m)/10};
function bucle(){if(!R3.activo)return;if(clock==null)tick();requestAnimationFrame(bucle)}
function cambiarCalidad(q){R3.calidad=q;const s=sel;renderer.dispose();scene.clear();const nc=cv.cloneNode();cv.replaceWith(nc);cv=nc;meshB=meshS=pts=null;pathLine=citeLines=pulse=null;hist=null;composer=null;edges=null;construir();if(s)R3.select(s,true);$("r3q").hidden=q!=="ligera"}
// ---------- interfaz ----------
function ui(){const f=$("frame1");wrap=$("stage");
  cv=document.createElement("canvas");cv.id="g3";cv.setAttribute("role","img");cv.setAttribute("aria-label","Red 3D de "+fmt(NN)+" trabajos: cada esfera es un trabajo y su área es proporcional a sus citas. La vista plana muestra los mismos datos.");wrap.appendChild(cv);
  const b=document.createElement("div");b.className="r3bar";b.innerHTML='<button class="dchip r3home" id="r3home" title="Volver a la vista general (H)" aria-label="Inicio: volver a la vista general"><svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M2 7.5 8 2.5l6 5M3.8 6.3V13.5h3V10h2.4v3.5h3V6.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>Inicio</button><button class="dchip" id="r3tour0">Recorrido</button><button class="dchip" id="r3tem" aria-expanded="false">Filtrar</button><button class="dchip" id="r3mas" aria-expanded="false" aria-label="Más opciones">Más</button><span class="r3extra"><button class="dchip" id="r3az">Sorpréndeme</button><button class="dchip" id="r3exac" aria-pressed="false" title="Cada cita como recta, sin agrupar">Líneas exactas</button><button class="dchip" id="r3plana" aria-pressed="false">Vista plana</button><button class="dchip" id="r3giro" aria-pressed="'+(!autoRot)+'">'+(autoRot?"Pausar giro":"Girar")+'</button></span><span class="r3q" id="r3q"'+(R3.calidad==="ligera"?"":" hidden")+'>versión ligera</span>';f.appendChild(b);
  const ov=document.createElement("canvas");ov.id="r3ov";ov.setAttribute("aria-hidden","true");wrap.appendChild(ov);
  const lg=document.createElement("canvas");lg.id="r3leg";lg.setAttribute("aria-hidden","true");f.appendChild(lg);
  const ky=document.createElement("p");ky.id="r3key";ky.innerHTML="Cada punto es un trabajo · tamaño = citas · color = tema · cerca = se citan entre sí";f.appendChild(ky);
  const sk=document.createElement("button");sk.id="r3skip";sk.className="dchip";sk.hidden=true;sk.textContent="Saltar (Esc)";sk.onclick=saltar;f.appendChild(sk);
  const tl=document.createElement("div");tl.id="r3tl";tl.hidden=true;tl.innerHTML='<div class="r3tlh"><button id="r3tlp" class="dchip" aria-label="Reproducir o pausar la historia">❚❚</button><span id="r3tly"></span></div><canvas id="r3tlc" aria-label="Citas por año"></canvas><div id="r3tlk"></div>';f.appendChild(tl);
  $("r3tlp").onclick=()=>{if(!hist)return;if(!hist.play&&hist.pos>=hist.Y1-hist.y0+1)hist.pos=0;hist.play=!hist.play;$("r3tlp").textContent=hist.play?"❚❚":"▶"};
  $("r3tlc").onclick=e=>{if(!hist)return;const r=e.target.getBoundingClientRect();hist.pos=(e.clientX-r.left)/r.width*(hist.Y1-hist.y0+1);hist.play=false;$("r3tlp").textContent="▶";pasoHistoria(0)};
  const fi=document.createElement("div");fi.id="r3fi";fi.className="r3panel";fi.hidden=true;fi.setAttribute("aria-live","polite");f.appendChild(fi);
  const to=document.createElement("div");to.id="r3tour";to.className="r3panel";to.hidden=true;to.setAttribute("aria-live","polite");f.appendChild(to);
  const tm=document.createElement("div");tm.id="r3temas";tm.className="r3panel";tm.hidden=true;
  const ys=[];for(let i=0;i<NN;i++){const y=D.nodes[i][1];if(y>=1900)ys.push(y)}AN0=Math.min(...ys);AN1=Math.min(Math.max(...ys),+String((D.meta&&D.meta.fecha)||'2026').slice(0,4)||2026);FIL.y=AN1;
  tm.innerHTML='<label class="r3an"><span class="r3cle">Hasta el año <b id="r3ay">'+AN1+'</b></span><input type="range" id="r3an" min="'+AN0+'" max="'+AN1+'" step="1" value="'+AN1+'" aria-label="Mostrar trabajos publicados hasta el año"></label><div class="r3cle">Tema</div><div class="r3tm">'+(D.clT&&D.clT[0]||[]).map((n,k)=>'<button type="button" class="r3t" data-k="'+k+'" aria-pressed="false"><i style="background:#'+new THREE.Color(PAL[k%PAL.length]).multiplyScalar(0.85).getHexString()+'"></i>'+esc(n)+'</button>').join("")+'</div><button type="button" class="dchip" id="r3lim" hidden>Quitar filtros</button>';f.appendChild(tm);
  tm.querySelectorAll(".r3t").forEach(x=>x.onclick=()=>{const k=+x.dataset.k;FIL.t=FIL.t===k?-1:k;filtrar()});
  $("r3an").oninput=e=>{FIL.y=+e.target.value;filtrar()};$("r3lim").onclick=()=>{FIL.t=-1;FIL.y=AN1;$("r3an").value=AN1;filtrar()};
  $("r3mas").onclick=()=>{const o=b.classList.toggle("abre");$("r3mas").setAttribute("aria-expanded",String(o))};
  $("r3tem").onclick=()=>{tm.hidden=!tm.hidden;$("r3tem").setAttribute("aria-expanded",String(!tm.hidden))};
  $("r3tour0").onclick=()=>{if(tour)cerrarRecorrido();else recorrido(0)};$("r3az").onclick=()=>gancho("az","t",false);
  $("r3exac").onclick=()=>{exactas=!exactas;if(haces)haces.material.uniforms.uExact.value=exactas?1:0;$("r3exac").setAttribute("aria-pressed",String(exactas));$("r3exac").textContent=exactas?"Líneas agrupadas":"Líneas exactas"};
  $("r3home").onclick=()=>R3.inicio();$("r3plana").onclick=()=>R3.plana();$("r3giro").onclick=()=>{autoRot=!autoRot;idleUntil=0;$("r3giro").textContent=autoRot?"Pausar giro":"Girar";$("r3giro").setAttribute("aria-pressed",String(!autoRot))};
  const pb=document.createElement("button");pb.id="r3vol";pb.className="dchip";pb.hidden=true;pb.textContent="Vista 3D";pb.onclick=()=>R3.tresD();f.appendChild(pb);
  const cap=$("cap1");if(cap)cap.insertAdjacentHTML("afterend",' <span id="cap3d" class="cap-d">Vista 3D: mismas posiciones x e y del mapa plano; la profundidad separa temas. Líneas: todas las citas entre trabajos del mapa, agrupadas por fuerzas ('+(typeof ref==="function"?ref("holten"):"Holten y van Wijk, 2009")+'); el agrupamiento solo cambia el trazo, no los datos. Radio = '+K_RADIO+'·√citas (área ∝ citas; mínimo '+R_MIN+' para que se vean los trabajos sin citas). Al buscarte, la cámara sigue el camino más corto real desde el centro; después cada pulso es una cita recibida en su año. El brillo y el desenfoque son estéticos y no cambian el disco, que es lo que mide las citas.</span>')}
// «Inicio»: vuelve a la vista general con un vuelo de 1.5 a 2 s (corte sin animación con movimiento reducido), cierra ficha y
// recorrido, limpia resaltado, pulsos y búsqueda, reanuda el giro y deja la URL en la raíz (sin perfil en el hash ni en la ruta)
R3.inicio=()=>{if(!R3.listo)return;
  if(tour)cerrarRecorrido();salirFoco(true);sel=null;etiq=[];foco=null;marcarHaces(null);
  if(haces)haces.material.uniforms.uDim.value=0;FIL.t=-1;FIL.y=AN1;if($("r3an")){$("r3an").value=AN1;$("r3ay").textContent=AN1;$("r3lim").hidden=true;$("r3tem").classList.remove("on");document.querySelectorAll("#r3temas .r3t").forEach(x=>x.setAttribute("aria-pressed","false"))}cur=base.slice();pintar();if(edges)edges.material.uniforms.base.value=R3.calidad==="alta"?0.095:0.085;
  hist=null;if(pulse)pulse.visible=false;if(R3.cola)R3.cola.visible=false;limpiarRastro();
  for(const id of ["r3fi","r3tour","r3tl","r3temas"]){const el=$(id);if(el)el.hidden=true}if($("r3tem"))$("r3tem").setAttribute("aria-expanded","false");
  const q=$("q");if(q){q.value="";q.blur()}const rs=$("res");if(rs)rs.innerHTML="";const mn=$("mini");if(mn)mn.hidden=true;$("tip").style.display="none";
  const u=new URL(location.href);const habia=!!(u.hash||u.searchParams.has("autor")||u.searchParams.has("a")||/\/(a|orcid)\/[^/]+\/?$/.test(u.pathname));
  if(habia){u.hash="";u.searchParams.delete("autor");u.searchParams.delete("a");u.pathname=u.pathname.replace(/\/(a|orcid)\/[^/]+\/?$/,"/");history.pushState(null,"",u.pathname+u.search);if(typeof route==="function")route()}
  if(typeof S!=="undefined"&&S.sel){S.sel=null;if($("yo"))$("yo").hidden=true}
  autoRot=!RM;idleUntil=0;const gb=$("r3giro");if(gb){gb.textContent=autoRot?"Pausar giro":"Girar";gb.setAttribute("aria-pressed",String(!autoRot))}
  volarA(vistaInicial(),null,()=>{idleUntil=0});if(flight&&!RM)flight.dur=Math.min(2,Math.max(1.5,flight.dur));
  for(const id_ of ["r3ov","ov"]){const ov=$(id_);if(ov){const w_=ov.width;ov.width=0;ov.width=w_}}marcas();$("r3skip").hidden=true;R3.ultimoInicio={dur:flight?flight.dur:0,reducido:RM}};
R3.plana=()=>{R3.activo=false;$("frame1").classList.remove("v3d");$("r3vol").hidden=false;$("tip").style.display="none"};
R3.tresD=()=>{if(!R3.listo)return;R3.activo=true;$("frame1").classList.add("v3d");$("r3vol").hidden=true;tam();lastT=0;requestAnimationFrame(bucle)};
R3.select=(s,silencio)=>{sel=s;if(!R3.listo)return;cur=base.slice();
  const DIM=new THREE.Color(0x121827);for(let i=0;i<NN;i++){cur[3*i]=base[3*i]*0.06+DIM.r*0.42;cur[3*i+1]=base[3*i+1]*0.06+DIM.g*0.42;cur[3*i+2]=base[3*i+2]*0.06+DIM.b*0.42}
  if(edges)edges.material.uniforms.base.value=0.04;foco=null;etiq=[];marcarHaces(s.works);if($("r3fi"))fichaPersona(s);
  const put=(i,c,f=1)=>{cur[3*i]=c.r*f;cur[3*i+1]=c.g*f;cur[3*i+2]=c.b*f};for(const i of s.cites)put(i,C_CI,0.9);for(const i of s.co)put(i,C_CO,1.0);for(const i of s.works)put(i,C_YO,1.7);pintar();
  hist=null;if(pulse){pulse.visible=false}if(R3.cola)R3.cola.visible=false;$("r3tl").hidden=true;if(Q.has("tarjeta"))return;if(R3.activo&&!silencio)viajar(s);else if(silencio){viajar(s);saltar()}};
// grabación y capturas: reloj manual (R3.reloj(t) avanza el tiempo y dibuja un cuadro)
R3.reloj=t=>{clock=t;tick()};R3.estado=()=>({sel:!!sel,foco:!!foco,etiq:etiq.length,tour:!!tour,flight:!!flight});R3.saltar=saltar;
R3.duracionViaje=()=>flight?flight.dur:0;
R3.estadoHistoria=()=>hist?{desde:hist.y0,pulsos:hist.n,citas:hist.total,cita_por_pulso:hist.k,anio:Math.min(hist.Y1,hist.y0+Math.floor(hist.pos))}:null;
function sinWebGL(){const f=$("frame1");if(!f||$("r3nogl"))return;const n=document.createElement("p");n.id="r3nogl";n.textContent="Tu navegador o tu equipo no tiene WebGL, así que ves la vista plana: son los mismos datos.";f.appendChild(n);setTimeout(()=>n.remove(),9000)}
async function arrancar(){if(R3.listo||typeof D==="undefined"||!D)return;R3.calidad=detect();if(!R3.calidad){R3.sinWebGL=true;sinWebGL();return}
  try{await cargar();ui();construir();R3.listo=true;inicio();if(Q.get("vista")==="plana"){R3.plana()}else R3.tresD();if(S.sel)R3.select(S.sel)}catch(e){console.warn("red 3D no disponible:",e);R3.listo=false;R3.activo=false;$("frame1").classList.remove("v3d");sinWebGL()}}
R3.arrancar=arrancar;arrancar();
