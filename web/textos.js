// Textos con tono cuidado (consuelo para quien quedó abajo, humildad para quien quedó arriba).
// {g10},{g90}: rango de gemelos; {c}: citas del artículo. Se elige variante de forma estable por artículo.
const TEXTOS={
 debajo:[
  "Sus gemelos, iguales en lo que se ve al publicar, llegaron más lejos: entre {g10} y {g90} citas; el tuyo tiene {c}. Buena parte de esa diferencia no se veía venir: lo visible al publicar no la anticipa. No es un juicio sobre su calidad. Las citas no miden todo tu aporte.",
  "Entre sus gemelos (iguales en lo que se ve al publicar: revista o su cuartil, año, tema, autores, idioma, tipo y referencias), la mayoría tiene entre {g10} y {g90} citas; el tuyo, {c}. Que la atención no llegara pronto no dice nada de su calidad: en esta red, mucho de lo que pasa después no se ve venir al publicar.",
  "Tu artículo tiene {c} citas; sus gemelos, iguales en lo que se ve al publicar, tienen entre {g10} y {g90}. En Extremistán, a muchos buenos trabajos no les llega la primera atención. Eso no se ve venir al publicar, y no es un juicio sobre tu trabajo.",
  "Los artículos como el tuyo suelen tener entre {g10} y {g90} citas; el tuyo tiene {c}, por ahora. Un trabajo también vale por lo que enseña, por quien lo usa sin citarlo y por las preguntas que abre."
 ],
 cerca:[
  "Artículos como el tuyo tienen entre {g10} y {g90} citas; el tuyo tiene {c}, justo en medio. Así se ve la mayoría de la ciencia: trabajo sólido en una red que reparte la atención de forma muy desigual.",
  "Tu artículo ({c} citas) está en el rango típico de sus gemelos: de {g10} a {g90}. En otra historia podría estar un poco arriba o un poco abajo; lo que no cambia es lo que aportó.",
  "Con {c} citas, tu artículo está donde suelen estar sus gemelos (entre {g10} y {g90}). La distancia hasta los gigantes no se explica por lo visible al nacer: mezcla calidad que no se ve, visibilidad y azar."
 ],
 arriba:[
  "Tu artículo despegó: {c} citas, cuando sus gemelos suelen tener entre {g10} y {g90}. Una parte la anticipa lo visible al publicar y otra parte no se veía venir; la red también se construye con los artículos que no despegaron.",
  "Sus gemelos, iguales en lo que se ve al publicar, tienen entre {g10} y {g90} citas; el tuyo, {c}. Lo visible al publicar no anticipa toda esa distancia: buena parte no se veía venir. Muchos de sus gemelos también son buenos trabajos.",
  "Con {c} citas, tu artículo superó a casi todos sus gemelos ({g10}–{g90}). Tu trabajo cuenta, y también la atención temprana que nadie podía anticipar; muchos artículos parecidos no la recibieron.",
  "Llegó más lejos de lo que se veía venir: {c} citas frente a {g10}–{g90} de artículos iguales en lo que se ve al publicar. Sus gemelos muestran cuánto pudo haber sido distinta la historia."
 ],
 cierre:[
  "Nadie ve venir del todo hacia dónde crece la red; todos la construimos.",
  "Lo visible al publicar anticipa una parte; qué tan lejos llega cada trabajo, en buena parte, no se ve venir.",
  "Las citas miden atención, no valor. La red la hacemos entre todos.",
  "En Extremistán las citas no se reparten parejo; el trabajo de cada quien sostiene la red."
 ]
};
if(typeof module!=="undefined")module.exports=TEXTOS;
// Textos para X (2–3 variantes para revisión). {dato} = mejor dato positivo verdadero en primera persona; {url} = perfil.
TEXTOS.x=[
 "{dato} Lo visible al publicar anticipa apenas un tercio de las citas (en escala log); el resto no se ve venir: {url}",
 "Me busqué en el mapa de {{RED}}. {dato} Lo visible al publicar solo anticipa un tercio de las citas: {url}",
 "Iguales al publicar, destinos distintos. {dato} Entre artículos gemelos, uno puede tener casi 10 veces las citas del otro: {url}"
];
// Variante predeterminada del texto para X (el botón único «Compartir» usa VIVO.textoX con el mismo cierre) (aprobada por Mauricio, 5 dic 2026). Las demás solo quedan aquí.
TEXTOS.x_predeterminado=1;
