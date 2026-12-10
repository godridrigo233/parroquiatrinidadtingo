import { createFileRoute } from "@tanstack/react-router";
import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, Clock, ArrowRight } from "lucide-react";
import { getSupabase } from "@/integrations/supabase/lazy";
import { NextMassBadge } from "@/components/site/NextMassBadge";
import { Navbar } from "@/components/site/Navbar";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { DonationRow } from "@/components/site/sections/DonacionesSection";
// Carga modular diferida (Lazy-loading / Code-splitting) para optimizar el rendimiento y evitar bloqueos
// Cada sección va envuelta en memo(): cuando llega una consulta de Supabase solo se
// vuelve a renderizar la sección que usa esos datos, no la página completa.
const withMemo = <P extends object>(m: { default: React.ComponentType<P> }) => ({ default: memo(m.default) });
const AboutSection = lazy(() => import("@/components/site/sections/AboutSection").then(withMemo));
const SacramentosSection = lazy(() => import("@/components/site/sections/SacramentosSection").then(withMemo));
const HorariosSection = lazy(() => import("@/components/site/sections/HorariosSection").then(withMemo));
const GaleriaSection = lazy(() => import("@/components/site/sections/GaleriaSection").then(withMemo));
const RezaSection = lazy(() => import("@/components/site/sections/RezaSection").then(withMemo));
const VideoSemanalSection = lazy(() => import("@/components/site/sections/VideoSemanalSection").then(withMemo));
const DonacionesSection = lazy(() =>
  import("@/components/site/sections/DonacionesSection").then((m) => ({ default: memo(m.DonacionesSection) })),
);
// El chatbot (con framer-motion) se descarga recién cuando la persona interactúa
const ParishAIBotFab = lazy(() =>
  import("@/components/site/ParishAIBotFab").then((m) => ({ default: m.ParishAIBotFab })),
);
const EventosSection = lazy(() => import("@/components/site/sections/EventosSection").then(withMemo));
const ContactoSection = lazy(() => import("@/components/site/sections/ContactoSection").then(withMemo));

const SITE_URL = "https://www.psantisimatrinidadtingo.org.pe";
// Imagen para la vista previa al compartir (WhatsApp/Facebook): JPG 1200×630 en el propio dominio
const HOME_OG_IMAGE = SITE_URL + "/assets/og-home.jpg";

// Sentry (~160 KB) se descarga SOLO si ocurre un error en la página.
// Antes iba en el bundle principal y retrasaba la carga en celulares.
if (typeof window !== "undefined") {
  let sentry: Promise<typeof import("@sentry/react")> | null = null;
  const getSentry = () =>
    (sentry ??= import("@sentry/react").then((Sentry) => {
      Sentry.init({
        dsn: "https://8d2244a4f316e9ba59a1de0835a10373@o4511615179096064.ingest.us.sentry.io/4511615199019008",
        integrations: [],
      });
      // Desde aquí Sentry captura los errores por su cuenta
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      return Sentry;
    }));
  const onError = (e: ErrorEvent) => void getSentry().then((S) => S.captureException(e.error ?? e.message));
  const onRejection = (e: PromiseRejectionEvent) => void getSentry().then((S) => S.captureException(e.reason));
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Parroquia Santísima Trinidad · Tingo, Arequipa" },
      {
        name: "description",
        content:
          "Parroquia Santísima Trinidad de Tingo (Arequipa) — Carmelitas de María Inmaculada. Horarios de misa, sacramentos, devoción a Nuestra Señora de los Dolores y comunidad parroquial.",
      },
      { property: "og:title", content: "Parroquia Santísima Trinidad · Tingo" },
      {
        property: "og:description",
        content:
          "Comunidad católica viva en Tingo, Arequipa. Horarios, noticias, ministerios y devociones.",
      },
      { property: "og:url", content: SITE_URL + "/" },
      { property: "og:image", content: HOME_OG_IMAGE },
      { name: "twitter:image", content: HOME_OG_IMAGE },
    ],
    links: [
      { rel: "canonical", href: SITE_URL + "/" },
      { rel: "icon", type: "image/webp", href: "/assets/logo-96.webp" },
      // La foto del hero la precarga React automáticamente a partir del <img> (con srcset y fetchPriority)
      { rel: "apple-touch-icon", href: "/assets/logo.webp" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Church",
          name: "Parroquia Santísima Trinidad de Tingo",
          description:
            "Comunidad católica animada por las Carmelitas de María Inmaculada (CMI) en Tingo, Arequipa, Perú.",
          url: SITE_URL + "/",
          image: HOME_OG_IMAGE,
          logo: SITE_URL + "/assets/logo.webp",
          telephone: "+51 915 049 850",
          email: "pstrinidadtingo@gmail.com",
          address: {
            "@type": "PostalAddress",
            streetAddress: "Calle Ferrocarril 200, Av. Alfonso Ugarte Tingo - Cercado",
            addressLocality: "Arequipa",
            addressRegion: "Arequipa",
            addressCountry: "PE",
          },
          sameAs: [
            "https://www.facebook.com/parroquiasantisimatrinidadtingo/",
            "https://www.instagram.com/stma_trinidad_tingo/",
            "https://www.youtube.com/watch?v=AZG4COJy9MQ",
            "https://www.tiktok.com/@p.santisimatrinidadtingo",
          ],
          openingHoursSpecification: [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: "Sunday",
              opens: "08:00",
              closes: "18:00",
              description: "Misas dominicales: 8:00 AM y 6:00 PM",
            },
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
              opens: "18:00",
              closes: "19:00",
              description: "Misa diaria 6:00 PM",
            },
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: "Saturday",
              opens: "18:00",
              closes: "19:00",
              description: "Misa de vigilia 6:00 PM",
            },
          ],
        }),
      },
    ],
  }),
  component: Home,
});

type Schedule = { id: string; category: string; day_label: string; time_label: string; notes: string | null; sort_order: number };
type Ministry = { id: string; name: string; description: string | null; leader: string | null; schedule: string | null; image_url: string | null };
type Eventt = { id: string; title: string; description: string | null; event_date: string; location: string | null; image_url?: string | null };
type GalleryImage = { id: string; title: string | null; category: string | null; image_url: string; sort_order: number };

// Skeleton de respaldo con alturas aproximadas fijas para evitar saltos visuales (CLS)
function SectionSkeleton({ height = "h-[600px]" }: { height?: string }) {
  return (
    <div className={`w-full ${height} bg-muted animate-pulse rounded-xl my-6`} aria-hidden="true" />
  );
}

// Referencia estable mientras cargan los datos (un [] nuevo en cada render rompería el memo)
const EMPTY: never[] = [];

function Home() {
  const heroBgRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const [showBot, setShowBot] = useState(false);

  // Parallax del hero SIN estado de React: antes cada scroll hacía setState y se
  // volvía a renderizar toda la página. Ahora se mueve por ref dentro de un rAF.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 769px) and (prefers-reduced-motion: no-preference)");
    let frame: number | null = null;
    const apply = () => {
      frame = null;
      const y = window.scrollY;
      if (y > window.innerHeight * 1.2) return; // el hero ya no se ve
      if (desktop.matches && heroBgRef.current) {
        heroBgRef.current.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
      }
      if (heroContentRef.current) {
        heroContentRef.current.style.transform = desktop.matches ? `translate3d(0, ${y * -0.15}px, 0)` : "";
        heroContentRef.current.style.opacity = desktop.matches ? String(Math.max(0, 1 - y / 600)) : "";
      }
    };
    const onScroll = () => {
      if (frame === null) frame = window.requestAnimationFrame(apply);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  // Chatbot: se carga al primer scroll/toque o a los 6 s (no compite con la carga inicial)
  useEffect(() => {
    const events = ["scroll", "pointerdown", "keydown", "touchstart"] as const;
    const load = () => {
      setShowBot(true);
      events.forEach((e) => window.removeEventListener(e, load));
      clearTimeout(t);
    };
    const t = setTimeout(load, 6000);
    events.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    return () => {
      clearTimeout(t);
      events.forEach((e) => window.removeEventListener(e, load));
    };
  }, []);

  // Scroll suave al hash al cargar la página (ej: /#horarios)
  useEffect(() => {
    const hash = window.location.hash.replace("#", "").trim();
    if (!hash) return;
    // Esperar a que las secciones lazy-loaded se rendericen
    const timeout = setTimeout(() => {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 300);
    return () => clearTimeout(timeout);
  }, []);

  const staleConfig = { staleTime: 1000 * 60 * 15, gcTime: 1000 * 60 * 30 };

  const { data: ministries = EMPTY as Ministry[], isLoading: loadingMinistries } = useQuery({
    queryKey: ["home_ministries"],
    queryFn: async () => {
      const supabase = await getSupabase();
      const { data } = await supabase.from("ministries").select("*").order("created_at");
      return (data as Ministry[]) || [];
    },
    ...staleConfig,
  });

  const { data: events = EMPTY as Eventt[], isLoading: loadingEvents } = useQuery({
    queryKey: ["home_events"],
    queryFn: async () => {
      const supabase = await getSupabase();
      const { data } = await supabase
        .from("events")
        .select("*")
        .gte("event_date", new Date().toISOString())
        .order("event_date")
        .limit(6);
      return (data as Eventt[]) || [];
    },
    ...staleConfig,
  });

  const { data: gallery = EMPTY as GalleryImage[] } = useQuery({
    queryKey: ["home_gallery"],
    queryFn: async () => {
      const supabase = await getSupabase();
      const { data } = await supabase.from("gallery_images").select("*").order("sort_order");
      return (data as GalleryImage[]) || [];
    },
    ...staleConfig,
  });

  const { data: donations = EMPTY as DonationRow[] } = useQuery({
    queryKey: ["home_donations"],
    queryFn: async () => {
      const supabase = await getSupabase();
      const { data } = await supabase.from("donations_info" as any).select("*").order("sort_order");
      return ((data as unknown) as DonationRow[]) || [];
    },
    ...staleConfig,
  });

  const { data: rawSchedules = EMPTY as Schedule[], isLoading: loadingSchedules } = useQuery({
    queryKey: ["home_schedules"],
    queryFn: async () => {
      const supabase = await getSupabase();
      const { data } = await supabase.from("schedules").select("*").order("sort_order");
      return (data as Schedule[]) || [];
    },
    ...staleConfig,
  });

  const groupedSchedules = useMemo(() => {
    const grouped: Record<string, Schedule[]> = {};
    rawSchedules.forEach((s) => {
      if (!grouped[s.category]) grouped[s.category] = [];
      grouped[s.category].push(s);
    });
    return grouped;
  }, [rawSchedules]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      {/* SECCIÓN HERO (Primer pantallazo — cargado de forma inmediata y prioritaria) */}
      <section id="inicio" className="relative h-[100svh] min-h-[600px] w-full overflow-hidden flex items-center justify-center bg-[#0a0f24]">
        <div ref={heroBgRef} className="absolute inset-0 will-change-transform">
          <img
            src="/assets/hero-church.webp"
            srcSet="/assets/hero-church-828.webp 828w, /assets/hero-church-1280.webp 1280w, /assets/hero-church.webp 1920w"
            sizes="100vw"
            width={1920}
            height={1072}
            alt="Fachada de la Parroquia Santísima Trinidad de Tingo al atardecer"
            className="ken-burns absolute inset-0 h-[115%] w-full object-cover"
            fetchPriority="high"
            loading="eager"
          />
        </div>

        {/* Gradientes atmosféricos de profundidad con halo celestial */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0f24]/80 via-[#0a0f24]/50 to-[#070a18]/90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.18)_0%,rgba(10,15,36,0.6)_60%,rgba(7,10,24,0.95)_100%)]" />

        <div
          ref={heroContentRef}
          className="relative z-10 w-full flex flex-col items-center justify-center text-center px-5 sm:px-6 max-w-5xl mx-auto pt-16 sm:pt-0"
        >
          <span className="fade-up gold-divider text-white/90">
          <Sparkles size={14} className="text-gold" />
          <span>Arequipa · Perú</span>
          </span>
          {/* El título es el elemento LCP: se pinta visible desde el primer frame (solo se anima el movimiento, no la opacidad) */}
          <h1 className="hero-rise hero-title-glow mt-7 font-display text-5xl md:text-7xl lg:text-[5.5rem] font-medium text-white leading-[1.02] tracking-tight">
            Parroquia<br />
          <span className="text-gold-shimmer italic font-normal">Santísima Trinidad</span>
          </h1>
          <div className="fade-up fade-up-delay-2 mt-7 flex flex-col items-center justify-center gap-2">
          <div className="flex items-center justify-center">
              <span className="h-px w-12 bg-gold/70" />
              <p className="px-5 text-sm sm:text-base md:text-lg text-white/90 leading-relaxed italic font-display max-w-2xl">
                «Donde dos o tres se reúnen en mi nombre, allí estoy yo en medio de ellos.»
              </p>
              <span className="h-px w-6 sm:w-12 bg-gold/50" />
          </div>
          <span className="text-[11px] tracking-[0.3em] uppercase text-gold/90">Mateo 18, 20</span>
          </div>
          {/* Cuenta regresiva a la próxima misa (se arma sola con los horarios del admin) */}
          <NextMassBadge schedules={rawSchedules} />
          <div className="fade-up fade-up-delay-3 mt-5 flex flex-wrap gap-3 justify-center">
          <a
              href="#horarios"
              className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-gradient-gold text-primary font-bold text-xs sm:text-sm shadow-elegant hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
            >
              <Clock size={16} /> Ver horarios de Misa
          </a>
          <a
              href="#parroquia"
              className="px-5 sm:px-6 py-3 sm:py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-md text-white font-medium text-xs sm:text-sm hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5"
            >
              Conocer la parroquia <ArrowRight size={15} />
          </a>
          </div>
        </div>

        {/* Indicador sutil de scroll hacia abajo */}
        <div className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-white/50 pointer-events-none">
          <span className="text-[9px] tracking-[0.3em] uppercase">Desliza</span>
          <span className="block h-7 w-px bg-gradient-to-b from-gold/80 to-transparent animate-pulse" />
        </div>
      </section>

      <Suspense fallback={<SectionSkeleton height="h-[1800px]" />}>
        <AboutSection ministries={ministries} loadingMinistries={loadingMinistries} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-[700px]" />}>
        <HorariosSection groupedSchedules={groupedSchedules} loadingSchedules={loadingSchedules} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-[900px]" />}>
        <RezaSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-[700px]" />}>
        <GaleriaSection gallery={gallery} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-[500px]" />}>
        <VideoSemanalSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-[700px]" />}>
        <SacramentosSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-[500px]" />}>
        <DonacionesSection items={donations} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-[1400px]" />}>
        <EventosSection events={events} loadingEvents={loadingEvents} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-[1200px]" />}>
        <ContactoSection />
      </Suspense>

      <WhatsAppFab />
      {showBot && (
        <Suspense fallback={null}>
          <ParishAIBotFab />
        </Suspense>
      )}
    </div>
  );
}