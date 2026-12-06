// Textos con filo seco pero cuidadoso (consuelo para quien quedó abajo, humildad para quien quedó arriba). Sin causalidad y sin las palabras vetadas.
// {g10},{g90}: rango de gemelos; {c}: citas del artículo. Se elige variante de forma estable por artículo.
const TEXTOS={
 debajo:[
  "Sus gemelos llegaron más lejos: {g10}–{g90} citas; el tuyo, {c}. Lo visible al publicar no lo anticipaba. Las citas miden atención, no calidad.",
  "La mayoría de sus gemelos tiene {g10}–{g90} citas; el tuyo, {c}. La atención que no llegó no es una opinión sobre el trabajo.",
  "{c} citas frente a {g10}–{g90} de sus gemelos. A muchos buenos trabajos la primera atención nunca les llega.",
  "Los artículos como el tuyo tienen {g10}–{g90} citas; el tuyo, {c}, por ahora. Un trabajo también vale por lo que enseña y por quien lo usa sin citarlo."
 ],
 cerca:[
  "{c} citas, en medio de sus gemelos ({g10}–{g90}). Ahí vive casi toda la ciencia; las historias que se cuentan son de la excepción.",
  "{c} citas: el rango típico de sus gemelos ({g10}–{g90}). En otra historia estaría un poco arriba o abajo. Lo que aportó no cambia.",
  "{c} citas, donde suelen estar sus gemelos ({g10}–{g90}). Lo visible al nacer no explica la distancia a los gigantes: se mezclan calidad invisible, visibilidad y azar."
 ],
 arriba:[
  "{c} citas; sus gemelos suelen tener {g10}–{g90}. Una parte se veía venir y otra no. Desconfía de quien dice cuál fue cuál.",
  "Sus gemelos tienen {g10}–{g90} citas; el tuyo, {c}. Lo visible al publicar no anticipaba esa distancia. Muchos de ellos también son buenos trabajos; nadie cuenta sus historias.",
  "{c} citas, por encima de casi todos sus gemelos ({g10}–{g90}). Cuenta tu trabajo y una atención temprana que nadie anticipó, en proporciones que nadie conoce.",
  "{c} citas frente a {g10}–{g90} de sus gemelos. Llegó más lejos de lo que se veía venir; ellos muestran qué tan distinta pudo ser la historia."
 ],
 cierre:[
  "Nadie ve venir del todo hacia dónde crece la red. Después todos tienen una explicación.",
  "Lo visible al publicar anticipa una parte. El resto llega sin avisar.",
  "Las citas miden atención, no valor.",
  "Las citas no se reparten parejo. Desconfía de quien lo haga ver ordenado."
 ]
};
if(typeof module!=="undefined")module.exports=TEXTOS;
// Textos para X (2–3 variantes para revisión). {dato} = mejor dato positivo verdadero en primera persona; {url} = perfil.
TEXTOS.x=[
 "{dato} Lo visible al publicar atina a un tercio de las citas. El resto llega sin avisar: {url}",
 "Me busqué en el mapa. {dato} Con lo visible al publicar se atina a un tercio de las citas: {url}",
 "Iguales al publicar, destinos distintos. {dato} Entre gemelos, a los de arriba les va casi 10 veces mejor: {url}"
];
// Variante predeterminada del texto para X (el botón único «Compartir» usa VIVO.textoX con el mismo cierre) (aprobada por Mauricio, 5 dic 2026). Las demás solo quedan aquí.
TEXTOS.x_predeterminado=1;
