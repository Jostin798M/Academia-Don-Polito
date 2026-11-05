// Selección de emojis con palabras clave en español para la búsqueda.
export const EMOJI_GROUPS: { name: string; items: [string, string][] }[] = [
  {
    name: "Frecuentes",
    items: [
      ["📄", "página documento"], ["📝", "nota escribir"], ["📚", "libros estudio"], ["📌", "chincheta fijar"], ["✅", "hecho tarea check"],
      ["🚀", "cohete lanzamiento"], ["💡", "idea bombilla"], ["🎯", "objetivo meta diana"], ["📅", "calendario fecha"], ["⭐", "estrella favorito"],
      ["🔥", "fuego importante"], ["❤️", "corazón amor"], ["🏠", "casa inicio hogar"], ["💼", "trabajo maletín"], ["🗂️", "carpetas archivo"],
      ["📊", "gráfico datos estadística"], ["🧠", "cerebro pensar"], ["⚙️", "ajustes engranaje"], ["🔒", "candado privado"], ["🌱", "planta crecer"],
    ],
  },
  {
    name: "Caras",
    items: [
      ["😀", "feliz sonrisa"], ["😃", "alegre"], ["😄", "risa"], ["😁", "sonrisa dientes"], ["😆", "carcajada"], ["😅", "sudor nervios"],
      ["🤣", "reír"], ["😂", "lágrimas risa"], ["🙂", "sonrisa leve"], ["😉", "guiño"], ["😊", "contento"], ["😇", "ángel"],
      ["🥰", "enamorado"], ["😍", "ojos corazón"], ["🤩", "estrellas ojos"], ["😘", "beso"], ["😋", "delicioso"], ["😎", "gafas genial"],
      ["🤓", "empollón nerd"], ["🧐", "monóculo"], ["🤔", "pensando duda"], ["🤨", "ceja sospecha"], ["😐", "neutral"], ["😴", "dormir sueño"],
      ["😮", "sorpresa"], ["😢", "triste llorar"], ["😭", "llanto"], ["😤", "enfado"], ["😡", "furioso"], ["🤯", "explota mente"],
      ["🥳", "fiesta celebrar"], ["😷", "mascarilla enfermo"], ["🤖", "robot"], ["👻", "fantasma"], ["💀", "calavera"], ["👽", "alien"],
    ],
  },
  {
    name: "Personas",
    items: [
      ["👋", "hola saludo mano"], ["👍", "bien pulgar arriba"], ["👎", "mal pulgar abajo"], ["👏", "aplauso"], ["🙌", "celebración manos"], ["🙏", "gracias por favor"],
      ["💪", "fuerza músculo"], ["✍️", "escribir mano"], ["👀", "ojos mirar"], ["🧑‍💻", "programador ordenador"], ["👩‍🏫", "profesora"], ["👨‍🍳", "cocinero"],
      ["🧑‍🎓", "estudiante graduado"], ["👥", "equipo personas"], ["🗣️", "hablar"], ["🤝", "acuerdo trato"], ["🏃", "correr"], ["🧘", "meditar yoga"],
    ],
  },
  {
    name: "Naturaleza",
    items: [
      ["🐶", "perro"], ["🐱", "gato"], ["🦊", "zorro"], ["🐻", "oso"], ["🐼", "panda"], ["🦁", "león"], ["🐸", "rana"], ["🐙", "pulpo"],
      ["🦋", "mariposa"], ["🐝", "abeja"], ["🌸", "flor cerezo"], ["🌻", "girasol"], ["🌳", "árbol"], ["🌵", "cactus"], ["🍀", "trébol suerte"], ["🍁", "hoja otoño"],
      ["🌍", "mundo tierra"], ["🌙", "luna noche"], ["☀️", "sol"], ["⛅", "nubes"], ["🌈", "arcoíris"], ["⚡", "rayo energía"], ["❄️", "nieve frío"], ["🌊", "ola mar"],
    ],
  },
  {
    name: "Comida",
    items: [
      ["🍎", "manzana"], ["🍌", "plátano"], ["🍓", "fresa"], ["🍉", "sandía"], ["🥑", "aguacate"], ["🥕", "zanahoria"], ["🍞", "pan"], ["🧀", "queso"],
      ["🍕", "pizza"], ["🍔", "hamburguesa"], ["🌮", "taco"], ["🍣", "sushi"], ["🍜", "ramen sopa"], ["🍰", "tarta pastel"], ["🍪", "galleta"], ["☕", "café"],
      ["🍵", "té"], ["🍷", "vino"], ["🍺", "cerveza"], ["🥗", "ensalada"], ["🍳", "huevo cocinar receta"], ["🥘", "paella guiso"],
    ],
  },
  {
    name: "Actividades",
    items: [
      ["⚽", "fútbol"], ["🏀", "baloncesto"], ["🎾", "tenis"], ["🏋️", "pesas gimnasio"], ["🚴", "bici"], ["🏊", "nadar"], ["🎮", "videojuego"], ["🎲", "dado juego"],
      ["🎨", "arte pintar"], ["🎬", "cine película"], ["🎵", "música"], ["🎸", "guitarra"], ["🎤", "micrófono"], ["📷", "cámara foto"], ["🏆", "trofeo ganar"], ["🎉", "fiesta confeti"],
    ],
  },
  {
    name: "Viajes",
    items: [
      ["✈️", "avión viaje"], ["🚗", "coche"], ["🚆", "tren"], ["🚲", "bicicleta"], ["⛵", "barco"], ["🗺️", "mapa"], ["🏔️", "montaña"], ["🏖️", "playa"],
      ["🏙️", "ciudad"], ["🏛️", "museo edificio"], ["🏰", "castillo"], ["⛺", "camping"], ["🧳", "maleta"], ["🗼", "torre"], ["🌋", "volcán"], ["🧭", "brújula"],
    ],
  },
  {
    name: "Objetos",
    items: [
      ["💻", "portátil ordenador"], ["🖥️", "pantalla"], ["📱", "móvil"], ["⌨️", "teclado"], ["🖱️", "ratón"], ["💾", "disquete guardar"], ["📦", "paquete caja"], ["🔧", "llave herramienta"],
      ["🔨", "martillo"], ["🧰", "caja herramientas"], ["🔑", "llave"], ["💰", "dinero bolsa"], ["💳", "tarjeta pago"], ["🧾", "recibo factura"], ["📈", "subida crecimiento"], ["📉", "bajada"],
      ["📋", "portapapeles lista"], ["📎", "clip adjunto"], ["✂️", "tijeras"], ["🖊️", "bolígrafo"], ["📐", "escuadra"], ["🔍", "buscar lupa"], ["🔔", "campana aviso"], ["📣", "megáfono anuncio"],
      ["📬", "correo buzón"], ["📖", "libro abierto leer"], ["🗒️", "bloc notas"], ["🗃️", "fichero"], ["🧪", "experimento ciencia"], ["🔬", "microscopio"], ["💊", "medicina"], ["🎁", "regalo"],
    ],
  },
  {
    name: "Símbolos",
    items: [
      ["❗", "exclamación importante"], ["❓", "pregunta"], ["⚠️", "aviso advertencia"], ["🚫", "prohibido"], ["❌", "cruz error"], ["⭕", "círculo"], ["✔️", "check correcto"], ["➕", "más"],
      ["🔴", "rojo"], ["🟠", "naranja"], ["🟡", "amarillo"], ["🟢", "verde"], ["🔵", "azul"], ["🟣", "morado"], ["⚫", "negro"], ["⚪", "blanco"],
      ["💯", "cien perfecto"], ["♻️", "reciclar"], ["🔗", "enlace"], ["#️⃣", "almohadilla"], ["🆕", "nuevo"], ["🆗", "ok"], ["🔝", "top"], ["💬", "comentario chat"],
    ],
  },
];

export const ALL_EMOJIS = EMOJI_GROUPS.flatMap((g) => g.items);
export const randomEmoji = () => ALL_EMOJIS[Math.floor(Math.random() * ALL_EMOJIS.length)][0];
