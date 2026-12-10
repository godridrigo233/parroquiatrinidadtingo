import { getSupabase } from "@/integrations/supabase/lazy";

/**
 * Velas virtuales y rosarios rezados.
 * - Lo propio del visitante se guarda en su navegador (sin cuenta).
 * - Los totales de la comunidad vienen de Supabase (tabla `devociones`,
 *   ver supabase/migrations/20261210120000_devociones_velas_rosario.sql).
 *   Si la tabla aún no existe, todo sigue funcionando sin el contador general.
 */

export const INTENCIONES = [
  { id: "enfermos", label: "Por los enfermos" },
  { id: "difuntos", label: "Por nuestros difuntos" },
  { id: "familia", label: "Por mi familia" },
  { id: "trabajo", label: "Por el trabajo y los estudios" },
  { id: "gracias", label: "En acción de gracias" },
  { id: "paz", label: "Por la paz" },
  { id: "vocaciones", label: "Por las vocaciones" },
  { id: "personal", label: "Por una intención personal" },
] as const;

export type IntencionId = (typeof INTENCIONES)[number]["id"];

export const VELA_DURACION_MS = 24 * 60 * 60 * 1000;

const KEY_VELAS = "parroquia:velas";
const KEY_ROSARIOS = "parroquia:rosarios";

export type MiVela = { intencion: IntencionId; at: number };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* modo privado o almacenamiento lleno: no pasa nada */
  }
}

/** Velas del visitante que siguen encendidas (menos de 24 h). */
export function misVelasEncendidas(now = Date.now()): MiVela[] {
  return read<MiVela[]>(KEY_VELAS, []).filter((v) => now - v.at < VELA_DURACION_MS);
}

/** Enciende una vela: la guarda en el navegador y la suma al contador de la comunidad. */
export async function encenderVela(intencion: IntencionId): Promise<{ registrada: boolean }> {
  const velas = [...misVelasEncendidas(), { intencion, at: Date.now() }];
  write(KEY_VELAS, velas);
  return registrar("vela", intencion);
}

export type RosarioStats = { rezados: number; ultimoDia: string | null; racha: number };

function diaLima(t = Date.now()) {
  return new Date(t - 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function misRosarios(): RosarioStats {
  return read<RosarioStats>(KEY_ROSARIOS, { rezados: 0, ultimoDia: null, racha: 0 });
}

/** Marca un rosario completo: suma al total propio, actualiza la racha de días y el contador general. */
export async function registrarRosario(): Promise<RosarioStats> {
  const s = misRosarios();
  const hoy = diaLima();
  const ayer = diaLima(Date.now() - 24 * 3600 * 1000);
  const racha = s.ultimoDia === hoy ? s.racha : s.ultimoDia === ayer ? s.racha + 1 : 1;
  const next = { rezados: s.rezados + 1, ultimoDia: hoy, racha };
  write(KEY_ROSARIOS, next);
  await registrar("rosario", null);
  return next;
}

async function registrar(tipo: "vela" | "rosario", intencion: IntencionId | null) {
  try {
    const supabase = await getSupabase();
    const { error } = await (supabase as any).from("devociones").insert({ tipo, intencion });
    return { registrada: !error };
  } catch {
    return { registrada: false };
  }
}

export type Resumen = {
  disponible: boolean;
  velasHoy: number;
  velasPorIntencion: Partial<Record<IntencionId, number>>;
  rosariosHoy: number;
  rosariosTotal: number;
};

const RESUMEN_VACIO: Resumen = { disponible: false, velasHoy: 0, velasPorIntencion: {}, rosariosHoy: 0, rosariosTotal: 0 };

/** Totales de la comunidad (hoy y siempre). */
export async function obtenerResumen(): Promise<Resumen> {
  try {
    const supabase = await getSupabase();
    const { data, error } = await (supabase as any).rpc("devociones_resumen");
    if (error || !Array.isArray(data)) return RESUMEN_VACIO;
    const r: Resumen = { ...RESUMEN_VACIO, disponible: true, velasPorIntencion: {} };
    for (const row of data as { tipo: string; intencion: IntencionId | null; hoy: number; total: number }[]) {
      if (row.tipo === "vela") {
        r.velasHoy += Number(row.hoy);
        if (row.intencion) r.velasPorIntencion[row.intencion] = (r.velasPorIntencion[row.intencion] ?? 0) + Number(row.hoy);
      } else if (row.tipo === "rosario") {
        r.rosariosHoy += Number(row.hoy);
        r.rosariosTotal += Number(row.total);
      }
    }
    return r;
  } catch {
    return RESUMEN_VACIO;
  }
}
