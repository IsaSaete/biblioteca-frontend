// Preguntas frecuentes (HU-08). Cada respuesta debe ser verdad hoy: nada de
// «sin conexión» ni «instalable en Android» hasta que existan.
export const faqContent = {
  title: "Preguntas frecuentes",
  description:
    "Resuelve tus dudas sobre Glosa: es gratis, funciona en el navegador del móvil y del ordenador, y tus fotos y tus datos son tuyos.",
  items: [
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
  ],
} as const;
