const SUPABASE_STORAGE_PATTERN = /\/storage\/v1\/object\/public\//;

/**
 * Hosts que ya no sirven imágenes (proyecto antiguo de Lovable).
 * Algunas filas de la BD (p. ej. `ministries.image_url`) aún apuntan a
 * `https://parroquiatrinidadtingo.lovable.app/__l5e/assets-v1/<id>/<archivo>`,
 * que hoy devuelve error y deja la tarjeta sin foto.
 */
const DEAD_IMAGE_PATTERN = /(\.lovable\.app|\.lovableproject\.com)\/__l5e\//i;

/** Fotos locales que existen en /public/assets/ministries (mismo nombre que tenían en Lovable). */
const LOCAL_MINISTRY_FILES = new Set([
  "acolitos",
  "alas-de-fe",
  "catequistas",
  "legion-de-maria",
  "senor-de-los-milagros",
  "siervos-de-luz",
  "virgen-de-los-dolores",
]);

type OptimizeOptions = {
  width?: number;
  height?: number;
  quality?: number;
  format?: "webp" | "avif" | "auto";
};

/** true si la URL apunta a un host que ya no responde (assets antiguos de Lovable). */
export function isDeadImageUrl(url: string | null | undefined): boolean {
  return !!url && DEAD_IMAGE_PATTERN.test(url);
}

/**
 * Corrige URLs conocidas como rotas:
 * - assets de Lovable cuyo archivo existe en /assets/ministries → ruta local
 * - cualquier otro asset de Lovable → null (el componente usará su respaldo)
 */
export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (!isDeadImageUrl(url)) return url;
  const file = url.split("?")[0].split("/").pop() ?? "";
  const name = file.replace(/\.(png|jpe?g|webp)$/i, "").toLowerCase();
  return LOCAL_MINISTRY_FILES.has(name) ? `/assets/ministries/${name}.webp` : null;
}

/** Separa "ruta?query" para poder cambiar la extensión sin perder el query (?v=1). */
function splitQuery(url: string): [string, string] {
  const i = url.indexOf("?");
  return i === -1 ? [url, ""] : [url.slice(0, i), url.slice(i)];
}

/** /assets/foto.jpg?v=1 → /assets/foto.webp?v=1 (las .webp se generan en el build y están en /public). */
function localWebp(url: string): string | null {
  const [path, query] = splitQuery(url);
  if (!path.startsWith("/assets/") || !/\.(png|jpe?g)$/i.test(path)) return null;
  return path.replace(/\.(png|jpe?g)$/i, ".webp") + query;
}

export function getSupabaseImageUrl(url: string | null | undefined, opts: OptimizeOptions = {}): string {
  const resolved = resolveImageUrl(url);
  if (!resolved) return "";

  const { width = 600, height, quality = 80 } = opts;

  // Si no es URL de Supabase, la devolvemos tal cual (o su versión webp si es local)
  if (!SUPABASE_STORAGE_PATTERN.test(resolved)) {
    return localWebp(resolved) ?? resolved;
  }

  // Ya tiene parámetros de transformación? No duplicamos
  if (resolved.includes("?width=") || resolved.includes("&width=")) return resolved;

  const sep = resolved.includes("?") ? "&" : "?";
  let params = `${sep}width=${width}&quality=${quality}`;
  if (height) params += `&height=${height}`;
  params += "&resize=cover";
  // Nota: en /object/public/ Supabase ignora estos parámetros (solo los aplica /render/image/,
  // que requiere plan Pro). Se dejan por compatibilidad; no rompen la imagen.

  return resolved + params;
}

export function getOptimizedSrc(src: string, opts: OptimizeOptions = {}): string {
  if (src.includes("supabase.co") || isDeadImageUrl(src)) {
    return getSupabaseImageUrl(src, opts);
  }
  // Para imágenes estáticas locales, usamos la versión webp (mucho más liviana)
  return localWebp(src) ?? src;
}
