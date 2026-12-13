// Preguntas frecuentes (HU-08). Cada respuesta debe ser verdad hoy: nada de
// «sin conexión» ni «instalable en Android» hasta que existan.
export const faqContent = {
  title: "Preguntas frecuentes",
  description:
    "Resuelve tus dudas sobre Glosa: es gratis, funciona en el navegador del móvil y del ordenador, y tus fotos y tus datos son tuyos.",
  items: [
    {
      question: "¿Qué es Glosa y para qué sirve?",
      answer:
        "Glosa es una biblioteca personal digital: catalogas los libros físicos que tienes en casa y guardas las citas que no quieres olvidar, en el móvil y en el ordenador. Sirve para saber qué libros tienes (por ejemplo, cuando estás en una librería y dudas si ya lo tienes), encontrarlos con tus propias etiquetas y tener todas tus citas juntas.",
    },
    {
      question: "¿Cómo añado un libro a mi biblioteca?",
      answer:
        "De cuatro maneras: escaneando su código de barras con la cámara, escribiendo el ISBN, buscándolo por título o autor/a, o rellenando los datos a mano. Glosa busca el título, el autor/a, la portada y la editorial por ti; antes de guardar revisas los datos y completas lo que falte.",
    },
    {
      question: "¿Y si mi libro no tiene código de barras ni ISBN?",
      answer:
        "Puedes buscarlo por título o autor/a y, si tampoco aparece, añadirlo a mano con los datos que tú quieras. Los libros antiguos o de ediciones pequeñas suelen no tener ISBN, y se guardan igual.",
    },
    {
      question: "¿Cómo guardo una cita de un libro con la cámara?",
      answer:
        "Encuadras con la cámara el párrafo que te interesa (o eliges una foto que ya tengas), ajustas el recuadro al texto que quieres guardar y Glosa lo lee en tu dispositivo. Antes de guardarlo revisas el texto y lo corriges si hace falta, e indicas la página.",
    },
    {
      question: "¿Puedo guardar citas de libros que no tengo en mi biblioteca?",
      answer:
        "Sí. Puedes enlazar la cita a un libro de tu biblioteca o guardarla suelta: de un libro prestado, de uno de la biblioteca pública o de cualquier texto que hayas leído en otro sitio. Todas están juntas en la sección «Citas», donde puedes filtrarlas por libro.",
    },
    {
      question: "¿Cómo organizo y encuentro mis libros?",
      answer:
        "A cada libro puedes ponerle hasta cinco etiquetas propias (por ejemplo, «club de lectura» o «música»), marcarlo como favorito, indicar su estado de lectura (pendiente, leyendo o leído), apuntar dónde lo guardas y, si se lo prestas a alguien, anotar a quién. Después buscas por título o autor/a, o filtras por etiqueta, favoritos o prestados.",
    },
    {
      question: "¿Para qué sirve la lista de deseos?",
      answer:
        "Para apuntar los libros que quieres tener, sin mezclarlos con los que ya tienes: no cuentan en tu biblioteca. Cuando consigues uno, lo pasas a tu biblioteca con «Ya lo tengo».",
    },
    {
      question: "¿Es gratis?",
      answer:
        "Sí. Glosa es gratis y no tiene anuncios. Y pase lo que pase, siempre podrás descargar tus datos.",
    },
    {
      question: "¿En qué dispositivos funciona?",
      answer:
        "En el navegador del móvil, de la tableta y del ordenador, sin instalar nada. En el móvil puedes añadirla a la pantalla de inicio, como una app. Escanear códigos de barras y fotografiar citas con la cámara solo se ofrece si el dispositivo tiene cámara; si no, puedes escribir el ISBN y subir una foto de la cita.",
    },
    {
      question: "¿Necesito conexión?",
      answer:
        "Sí: hoy hace falta internet para entrar y guardar. Si hace un rato que nadie usa Glosa, la primera carga puede tardar unos segundos mientras el servidor despierta.",
    },
    {
      question: "¿Puedo dictar una cita en lugar de escribirla?",
      answer:
        "Sí, con el dictado de tu móvil. Al escribir la cita, pulsa el micrófono del teclado y habla. Es una función del propio teléfono, no de Glosa: Glosa no recibe ni guarda tu voz, solo el texto que queda escrito. Revísalo antes de guardar, porque el dictado a veces falla con los nombres propios y la puntuación.",
    },
    {
      question: "¿Y si la cita sigue en la página siguiente?",
      answer:
        "Al revisar el texto de una cita hecha con una foto, pulsa «Añadir otra foto» (bajo «¿Sigue en otra página?») y haz o sube otra: el texto se añade a continuación del anterior, y puedes repetirlo las veces que haga falta. Después indica las dos páginas, por ejemplo «Págs. 35-36». Siempre puedes revisar y corregir el texto antes de guardar.",
    },
    {
      question: "¿Qué pasa con mis datos?",
      answer:
        "La foto de una cita nunca sale de tu dispositivo: solo se guarda el texto de la cita. Puedes llevarte tus datos cuando quieras: descarga tus libros, tus citas y tu lista de deseos en un archivo, o borra tu cuenta y todo lo que contiene.",
    },
    {
      question: "¿Puedo importar mi biblioteca desde otra app, como Goodreads?",
      answer:
        "Hoy no hay importación. Los libros se añaden uno a uno, y escanear el código de barras es lo más rápido. Eso sí, tus datos son tuyos: puedes descargarlos cuando quieras en un archivo.",
    },
    {
      question: "¿Qué significa «Glosa»?",
      answer:
        "Una glosa es una nota breve que aclara el significado de un texto, escrita al margen o entre sus líneas. La palabra viene del latín glossa, y este del griego γλῶσσα, «lengua». Las Glosas Emilianenses, anotaciones en romance y en euskera añadidas hace unos mil años a un manuscrito en latín del monasterio de San Millán de la Cogolla, son el ejemplo más conocido. Glosa nace con la misma idea: tus libros y tus notas al margen, en un solo sitio.",
    },
  ],
} as const;
