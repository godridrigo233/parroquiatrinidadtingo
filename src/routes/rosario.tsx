import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Flame, RotateCcw, Share2, Sparkles, Type, Vibrate } from "lucide-react";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { VelasCard } from "@/components/site/VelasCard";
import { ORACIONES, ORDINALES, SERIES, construirPasos, serieDeHoy, type Paso, type SerieId } from "@/lib/rosario";
import { misRosarios, registrarRosario, type RosarioStats } from "@/lib/devociones";

const SITE_URL = "https://www.psantisimatrinidadtingo.org.pe";
const KEY_PROGRESO = "parroquia:rosario-progreso";
const KEY_PREFS = "parroquia:rosario-prefs";

export const Route = createFileRoute("/rosario")({
  head: () => ({
    meta: [
      { title: "Santo Rosario guiado · Parroquia Santísima Trinidad de Tingo" },
      {
        name: "description",
        content:
          "Reza el Santo Rosario paso a paso con los misterios del día, las oraciones en pantalla y un contador de cuentas. Parroquia Santísima Trinidad de Tingo, Arequipa.",
      },
      { property: "og:title", content: "Santo Rosario guiado · Parroquia Santísima Trinidad" },
      { property: "og:description", content: "Reza el Rosario paso a paso desde tu celular, con los misterios de hoy." },
      { property: "og:url", content: `${SITE_URL}/rosario` },
      { property: "og:type", content: "article" },
      { property: "og:image", content: `${SITE_URL}/assets/og-home.jpg` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/rosario` }],
  }),
  component: RosarioPage,
});

type Progreso = { serie: SerieId; paso: number; dia: string };
type Prefs = { breve: boolean; vibrar: boolean };

const diaLima = () => new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);

function leer<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function guardar(key: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* sin almacenamiento: el rosario igual funciona */
  }
}

function RosarioPage() {
  const pasos = useMemo(() => construirPasos(), []);
  const [hoy, setHoy] = useState<SerieId | null>(null);
  const [serie, setSerie] = useState<SerieId>("gozosos");
  const [paso, setPaso] = useState<number | null>(null); // null = pantalla de inicio
  const [guardado, setGuardado] = useState<Progreso | null>(null);
  const [prefs, setPrefs] = useState<Prefs>({ breve: false, vibrar: true });
  const [stats, setStats] = useState<RosarioStats | null>(null);
  const registrado = useRef(false);

  // Todo lo que depende del día o del navegador se lee al montar
  useEffect(() => {
    const h = serieDeHoy();
    setHoy(h);
    setSerie(h);
    const p = leer<Progreso>(KEY_PROGRESO);
    if (p && p.dia === diaLima() && p.paso > 0 && p.paso < construirPasos().length - 1) setGuardado(p);
    const pr = leer<Prefs>(KEY_PREFS);
    if (pr) setPrefs((x) => ({ ...x, ...pr }));
    setStats(misRosarios());
  }, []);

  useEffect(() => {
    if (paso !== null && pasos[paso].tipo !== "fin") guardar(KEY_PROGRESO, { serie, paso, dia: diaLima() } satisfies Progreso);
  }, [paso, serie, pasos]);

  // Al terminar: se registra una sola vez
  useEffect(() => {
    if (paso === null || pasos[paso].tipo !== "fin" || registrado.current) return;
    registrado.current = true;
    guardar(KEY_PROGRESO, null);
    registrarRosario().then(setStats);
  }, [paso, pasos]);

  const cambiarPrefs = (p: Partial<Prefs>) =>
    setPrefs((x) => {
      const n = { ...x, ...p };
      guardar(KEY_PREFS, n);
      return n;
    });

  const avanzar = useCallback(() => {
    setPaso((p) => {
      if (p === null || p >= pasos.length - 1) return p;
      if (prefs.vibrar) {
        try {
          navigator.vibrate?.(pasos[p + 1].tipo === "ave" ? 8 : 20);
        } catch {
          /* sin vibración */
        }
      }
      return p + 1;
    });
  }, [pasos, prefs.vibrar]);
  const retroceder = useCallback(() => setPaso((p) => (p === null || p === 0 ? p : p - 1)), []);

  // Teclado: espacio / flecha derecha avanzan, flecha izquierda retrocede
  useEffect(() => {
    if (paso === null) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        avanzar();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        retroceder();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paso, avanzar, retroceder]);

  const empezar = (desde = 0, s: SerieId = serie) => {
    registrado.current = false;
    setSerie(s);
    setPaso(desde);
    setGuardado(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar forceBackground />
      <main className="pt-20">
        {paso === null ? (
          <Inicio hoy={hoy} serie={serie} setSerie={setSerie} guardado={guardado} stats={stats} onEmpezar={empezar} />
        ) : pasos[paso].tipo === "fin" ? (
          <Final serie={serie} stats={stats} onOtraVez={() => setPaso(null)} />
        ) : (
          <Oracion
            pasos={pasos}
            paso={paso}
            serie={serie}
            prefs={prefs}
            onPrefs={cambiarPrefs}
            onAvanzar={avanzar}
            onRetroceder={retroceder}
            onSalir={() => {
              // Al salir a medias se ofrece "Continuar" en la pantalla de inicio
              const p = leer<Progreso>(KEY_PROGRESO);
              setGuardado(p && p.paso > 0 ? p : null);
              setPaso(null);
            }}
          />
        )}
      </main>
      <Footer />
    </div>
  );
}

/* ───────────────────────────── Inicio ───────────────────────────── */

function Inicio({
  hoy,
  serie,
  setSerie,
  guardado,
  stats,
  onEmpezar,
}: {
  hoy: SerieId | null;
  serie: SerieId;
  setSerie: (s: SerieId) => void;
  guardado: Progreso | null;
  stats: RosarioStats | null;
  onEmpezar: (desde?: number, s?: SerieId) => void;
}) {
  const s = SERIES[serie];
  return (
    <section className="px-5 lg:px-8 py-14 sm:py-20">
      <div className="max-w-3xl mx-auto">
        <p className="text-[#8A6A2B] uppercase tracking-[0.25em] text-xs font-semibold text-center">Oración guiada</p>
        <h1 className="mt-3 font-display text-5xl md:text-6xl font-medium text-center text-primary">Santo Rosario</h1>
        <p className="mt-4 text-center text-muted-foreground max-w-xl mx-auto">
          Reza paso a paso: verás cada oración en pantalla y solo tienes que tocar para pasar a la siguiente cuenta.
          Puedes dejarlo y continuar más tarde.
        </p>

        {stats && stats.rezados > 0 && (
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-foreground/80">
            <Sparkles size={16} className="text-gold" />
            Has rezado {stats.rezados} {stats.rezados === 1 ? "rosario" : "rosarios"}
            {stats.racha > 1 && <span className="text-gold font-semibold">· {stats.racha} días seguidos</span>}
          </p>
        )}

        {guardado && (
          <div className="mt-8 rounded-2xl border border-gold/40 bg-gold/10 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-primary">Tienes un rosario a medias</p>
              <p className="text-sm text-muted-foreground">
                {SERIES[guardado.serie].nombre} · {describirPaso(construirPasos()[guardado.paso], guardado.serie)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEmpezar(guardado.paso, guardado.serie)}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
            >
              Continuar <ArrowRight size={16} />
            </button>
          </div>
        )}

        <h2 className="mt-12 text-sm uppercase tracking-[0.2em] text-muted-foreground text-center">Elige los misterios</h2>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3" role="radiogroup" aria-label="Misterios">
          {(Object.keys(SERIES) as SerieId[]).map((id) => {
            const sel = id === serie;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={sel}
                onClick={() => setSerie(id)}
                className={`relative rounded-2xl border p-4 text-left transition-colors ${
                  sel ? "border-gold bg-gold/10 shadow-card" : "border-border bg-card hover:bg-secondary/60"
                }`}
              >
                {hoy === id && (
                  <span className="absolute -top-2 right-3 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                    Hoy
                  </span>
                )}
                <span className="block font-display text-xl text-primary leading-tight">{SERIES[id].nombre.replace("Misterios ", "")}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{SERIES[id].dias}</span>
              </button>
            );
          })}
        </div>

        <ol className="mt-8 rounded-2xl border border-border bg-card p-6 space-y-4">
          {s.misterios.map((m, i) => (
            <li key={m.titulo} className="flex gap-4">
              <span className="font-display text-2xl text-gold w-6 shrink-0 leading-none pt-0.5">{i + 1}</span>
              <span>
                <span className="block font-medium text-foreground">{m.titulo}</span>
                <span className="text-xs text-muted-foreground">
                  {m.cita} · Fruto: {m.fruto.toLowerCase()}
                </span>
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => onEmpezar(0)}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-8 py-4 text-base font-bold text-primary shadow-elegant transition-transform hover:scale-105 active:scale-95"
          >
            Comenzar el Rosario <ArrowRight size={18} />
          </button>
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">Unos 20 minutos · 5 decenas</p>
      </div>
    </section>
  );
}

/* ───────────────────────────── Oración ───────────────────────────── */

function describirPaso(p: Paso, serie: SerieId): string {
  const dec = "decena" in p && p.decena !== undefined ? `${ORDINALES[p.decena]} misterio` : null;
  switch (p.tipo) {
    case "misterio":
      return `${ORDINALES[p.decena]} misterio`;
    case "ave":
      return `${dec ?? "Oraciones iniciales"} · Ave María ${p.numero} de ${p.total}`;
    case "padre":
    case "gloria":
    case "fatima":
      return `${dec ?? "Oraciones iniciales"} · ${ORACIONES[p.tipo].titulo}`;
    case "cruz":
    case "credo":
      return `Inicio · ${ORACIONES[p.tipo].titulo}`;
    case "salve":
      return "Final · Salve";
    default:
      return SERIES[serie].nombre;
  }
}

function Oracion({
  pasos,
  paso,
  serie,
  prefs,
  onPrefs,
  onAvanzar,
  onRetroceder,
  onSalir,
}: {
  pasos: Paso[];
  paso: number;
  serie: SerieId;
  prefs: Prefs;
  onPrefs: (p: Partial<Prefs>) => void;
  onAvanzar: () => void;
  onRetroceder: () => void;
  onSalir: () => void;
}) {
  const p = pasos[paso];
  const s = SERIES[serie];
  const decena = "decena" in p ? p.decena : undefined;
  const total = pasos.length - 1;
  const pct = Math.round((paso / total) * 100);

  // Título y texto de la tarjeta
  let titulo = "";
  let texto = "";
  let encabezado = "";
  if (p.tipo === "misterio") {
    const m = s.misterios[p.decena];
    encabezado = `${ORDINALES[p.decena]} misterio ${s.nombre.replace("Misterios ", "").toLowerCase().replace(/s$/, "")}`;
    titulo = m.titulo;
  } else if (p.tipo !== "fin") {
    const o = ORACIONES[p.tipo];
    titulo = p.tipo === "ave" ? `Ave María ${p.numero} de ${p.total}` : o.titulo;
    texto = p.tipo === "ave" && prefs.breve ? ORACIONES.ave.breve : o.texto;
    encabezado =
      decena !== undefined
        ? `${ORDINALES[decena]} misterio · ${s.misterios[decena].titulo}`
        : p.tipo === "salve" || (p.tipo === "cruz" && paso > 10)
          ? "Oraciones finales"
          : "Oraciones iniciales";
  }

  // Cuentas de la decena actual (1 grande + 10 chicas) o de las iniciales (1 + 3)
  const enDecena = decena !== undefined && p.tipo !== "misterio";
  const iniciales = decena === undefined && (p.tipo === "padre" || p.tipo === "ave" || p.tipo === "gloria") && paso < 10;
  const cuentas = enDecena ? 10 : iniciales ? 3 : 0;
  const aveActual = p.tipo === "ave" ? p.numero : p.tipo === "gloria" || p.tipo === "fatima" ? cuentas + 1 : 0;

  return (
    <section className="px-4 sm:px-6 py-6 sm:py-10">
      <div className="max-w-2xl mx-auto">
        {/* Barra superior */}
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onSalir} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft size={16} /> Salir
          </button>
          <p className="text-xs font-medium text-muted-foreground">{s.nombre}</p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onPrefs({ breve: !prefs.breve })}
              aria-pressed={prefs.breve}
              title={prefs.breve ? "Mostrar el Ave María completo" : "Mostrar solo el inicio del Ave María"}
              aria-label="Texto breve del Ave María"
              className={`h-9 w-9 inline-flex items-center justify-center rounded-full border ${prefs.breve ? "border-gold bg-gold/15 text-gold" : "border-border text-muted-foreground"}`}
            >
              <Type size={16} />
            </button>
            <button
              type="button"
              onClick={() => onPrefs({ vibrar: !prefs.vibrar })}
              aria-pressed={prefs.vibrar}
              title={prefs.vibrar ? "Desactivar vibración" : "Activar vibración"}
              aria-label="Vibrar al avanzar"
              className={`h-9 w-9 inline-flex items-center justify-center rounded-full border ${prefs.vibrar ? "border-gold bg-gold/15 text-gold" : "border-border text-muted-foreground"}`}
            >
              <Vibrate size={16} />
            </button>
          </div>
        </div>

        {/* Progreso general + misterios */}
        <div className="mt-4 h-1.5 rounded-full bg-secondary overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Avance del rosario">
          <div className="h-full bg-gradient-gold transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-3 flex justify-center gap-2" aria-hidden>
          {s.misterios.map((m, i) => (
            <span
              key={m.titulo}
              className={`h-2 rounded-full transition-all ${
                decena === i ? "w-6 bg-gold" : decena !== undefined && i < decena ? "w-2 bg-gold/70" : paso > 70 ? "w-2 bg-gold/70" : "w-2 bg-border"
              }`}
            />
          ))}
        </div>

        {/* Tarjeta: toda el área avanza al tocar */}
        <button
          type="button"
          onClick={onAvanzar}
          className="mt-6 w-full text-left rounded-3xl bg-gradient-to-br from-[#1e2a5e] via-[#162048] to-[#0f1736] text-white border border-gold/30 shadow-elegant px-6 sm:px-10 py-10 sm:py-12 min-h-[380px] flex flex-col justify-center select-none active:scale-[0.99] transition-transform"
          aria-label={`${titulo}. Toca para continuar`}
        >
          <span key={`e-${paso}`} className="rosario-fade text-[11px] uppercase tracking-[0.25em] text-gold/90">
            {encabezado}
          </span>
          {p.tipo === "misterio" ? (
            <span key={`m-${paso}`} className="rosario-fade block">
              <span className="mt-4 block font-display text-3xl sm:text-4xl leading-tight">{titulo}</span>
              <span className="mt-4 flex items-center gap-2 text-sm text-white/75">
                <BookOpen size={15} className="text-gold" /> {s.misterios[p.decena].cita}
              </span>
              <span className="mt-1 block text-sm text-white/75">Fruto del misterio: {s.misterios[p.decena].fruto.toLowerCase()}</span>
              <span className="mt-6 block text-sm italic text-white/60">Contempla este misterio un momento en silencio.</span>
            </span>
          ) : (
            <span key={`o-${paso}`} className="rosario-fade block">
              <span className="mt-3 block font-display text-3xl sm:text-4xl text-gold">{titulo}</span>
              {p.tipo === "ave" && p.intencion && <span className="mt-1 block text-sm text-white/70">{p.intencion}</span>}
              <span className={`mt-5 block font-display leading-relaxed text-white/95 ${texto.length > 400 ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"}`}>
                {texto}
              </span>
            </span>
          )}

          {cuentas > 0 && (
            <span className="mt-8 flex items-center justify-center gap-1.5 sm:gap-2" aria-hidden>
              <span className={`h-4 w-4 rounded-full border-2 ${p.tipo === "padre" ? "border-gold bg-gold scale-125" : "border-gold bg-gold/80"} transition-transform`} />
              <span className="w-2" />
              {Array.from({ length: cuentas }).map((_, i) => {
                const n = i + 1;
                const actual = p.tipo === "ave" && n === aveActual;
                const hecha = p.tipo === "gloria" || p.tipo === "fatima" || (p.tipo === "ave" && n < aveActual);
                return (
                  <span
                    key={n}
                    className={`h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full transition-all duration-200 ${
                      actual ? "bg-gold scale-150 shadow-[0_0_10px_rgba(212,175,55,0.8)]" : hecha ? "bg-gold/80" : "bg-white/20"
                    }`}
                  />
                );
              })}
            </span>
          )}
          <span className="mt-8 block text-center text-xs text-white/50">Toca para continuar</span>
        </button>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onRetroceder}
            disabled={paso === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-sm disabled:opacity-40"
          >
            <ArrowLeft size={16} /> Anterior
          </button>
          <span className="text-xs text-muted-foreground">{pct}%</span>
          <button
            type="button"
            onClick={onAvanzar}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Siguiente <ArrowRight size={16} />
          </button>
        </div>
        <p className="mt-4 hidden sm:block text-center text-xs text-muted-foreground">
          También puedes usar la barra espaciadora o las flechas del teclado.
        </p>
      </div>
    </section>
  );
}

/* ───────────────────────────── Final ───────────────────────────── */

function Final({ serie, stats, onOtraVez }: { serie: SerieId; stats: RosarioStats | null; onOtraVez: () => void }) {
  const compartir = () => {
    const texto = `🌹 Acabo de rezar el Santo Rosario (${SERIES[serie].nombre}) en la web de la Parroquia Santísima Trinidad de Tingo. ¿Rezas conmigo? ${SITE_URL}/rosario`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  };
  return (
    <section className="px-5 lg:px-8 py-14 sm:py-20">
      <div className="max-w-3xl mx-auto text-center">
        <div className="mx-auto h-16 w-16 rounded-full bg-gradient-gold flex items-center justify-center text-primary shadow-elegant">
          <Check size={30} />
        </div>
        <h1 className="mt-6 font-display text-4xl md:text-5xl text-primary">Has rezado el Santo Rosario</h1>
        <p className="mt-3 text-muted-foreground">Que la Virgen María interceda por ti y por tus intenciones.</p>
        {stats && (
          <p className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full bg-gold/10 border border-gold/30 px-5 py-2 text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={15} className="text-gold" /> {stats.rezados} {stats.rezados === 1 ? "rosario rezado" : "rosarios rezados"}
            </span>
            {stats.racha > 1 && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                <Flame size={15} className="text-gold" /> {stats.racha} días seguidos
              </span>
            )}
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={compartir} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground">
            <Share2 size={16} /> Invitar a rezar
          </button>
          <button type="button" onClick={onOtraVez} className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-medium">
            <RotateCcw size={16} /> Volver al inicio
          </button>
          <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-medium">
            Ir a la portada
          </Link>
        </div>
      </div>
      <div className="max-w-3xl mx-auto mt-14 text-left">
        <p className="text-center text-sm text-muted-foreground mb-4">¿Quieres dejar tu intención encendida?</p>
        <VelasCard />
      </div>
    </section>
  );
}
