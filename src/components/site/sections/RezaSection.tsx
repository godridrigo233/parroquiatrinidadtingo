import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Flower2, Sparkles } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { VelasCard } from "@/components/site/VelasCard";
import { SERIES, serieDeHoy, type SerieId } from "@/lib/rosario";
import { misRosarios, obtenerResumen, type RosarioStats } from "@/lib/devociones";

/** Portada · "Reza con nosotros": vela virtual + acceso al Rosario guiado del día. */
export default function RezaSection() {
  // La serie del día depende de la fecha del visitante: se fija en el navegador
  const [serie, setSerie] = useState<SerieId | null>(null);
  const [stats, setStats] = useState<RosarioStats | null>(null);
  const [rosariosHoy, setRosariosHoy] = useState(0);

  useEffect(() => {
    setSerie(serieDeHoy());
    setStats(misRosarios());
    obtenerResumen().then((r) => setRosariosHoy(r.rosariosHoy));
  }, []);

  const s = serie ? SERIES[serie] : null;

  return (
    <section id="reza" className="py-24 px-5 lg:px-8 bg-secondary/40">
      <div className="max-w-7xl mx-auto">
        <Reveal className="text-center max-w-2xl mx-auto">
          <p className="text-gold uppercase tracking-[0.25em] text-xs font-semibold">Oración</p>
          <h2 className="mt-3 font-display text-4xl md:text-5xl font-medium">Reza con nosotros</h2>
          <p className="mt-4 text-muted-foreground">
            Aunque no puedas venir al templo, puedes unirte a la oración de la comunidad desde donde estés.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <Reveal>
            <VelasCard />
          </Reveal>

          <Reveal delay={100}>
            <div className="h-full rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-card flex flex-col">
              <div className="h-14 w-14 rounded-xl bg-gradient-gold flex items-center justify-center text-primary-foreground shadow-card">
                <Flower2 size={26} />
              </div>
              <p className="mt-5 text-[#8A6A2B] uppercase tracking-[0.25em] text-[11px] font-semibold">Santo Rosario guiado</p>
              <h3 className="mt-2 font-display text-3xl text-primary leading-tight">
                {s ? `Hoy rezamos los ${s.nombre}` : "Reza el Rosario paso a paso"}
              </h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                Con las oraciones en pantalla y un contador de cuentas: solo toca para avanzar. Unos 20 minutos.
              </p>
              {s && (
                <ol className="mt-5 space-y-1.5 text-sm">
                  {s.misterios.map((m, i) => (
                    <li key={m.titulo} className="flex gap-2.5">
                      <span className="font-display text-gold w-4 shrink-0">{i + 1}.</span>
                      <span className="text-foreground/85">{m.titulo}</span>
                    </li>
                  ))}
                </ol>
              )}
              <div className="mt-auto pt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link
                  to={"/rosario" as any}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-elegant transition-transform hover:scale-105 active:scale-95"
                >
                  Rezar el Rosario <ArrowRight size={16} />
                </Link>
                {(rosariosHoy > 0 || (stats && stats.rezados > 0)) && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Sparkles size={14} className="text-gold" />
                    {rosariosHoy > 0
                      ? `${rosariosHoy} ${rosariosHoy === 1 ? "rosario rezado" : "rosarios rezados"} hoy en la web`
                      : `Has rezado ${stats!.rezados} ${stats!.rezados === 1 ? "rosario" : "rosarios"}`}
                  </p>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
