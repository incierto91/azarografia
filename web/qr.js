// Codificador QR mínimo (modo byte, nivel M, versiones 1-6). Sin dependencias.
const QR=(()=>{
const EXP=new Uint8Array(512),LOG=new Uint8Array(256);{let x=1;for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d}for(let i=255;i<512;i++)EXP[i]=EXP[i-255]}
const mul=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0;
function rsGen(n){let g=[1];for(let i=0;i<n;i++){const ng=new Array(g.length+1).fill(0);for(let j=0;j<g.length;j++){ng[j]^=g[j];ng[j+1]^=mul(g[j],EXP[i])}g=ng}return g}
function rsRem(data,n){const g=rsGen(n),r=new Array(n).fill(0);for(const d of data){const f=d^r[0];r.shift();r.push(0);for(let j=0;j<n;j++)r[j]^=mul(g[j+1],f)}return r}
// [ecPorBloque, bloques, datosPorBloque]
const TAB={1:[10,1,16],2:[16,1,28],3:[26,1,44],4:[18,2,32],5:[24,2,43],6:[16,4,27]};
const ALN={2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34]};
function encode(text){
  const bytes=Array.from(new TextEncoder().encode(text));
  let v=2;for(;v<=6;v++){const [ec,b,d]=TAB[v];if(4+8+8*bytes.length<=b*d*8)break}
  if(v>6)throw new Error("texto largo");
  const [ec,nb,nd]=TAB[v],cap=nb*nd;
  const bits=[];const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>i)&1)};
  put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));
  put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(""),2));
  for(let p=0;data.length<cap;p++)data.push(p%2?0x11:0xEC);
  const blocks=[],ecs=[];for(let b=0;b<nb;b++){const blk=data.slice(b*nd,(b+1)*nd);blocks.push(blk);ecs.push(rsRem(blk,ec))}
  const seq=[];for(let i=0;i<nd;i++)for(const b of blocks)seq.push(b[i]);for(let i=0;i<ec;i++)for(const e of ecs)seq.push(e[i]);
  const size=17+4*v,M=[],F=[];for(let i=0;i<size;i++){M.push(new Array(size).fill(0));F.push(new Array(size).fill(false))}
  const set=(r,c,val)=>{M[r][c]=val?1:0;F[r][c]=true};
  const finder=(r,c)=>{for(let i=-1;i<=7;i++)for(let j=-1;j<=7;j++){const rr=r+i,cc=c+j;if(rr<0||cc<0||rr>=size||cc>=size)continue;const on=(i>=0&&i<=6&&(j===0||j===6))||(j>=0&&j<=6&&(i===0||i===6))||(i>=2&&i<=4&&j>=2&&j<=4);set(rr,cc,on)}};
  finder(0,0);finder(0,size-7);finder(size-7,0);
  for(let i=8;i<size-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  if(ALN[v]){const a=ALN[v];for(const r of a)for(const c of a){if(F[r][c])continue;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!==1)}}
  set(size-8,8,1);
  for(let i=0;i<9;i++){if(!F[8][i])F[8][i]=true;if(!F[i][8])F[i][8]=true}
  for(let i=0;i<8;i++){F[8][size-1-i]=true;F[size-1-i][8]=true}
  // colocar datos (máscara 0: (r+c)%2==0)
  const sb=[];seq.forEach(b=>{for(let i=7;i>=0;i--)sb.push((b>>i)&1)});
  let k=0,up=true;
  for(let c=size-1;c>0;c-=2){if(c===6)c--;for(let n=0;n<size;n++){const r=up?size-1-n:n;for(let d=0;d<2;d++){const cc=c-d;if(F[r][cc])continue;let bit=k<sb.length?sb[k]:0;k++;if((r+cc)%2===0)bit^=1;M[r][cc]=bit}}up=!up}
  // formato: nivel M (00), máscara 0
  let fmt=(0<<3)|0;let rem=fmt<<10;for(let i=14;i>=10;i--)if(rem&(1<<i))rem^=0x537<<(i-10);fmt=((fmt<<10)|rem)^0x5412;
  const fb=i=>(fmt>>i)&1;
  for(let i=0;i<=5;i++)M[i][8]=fb(i);M[7][8]=fb(6);M[8][8]=fb(7);M[8][7]=fb(8);for(let i=9;i<15;i++)M[8][14-i]=fb(i);
  for(let i=0;i<8;i++)M[8][size-1-i]=fb(i);for(let i=8;i<15;i++)M[size-15+i][8]=fb(i);
  M[size-8][8]=1;
  return M;
}
function draw(ctx,text,x,y,px,fg,bg){const M=encode(text),n=M.length,q=4,cell=px/(n+2*q);ctx.fillStyle=bg;ctx.fillRect(x,y,px,px);ctx.fillStyle=fg;for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(M[r][c])ctx.fillRect(x+(c+q)*cell,y+(r+q)*cell,Math.ceil(cell),Math.ceil(cell))}
return {encode,draw};
})();
