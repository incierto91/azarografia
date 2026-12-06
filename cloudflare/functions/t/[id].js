// /t/<OpenAlex work id>/: página ligera del trabajo (sin archivo estático por trabajo, para respetar el límite de 20 mil archivos de Pages).
import {ficha,no404} from "../_lib/ficha.js";
export async function onRequest({params,env,request}){const id=String(params.id||"").replace(/[^A-Za-z0-9]/g,"").slice(0,16);
  const r=await ficha(env,request,"t",id);return r||no404(env,request)}
