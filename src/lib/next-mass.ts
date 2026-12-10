/**
 * Calcula la próxima misa a partir de los horarios cargados en el admin
 * (tabla `schedules`, categoría "misa"), sin pedir ningún dato nuevo.
 *
 * Entiende textos como:
 *   day_label:  "Lunes a Viernes", "Sábados", "Domingos", "Lunes, Miércoles y Viernes",
 *               "Todos los días", "Diario", "Lunes a Domingo"
 *   time_label: "6:00 PM", "8:00 AM y 6:00 PM", "7 p.m.", "18:30", "8:00 a. m. / 11:00 a. m."
 *
 * Lo que no entiende (p. ej. "Primer viernes de cada mes") simplemente se ignora.
 * Todas las horas son de Lima (UTC−5, sin horario de verano).
 */

export type ScheduleLike = { category: string; day_label: string; time_label: string; notes?: string | null };

export type MassOccurrence = {
  /** Instante de inicio (ms desde epoch) */
  start: number;
  /** Etiqueta de la hora tal como se mostrará, p. ej. "6:00 p. m." */
  timeText: string;
  /** Nota del horario ("Misa de vigilia"), si existe */
  note: string | null;
};

const LIMA_OFFSET_MS = -5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const DAYS: Record<string, number> = {
  domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6,
};

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}

/** Día de la semana (0 = domingo) de una palabra como "sábados" o "Lun." */
function dayIndex(word: string): number | null {
  const w = word.replace(/[^a-z]/g, "");
  if (!w) return null;
  for (const [name, idx] of Object.entries(DAYS)) {
    if (w === name || w === name + "s" || (w.length >= 3 && name.startsWith(w))) return idx;
  }
  return null;
}

/** "Lunes a Viernes" → [1,2,3,4,5]; null si no se entiende o es mensual. */
export function parseDays(label: string): number[] | null {
  const t = normalize(label).replace(/\./g, "");
  if (!t) return null;
  // Reglas mensuales o especiales: no las adivinamos
  if (/\b(primer|primero|segundo|tercer|ultimo|cada mes|mensual|feriado|festivo)\b/.test(t)) return null;
  if (/\b(todos los dias|diario|diaria|diariamente|toda la semana)\b/.test(t)) return [0, 1, 2, 3, 4, 5, 6];

  const days = new Set<number>();
  // Rangos "lunes a viernes" / "lunes - viernes"
  // "a"/"al"/"hasta" deben ir entre espacios (para no partir palabras como "sábados")
  const rangeRe = /([a-z]+)(?:\s+(?:a|al|hasta)\s+|\s*[-–]\s*)([a-z]+)/g;
  let rest = t;
  for (const m of t.matchAll(rangeRe)) {
    const a = dayIndex(m[1]);
    const b = dayIndex(m[2]);
    if (a === null || b === null) continue;
    for (let d = a, guard = 0; guard < 7; d = (d + 1) % 7, guard++) {
      days.add(d);
      if (d === b) break;
    }
    rest = rest.replace(m[0], " ");
  }
  // Días sueltos "lunes, miércoles y viernes"
  for (const word of rest.split(/[\s,y/]+/)) {
    const d = dayIndex(word);
    if (d !== null) days.add(d);
  }
  return days.size ? [...days].sort() : null;
}

/** "8:00 AM y 6:00 PM" → [{h:8,m:0},{h:18,m:0}] */
export function parseTimes(label: string): { h: number; m: number }[] {
  const t = normalize(label).replace(/\./g, "");
  const out: { h: number; m: number }[] = [];
  const re = /(\d{1,2})(?:\s*[:h]\s*(\d{2}))?\s*(am|pm|a m|p m)?/g;
  for (const m of t.matchAll(re)) {
    let h = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    const mer = m[3]?.replace(/\s/g, "");
    // Un número suelto sin ":mm" ni am/pm (p. ej. el "18" de "Mateo 18") no es una hora
    if (!m[2] && !mer) continue;
    if (mer === "pm" && h < 12) h += 12;
    if (mer === "am" && h === 12) h = 0;
    if (h > 23 || min > 59) continue;
    out.push({ h, m: min });
  }
  return out;
}

export function formatTime(h: number, m: number) {
  const suffix = h < 12 ? "a. m." : "p. m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/**
 * Próximas misas a partir de `now` (incluye la que empezó hace menos de
 * `inProgressMinutes`, para poder decir "Misa en curso").
 */
export function upcomingMasses(
  schedules: ScheduleLike[],
  now: number = Date.now(),
  { inProgressMinutes = 50, limit = 3 } = {},
): MassOccurrence[] {
  // "Hora de Lima" representada como si fuera UTC, para usar getUTC*
  const limaNow = new Date(now + LIMA_OFFSET_MS);
  const todayStartLima = Date.UTC(limaNow.getUTCFullYear(), limaNow.getUTCMonth(), limaNow.getUTCDate());
  const todayDow = limaNow.getUTCDay();

  const found: MassOccurrence[] = [];
  for (const s of schedules) {
    if (normalize(s.category) !== "misa") continue;
    const days = parseDays(s.day_label);
    const times = parseTimes(s.time_label);
    if (!days || !times.length) continue;
    for (let offset = 0; offset < 8; offset++) {
      const dow = (todayDow + offset) % 7;
      if (!days.includes(dow)) continue;
      for (const { h, m } of times) {
        const startLima = todayStartLima + offset * DAY_MS + (h * 60 + m) * 60 * 1000;
        const start = startLima - LIMA_OFFSET_MS; // de vuelta a epoch real
        if (start < now - inProgressMinutes * 60 * 1000) continue;
        found.push({ start, timeText: formatTime(h, m), note: s.notes ?? null });
      }
    }
  }
  found.sort((a, b) => a.start - b.start);
  // Sin duplicados (dos filas con la misma hora)
  return found.filter((o, i) => i === 0 || o.start !== found[i - 1].start).slice(0, limit);
}

/** "hoy", "mañana", "el domingo" */
export function dayWord(start: number, now: number = Date.now()) {
  const a = new Date(now + LIMA_OFFSET_MS);
  const b = new Date(start + LIMA_OFFSET_MS);
  const diff = Math.round(
    (Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()) -
      Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate())) / DAY_MS,
  );
  if (diff === 0) return "hoy";
  if (diff === 1) return "mañana";
  const names = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  return `el ${names[b.getUTCDay()]}`;
}

/** "en 1 h 20 min", "en 12 min", "en 2 días" */
export function relativeIn(start: number, now: number = Date.now()) {
  const mins = Math.max(0, Math.round((start - now) / 60000));
  if (mins < 1) return "en un momento";
  if (mins < 60) return `en ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return m ? `en ${h} h ${m} min` : `en ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "en 1 día" : `en ${d} días`;
}
