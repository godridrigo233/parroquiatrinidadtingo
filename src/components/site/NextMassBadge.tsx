import { useEffect, useMemo, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { dayWord, relativeIn, upcomingMasses, type ScheduleLike } from "@/lib/next-mass";

/**
 * "Próxima misa: hoy 6:00 p. m. · en 1 h 20 min" en el hero.
 * Se arma solo con los horarios del admin (categoría "misa"); si no entiende
 * ningún horario, no muestra nada. Se actualiza cada 30 s.
 */
export function NextMassBadge({ schedules }: { schedules: ScheduleLike[] }) {
  // La hora depende del reloj del visitante: se calcula solo en el navegador
  // (en el servidor no se pinta nada, así no hay diferencias al hidratar).
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const next = useMemo(() => (now === null ? null : upcomingMasses(schedules, now)[0] ?? null), [schedules, now]);

  // Altura reservada siempre: cuando aparece el texto, nada se mueve (CLS 0)
  return (
    <div className="mt-8 min-h-[44px] flex items-center justify-center" aria-live="polite">
      {next && now !== null && <BadgeContent start={next.start} timeText={next.timeText} note={next.note} now={now} />}
    </div>
  );
}

function BadgeContent({ start, timeText, note, now }: { start: number; timeText: string; note: string | null; now: number }) {
  const inProgress = start <= now;
  const soon = !inProgress && start - now <= 30 * 60 * 1000;

  const calendarUrl = useMemo(() => {
    const fmt = (d: number) => new Date(d).toISOString().replace(/-|:|\.\d+/g, "");
    const url = new URL("https://calendar.google.com/calendar/render");
    url.searchParams.set("action", "TEMPLATE");
    url.searchParams.set("text", note ? `${note} · Parroquia Santísima Trinidad` : "Santa Misa · Parroquia Santísima Trinidad");
    url.searchParams.set("dates", `${fmt(start)}/${fmt(start + 60 * 60 * 1000)}`);
    url.searchParams.set("location", "Parroquia Santísima Trinidad, Tingo, Arequipa");
    return url.toString();
  }, [start, note]);

  return (
    <div className="next-mass-in inline-flex items-stretch rounded-full border border-white/20 bg-[#0a0f24]/55 backdrop-blur-md text-white shadow-elegant overflow-hidden">
      <a
        href="#horarios"
        className="flex items-center gap-2.5 pl-4 pr-3 py-2.5 text-xs sm:text-sm hover:bg-white/10 transition-colors"
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden>
          {(inProgress || soon) && (
            <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${inProgress ? "bg-red-400" : "bg-gold"}`} />
          )}
          <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${inProgress ? "bg-red-500" : "bg-gold"}`} />
        </span>
        {inProgress ? (
          <span>
            <strong className="font-semibold">Misa en curso</strong>
            <span className="text-white/75"> · empezó a las {timeText}</span>
          </span>
        ) : (
          <span>
            <span className="text-white/75">Próxima misa: </span>
            <strong className="font-semibold">
              {dayWord(start, now)} {timeText}
            </strong>
            <span className={soon ? "text-gold font-semibold" : "text-white/75"}> · {relativeIn(start, now)}</span>
          </span>
        )}
      </a>
      {!inProgress && (
        <a
          href={calendarUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center px-3 border-l border-white/15 text-gold hover:bg-white/10 transition-colors"
          aria-label="Guardar esta misa en mi calendario"
          title="Guardar en mi calendario"
        >
          <CalendarPlus size={16} />
        </a>
      )}
    </div>
  );
}
