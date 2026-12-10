import { useEffect, useState } from "react";
import { Flame, Share2 } from "lucide-react";
import { Vela } from "@/components/site/Vela";
import {
  INTENCIONES,
  VELA_DURACION_MS,
  encenderVela,
  misVelasEncendidas,
  obtenerResumen,
  type IntencionId,
  type MiVela,
  type Resumen,
} from "@/lib/devociones";

const label = (id: IntencionId) => INTENCIONES.find((i) => i.id === id)?.label ?? "";

function horasRestantes(v: MiVela, now: number) {
  const h = Math.min(24, Math.ceil((VELA_DURACION_MS - (now - v.at)) / 3600000));
  return h <= 1 ? "menos de 1 h" : `${h} h`;
}

/** Enciende una vela virtual por una intención. Sin texto libre: nada que moderar. */
export function VelasCard({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const [elegida, setElegida] = useState<IntencionId | null>(null);
  const [mias, setMias] = useState<MiVela[]>([]);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [recien, setRecien] = useState<IntencionId | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setMias(misVelasEncendidas());
    setNow(Date.now());
    obtenerResumen().then(setResumen);
  }, []);

  const yaEncendida = (id: IntencionId) => mias.some((v) => v.intencion === id);
  const activa = elegida ?? recien;
  const encendida = activa !== null && yaEncendida(activa);

  async function encender() {
    if (!elegida || yaEncendida(elegida)) return;
    const id = elegida;
    try {
      navigator.vibrate?.(15);
    } catch {
      /* algunos navegadores no permiten vibrar */
    }
    setRecien(id);
    setMias(misVelasEncendidas().concat({ intencion: id, at: Date.now() }));
    // Suma optimista al contador de hoy
    setResumen((r) =>
      r?.disponible
        ? { ...r, velasHoy: r.velasHoy + 1, velasPorIntencion: { ...r.velasPorIntencion, [id]: (r.velasPorIntencion[id] ?? 0) + 1 } }
        : r,
    );
    await encenderVela(id);
    setMias(misVelasEncendidas());
  }

  const compartir = () => {
    const texto = `🕯️ Encendí una vela ${activa ? label(activa).toLowerCase() : ""} en la web de la Parroquia Santísima Trinidad de Tingo. Enciende tú también la tuya: https://www.psantisimatrinidadtingo.org.pe/#reza`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  };

  const dark = tone === "dark";
  const muted = dark ? "text-white/70" : "text-muted-foreground";

  return (
    <div
      className={`relative overflow-hidden rounded-3xl p-6 sm:p-8 h-full flex flex-col ${
        dark ? "bg-gradient-to-br from-[#1e2a5e] via-[#162048] to-[#0f1736] text-white border border-gold/30" : "bg-card border border-border"
      } shadow-elegant`}
    >
      <div className="flex items-start gap-5 sm:gap-7">
        <div className="shrink-0 pt-2">
          <Vela encendida={encendida} recienEncendida={recien !== null && recien === activa} />
        </div>
        <div className="min-w-0">
          <p className="text-gold uppercase tracking-[0.25em] text-[11px] font-semibold">Vela virtual</p>
          <h3 className={`mt-2 font-display text-3xl sm:text-4xl leading-tight ${dark ? "text-white" : "text-primary"}`}>
            Enciende una vela
          </h3>
          <p className={`mt-2 text-sm leading-relaxed ${muted}`} aria-live="polite">
            {encendida && activa ? (
              <>
                Tu vela <strong className="text-gold font-semibold">{label(activa).toLowerCase()}</strong> arderá 24 horas.
                Que el Señor escuche tu oración.
              </>
            ) : (
              "Elige por quién o por qué quieres rezar. Tu vela quedará encendida durante 24 horas."
            )}
          </p>
          {resumen?.disponible && resumen.velasHoy > 0 && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-gold">
              <Flame size={14} /> {resumen.velasHoy} {resumen.velasHoy === 1 ? "vela encendida" : "velas encendidas"} hoy en nuestra comunidad
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="radiogroup" aria-label="Intención de la vela">
        {INTENCIONES.map((i) => {
          const sel = elegida === i.id;
          const lit = yaEncendida(i.id);
          const n = resumen?.velasPorIntencion[i.id];
          return (
            <button
              key={i.id}
              type="button"
              role="radio"
              aria-checked={sel}
              onClick={() => setElegida(i.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors ${
                sel
                  ? "bg-gold text-primary border-gold"
                  : dark
                    ? "bg-white/5 border-white/15 text-white/90 hover:bg-white/10"
                    : "bg-secondary/50 border-border text-foreground/85 hover:bg-secondary"
              }`}
            >
              {lit && <Flame size={13} className={sel ? "text-primary" : "text-gold"} aria-label="ya encendida" />}
              {i.label}
              {!!n && <span className={`text-[10px] ${sel ? "text-primary/70" : muted}`}>· {n}</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={encender}
          disabled={!elegida || yaEncendida(elegida)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-6 py-3 text-sm font-bold text-primary shadow-elegant transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed"
        >
          <Flame size={16} />
          {elegida && yaEncendida(elegida) ? "Tu vela ya está encendida" : "Encender vela"}
        </button>
        {mias.length > 0 && (
          <button
            type="button"
            onClick={compartir}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-medium border transition-colors ${
              dark ? "border-white/20 hover:bg-white/10" : "border-border hover:bg-secondary"
            }`}
          >
            <Share2 size={15} /> Invitar a rezar
          </button>
        )}
      </div>

      {mias.length > 0 && (
        <div className={`mt-6 pt-5 border-t ${dark ? "border-white/10" : "border-border"}`}>
          <p className={`text-xs uppercase tracking-[0.2em] ${muted}`}>Tus velas encendidas</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-3">
            {mias.map((v) => (
              <li key={v.at} className="flex items-end gap-2">
                <Vela encendida size="sm" />
                <span className="text-xs leading-tight pb-1">
                  {label(v.intencion)}
                  <span className={`block ${muted}`}>quedan {horasRestantes(v, now)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
