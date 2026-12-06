// Redirige www.azarografia.com/* → https://azarografia.com/* con 301 (conserva ruta y consulta).
export default {fetch(req,env){const u=new URL(req.url);u.hostname=u.hostname.replace(/^www\./,"");u.protocol="https:";return Response.redirect(u.toString(),301)}};
