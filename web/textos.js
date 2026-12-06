// Textos con filo seco pero cuidadoso (consuelo para quien quedó abajo, humildad para quien quedó arriba). Sin causalidad y sin las palabras vetadas.
// {g10},{g90}: rango de gemelos; {c}: citas del artículo. Se elige variante de forma estable por artículo.
const TEXTOS={
 debajo:[
  "Sus gemelos salieron con lo mismo y llegaron más lejos: entre {g10} y {g90} citas; el tuyo tiene {c}. Lo visible al publicar no anticipaba esa diferencia. Las citas cuentan atención, no calidad.",
  "Entre sus gemelos (iguales en lo que se ve al publicar: revista o su cuartil, año, tema, autores, idioma, tipo y referencias), la mayoría tiene entre {g10} y {g90} citas; el tuyo, {c}. La atención que no llegó no es una opinión sobre el trabajo. Es solo atención que no llegó.",
  "Tu artículo tiene {c} citas; sus gemelos, iguales en lo que se ve al publicar, tienen entre {g10} y {g90}. A muchos buenos trabajos la primera atención nunca les llega. Nadie lo vio venir; después alguien dirá que era obvio.",
  "Los artículos como el tuyo suelen tener entre {g10} y {g90} citas; el tuyo tiene {c}, por ahora. Un trabajo también vale por lo que enseña, por quien lo usa sin citarlo y por las preguntas que abre. Eso no lo cuenta nadie."
 ],
 cerca:[
  "Artículos como el tuyo tienen entre {g10} y {g90} citas; el tuyo tiene {c}, justo en medio. Ahí vive casi toda la ciencia, aunque las historias que se cuentan sean siempre de la excepción.",
  "Tu artículo ({c} citas) está en el rango típico de sus gemelos: de {g10} a {g90}. En otra historia podría estar un poco arriba o un poco abajo. Lo que aportó no cambia.",
  "Con {c} citas, tu artículo está donde suelen estar sus gemelos (entre {g10} y {g90}). La distancia hasta los gigantes no se explica por lo visible al nacer: mezcla calidad que no se ve, visibilidad y azar."
 ],
 arriba:[
  "Tu artículo despegó: {c} citas, cuando sus gemelos suelen tener entre {g10} y {g90}. Una parte se veía venir y otra no. Desconfía de quien te explique después, con mucha seguridad, cuál fue cuál.",
  "Sus gemelos, iguales en lo que se ve al publicar, tienen entre {g10} y {g90} citas; el tuyo, {c}. Lo visible al publicar no anticipaba esa distancia. Muchos de sus gemelos también son buenos trabajos; nadie escribe sus historias.",
  "Con {c} citas, tu artículo superó a casi todos sus gemelos ({g10}–{g90}). Tu trabajo cuenta, y también una atención temprana que nadie anticipó. Las dos cosas a la vez, en proporciones que nadie conoce.",
  "Llegó más lejos de lo que se veía venir: {c} citas frente a {g10}–{g90} de artículos iguales en lo que se ve al publicar. Sus gemelos muestran qué tan distinta pudo ser la historia."
 ],
 cierre:[
  "Nadie ve venir del todo hacia dónde crece la red. Después todos tienen una explicación.",
  "Lo visible al publicar anticipa una parte. El resto llega sin avisar.",
  "Las citas miden atención, no valor. La red la hacemos entre todos.",
  "Las citas no se reparten parejo. Desconfía de cualquier historia que lo haga ver ordenado."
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
