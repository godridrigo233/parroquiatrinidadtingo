/**
 * Carga diferida del cliente de Supabase.
 *
 * supabase-js (auth, storage, realtime, postgrest…) pesa ~35 KB comprimido. Si se
 * importa de forma estática desde la raíz, la barra de navegación o la portada,
 * entra al JavaScript principal y retrasa el primer pintado en celulares.
 * Con `await getSupabase()` se descarga en un archivo aparte, justo cuando se
 * necesita (consultas, sesión del admin, notificaciones), y una sola vez.
 */
let clientPromise: Promise<typeof import("./client")["supabase"]> | null = null;

export function getSupabase() {
  return (clientPromise ??= import("./client").then((m) => m.supabase));
}
