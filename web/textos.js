// Textos con tono cuidado (consuelo para quien quedó abajo, humildad para quien quedó arriba).
// {g10},{g90}: rango de gemelos; {c}: citas del artículo. Se elige variante de forma estable por artículo.
const TEXTOS={
 debajo:[
  "Sus gemelos, iguales en lo que se ve al publicar, llegaron más lejos: entre {g10} y {g90} citas; el tuyo tiene {c}. La diferencia se explica en buena parte por el azar y por lo que nadie podía anticipar al publicar; no es un juicio sobre su calidad. Las citas no miden todo tu aporte.",
  "Entre sus gemelos (iguales en lo que se ve al publicar: revista o su cuartil, año, tema, autores, idioma, tipo y referencias), la mayoría tiene entre {g10} y {g90} citas; el tuyo, {c}. Que la atención no llegara pronto no dice nada de su calidad: en esta red pesan mucho el azar temprano y lo que nadie puede anticipar al publicar.",
  "Tu artículo tiene {c} citas; sus gemelos, iguales en lo que se ve al publicar, tienen entre {g10} y {g90}. En Extremistán, a muchos buenos trabajos no les toca la primera chispa. Eso es el azar y lo que nadie puede anticipar al publicar, no un juicio sobre tu trabajo.",
  "Los artículos como el tuyo suelen tener entre {g10} y {g90} citas; el tuyo tiene {c}, por ahora. Un trabajo también vale por lo que enseña, por quien lo usa sin citarlo y por las preguntas que abre."
 ],
 cerca:[
  "Artículos como el tuyo tienen entre {g10} y {g90} citas; el tuyo tiene {c}, justo en medio. Así se ve la mayoría de la ciencia: trabajo sólido en una red que reparte la atención de forma muy desigual.",
  "Tu artículo ({c} citas) está en el rango típico de sus gemelos: de {g10} a {g90}. En otra historia podría estar un poco arriba o un poco abajo; lo que no cambia es lo que aportó.",
  "Con {c} citas, tu artículo está donde suelen estar sus gemelos (entre {g10} y {g90}). La distancia hasta los gigantes no se explica por lo visible al nacer: mezcla calidad que no se ve, visibilidad y azar."
 ],
 arriba:[
  "Tu artículo despegó: {c} citas, cuando sus gemelos suelen tener entre {g10} y {g90}. Parte es mérito y parte es el azar y lo que nadie podía anticipar al publicar; en otras historias, artículos igual de buenos ocuparían tu lugar, y la red también se construye con ellos.",
  "Sus gemelos, iguales en lo que se ve al publicar, tienen entre {g10} y {g90} citas; el tuyo, {c}. Parte de esa distancia es mérito y parte es la chispa que le tocó al principio. Muchos de sus gemelos merecían una suerte parecida.",
  "Con {c} citas, tu artículo superó a casi todos sus gemelos ({g10}–{g90}). Tu mérito cuenta, y también la suerte de recibir atención a tiempo; muchos artículos igual de buenos no la recibieron.",
  "Además de tu trabajo, el azar lo favoreció: {c} citas frente a {g10}–{g90} de artículos iguales en lo que se ve al publicar. Sus gemelos muestran cuánto pudo haber sido distinta la historia."
 ],
 cierre:[
  "Nadie elige dónde lo pone el azar; todos construimos la red.",
  "El mérito te pone en la carrera; el azar y lo que nadie puede anticipar deciden en buena parte qué tan lejos llega cada trabajo.",
  "Las citas miden atención, no valor. La red la hacemos entre todos.",
  "En Extremistán la suerte no se reparte parejo; el trabajo de cada quien sostiene la red."
 ]
};
if(typeof module!=="undefined")module.exports=TEXTOS;
// Textos para X (2–3 variantes para revisión). {dato} = mejor dato positivo verdadero en primera persona; {url} = perfil.
TEXTOS.x=[
 "{dato} Lo visible al publicar explica apenas un tercio de las citas (en escala log); el resto, el azar y lo imprevisible al publicar: {url}",
 "Me busqué en el mapa de {{RED}}. {dato} Lo visible al publicar solo anticipa un tercio de las citas: {url}",
 "¿Mérito o suerte? {dato} Entre artículos gemelos, uno puede tener casi 10 veces las citas del otro: {url}"
];
// Variante predeterminada del texto para X (el botón único «Compartir» usa VIVO.textoX con el mismo cierre) (aprobada por Mauricio, 5 dic 2026). Las demás solo quedan aquí.
TEXTOS.x_predeterminado=1;
