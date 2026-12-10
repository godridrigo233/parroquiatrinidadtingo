/**
 * Contenido del Santo Rosario: oraciones tradicionales (dominio público),
 * los 20 misterios con su cita bíblica y el orden de los pasos.
 */

export const ORACIONES = {
  cruz: {
    titulo: "Señal de la Cruz",
    texto:
      "Por la señal de la Santa Cruz, de nuestros enemigos líbranos, Señor, Dios nuestro. En el nombre del Padre, y del Hijo, y del Espíritu Santo. Amén.",
  },
  credo: {
    titulo: "Credo",
    texto:
      "Creo en Dios, Padre todopoderoso, Creador del cielo y de la tierra. Creo en Jesucristo, su único Hijo, nuestro Señor, que fue concebido por obra y gracia del Espíritu Santo, nació de Santa María Virgen, padeció bajo el poder de Poncio Pilato, fue crucificado, muerto y sepultado, descendió a los infiernos, al tercer día resucitó de entre los muertos, subió a los cielos y está sentado a la derecha de Dios, Padre todopoderoso. Desde allí ha de venir a juzgar a vivos y muertos. Creo en el Espíritu Santo, la santa Iglesia católica, la comunión de los santos, el perdón de los pecados, la resurrección de la carne y la vida eterna. Amén.",
  },
  padre: {
    titulo: "Padre Nuestro",
    texto:
      "Padre nuestro, que estás en el cielo, santificado sea tu Nombre; venga a nosotros tu reino; hágase tu voluntad en la tierra como en el cielo. Danos hoy nuestro pan de cada día; perdona nuestras ofensas, como también nosotros perdonamos a los que nos ofenden; no nos dejes caer en la tentación, y líbranos del mal. Amén.",
  },
  ave: {
    titulo: "Ave María",
    texto:
      "Dios te salve, María, llena eres de gracia, el Señor es contigo. Bendita tú eres entre todas las mujeres, y bendito es el fruto de tu vientre, Jesús. Santa María, Madre de Dios, ruega por nosotros, pecadores, ahora y en la hora de nuestra muerte. Amén.",
    breve: "Dios te salve, María, llena eres de gracia…",
  },
  gloria: {
    titulo: "Gloria",
    texto:
      "Gloria al Padre, y al Hijo, y al Espíritu Santo. Como era en el principio, ahora y siempre, por los siglos de los siglos. Amén.",
  },
  fatima: {
    titulo: "Oh Jesús mío",
    texto:
      "Oh Jesús mío, perdona nuestros pecados, líbranos del fuego del infierno, lleva al cielo a todas las almas, especialmente a las más necesitadas de tu misericordia.",
  },
  salve: {
    titulo: "Salve",
    texto:
      "Dios te salve, Reina y Madre de misericordia, vida, dulzura y esperanza nuestra; Dios te salve. A ti llamamos los desterrados hijos de Eva; a ti suspiramos, gimiendo y llorando en este valle de lágrimas. Ea, pues, Señora, abogada nuestra, vuelve a nosotros esos tus ojos misericordiosos; y después de este destierro muéstranos a Jesús, fruto bendito de tu vientre. ¡Oh clementísima, oh piadosa, oh dulce Virgen María! Ruega por nosotros, Santa Madre de Dios, para que seamos dignos de alcanzar las promesas de nuestro Señor Jesucristo. Amén.",
  },
} as const;

export type Misterio = { titulo: string; cita: string; fruto: string };
export type Serie = { id: SerieId; nombre: string; dias: string; misterios: Misterio[] };
export type SerieId = "gozosos" | "luminosos" | "dolorosos" | "gloriosos";

export const SERIES: Record<SerieId, Serie> = {
  gozosos: {
    id: "gozosos",
    nombre: "Misterios Gozosos",
    dias: "Lunes y sábado",
    misterios: [
      { titulo: "La Encarnación del Hijo de Dios", cita: "Lc 1, 26-38", fruto: "La humildad" },
      { titulo: "La Visitación de Nuestra Señora a su prima Santa Isabel", cita: "Lc 1, 39-56", fruto: "La caridad con el prójimo" },
      { titulo: "El Nacimiento del Hijo de Dios en el portal de Belén", cita: "Lc 2, 1-20", fruto: "El desprendimiento" },
      { titulo: "La Presentación de Jesús en el Templo", cita: "Lc 2, 22-38", fruto: "La obediencia" },
      { titulo: "El Niño Jesús perdido y hallado en el Templo", cita: "Lc 2, 41-52", fruto: "Buscar a Dios en todo" },
    ],
  },
  luminosos: {
    id: "luminosos",
    nombre: "Misterios Luminosos",
    dias: "Jueves",
    misterios: [
      { titulo: "El Bautismo de Jesús en el Jordán", cita: "Mt 3, 13-17", fruto: "Vivir como hijos de Dios" },
      { titulo: "Jesús se manifiesta en las bodas de Caná", cita: "Jn 2, 1-12", fruto: "La confianza en María" },
      { titulo: "El anuncio del Reino de Dios invitando a la conversión", cita: "Mc 1, 14-15", fruto: "La conversión" },
      { titulo: "La Transfiguración del Señor", cita: "Lc 9, 28-36", fruto: "El deseo de santidad" },
      { titulo: "La institución de la Eucaristía", cita: "Mt 26, 26-29", fruto: "El amor a la Eucaristía" },
    ],
  },
  dolorosos: {
    id: "dolorosos",
    nombre: "Misterios Dolorosos",
    dias: "Martes y viernes",
    misterios: [
      { titulo: "La Oración de Jesús en el Huerto", cita: "Mt 26, 36-46", fruto: "Aceptar la voluntad de Dios" },
      { titulo: "La Flagelación del Señor", cita: "Jn 19, 1", fruto: "La pureza" },
      { titulo: "La Coronación de espinas", cita: "Mt 27, 27-31", fruto: "La humildad" },
      { titulo: "Jesús con la Cruz a cuestas camino del Calvario", cita: "Jn 19, 16-17", fruto: "La paciencia" },
      { titulo: "La Crucifixión y Muerte de Nuestro Señor", cita: "Lc 23, 33-46", fruto: "El perdón" },
    ],
  },
  gloriosos: {
    id: "gloriosos",
    nombre: "Misterios Gloriosos",
    dias: "Miércoles y domingo",
    misterios: [
      { titulo: "La Resurrección del Hijo de Dios", cita: "Mc 16, 1-7", fruto: "La fe" },
      { titulo: "La Ascensión del Señor a los Cielos", cita: "Hch 1, 6-11", fruto: "La esperanza" },
      { titulo: "La Venida del Espíritu Santo", cita: "Hch 2, 1-13", fruto: "Los dones del Espíritu Santo" },
      { titulo: "La Asunción de Nuestra Señora a los Cielos", cita: "Lc 1, 46-55", fruto: "La gracia de una buena muerte" },
      { titulo: "La Coronación de la Santísima Virgen como Reina de cielos y tierra", cita: "Ap 12, 1", fruto: "La perseverancia" },
    ],
  },
};

/** Serie que corresponde a cada día (0 = domingo), según la costumbre de la Iglesia. */
const POR_DIA: SerieId[] = ["gloriosos", "gozosos", "dolorosos", "gloriosos", "luminosos", "dolorosos", "gozosos"];

/** Serie de hoy en hora de Lima */
export function serieDeHoy(now = Date.now()): SerieId {
  return POR_DIA[new Date(now - 5 * 3600 * 1000).getUTCDay()];
}

export type Paso =
  | { tipo: "cruz" | "credo" | "salve" }
  | { tipo: "padre" | "gloria" | "fatima"; decena?: number }
  | { tipo: "ave"; decena?: number; numero: number; total: number; intencion?: string }
  | { tipo: "misterio"; decena: number }
  | { tipo: "fin" };

/** Los 79 pasos del rosario completo (5 decenas). */
export function construirPasos(): Paso[] {
  const p: Paso[] = [{ tipo: "cruz" }, { tipo: "credo" }, { tipo: "padre" }];
  ["la fe", "la esperanza", "la caridad"].forEach((v, i) =>
    p.push({ tipo: "ave", numero: i + 1, total: 3, intencion: `Por el aumento de ${v}` }),
  );
  p.push({ tipo: "gloria" });
  for (let d = 0; d < 5; d++) {
    p.push({ tipo: "misterio", decena: d });
    p.push({ tipo: "padre", decena: d });
    for (let n = 1; n <= 10; n++) p.push({ tipo: "ave", decena: d, numero: n, total: 10 });
    p.push({ tipo: "gloria", decena: d });
    p.push({ tipo: "fatima", decena: d });
  }
  p.push({ tipo: "salve" }, { tipo: "cruz" }, { tipo: "fin" });
  return p;
}

export const ORDINALES = ["Primer", "Segundo", "Tercer", "Cuarto", "Quinto"];
