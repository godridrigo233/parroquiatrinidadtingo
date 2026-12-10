import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useLocation, useNavigate, useMatches } from "@tanstack/react-router";
import { Menu, X, Flower2, BookOpen, MessageCircle, Home, Church, Users, Heart, Music, CalendarDays, Image, Droplets, Phone, Mail, MapPin } from "lucide-react";
import { InstallPWA } from "@/components/site/InstallPWA";
import { PushNotificationToggle } from "@/components/site/PushNotificationToggle"; // 👈 1. IMPORTACIÓN DEL COMPONENTE

const links = [
  { href: "inicio", label: "Inicio", icon: Home },
  { href: "parroquia", label: "Parroquia", icon: Church },
  { href: "sacerdotes", label: "Sacerdotes", icon: Users },
  { href: "devociones", label: "Devociones", icon: Heart },
  { href: "ministerios", label: "Ministerios", icon: Music },
  { href: "horarios", label: "Horarios", icon: CalendarDays },
  { href: "galeria", label: "Galería", icon: Image },
  { href: "sacramentos", label: "Sacramentos", icon: Droplets, route: true },
  { href: "rosario", label: "Rosario", icon: Flower2, route: true },
];

const EVANGELIO_URL = "https://www.vaticannews.va/es/evangelio-de-hoy.html";

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    window.location.href = `/#${id}`;
  }
}

function EvangelioDropdown({ bg }: { bg: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const compartirWhatsApp = () => {
    const texto = `✝ Evangelio del día: ${EVANGELIO_URL}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`, "_blank");
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Evangelio del día"
        title="Evangelio del día"
        className={`flex items-center justify-center w-9 h-9 rounded-full border transition-all select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 shadow-sm ${
          open
            ? "border-gold text-gold bg-gold/10"
            : bg
            ? "bg-secondary/80 border-border text-foreground hover:bg-secondary"
            : "bg-black/30 backdrop-blur-md border-white/20 text-white hover:bg-black/50"
        }`}
      >
        <span className="text-base leading-none select-none">✝</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 bg-card border border-border rounded-xl shadow-elegant overflow-hidden z-[110] animate-in fade-in slide-in-from-top-2 duration-150">
          <p className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-widest font-bold text-muted-foreground select-none">
            Evangelio del día
          </p>
          <a
            href={EVANGELIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-secondary transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
          >
            <BookOpen size={15} className="text-gold shrink-0" />
            Leer en Vatican News
          </a>
          <button
            type="button"
            onClick={compartirWhatsApp}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-secondary transition-colors border-t border-border/50 select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 bg-transparent text-left"
          >
            <MessageCircle size={15} className="text-green-500 shrink-0" />
            Compartir por WhatsApp
          </button>
        </div>
      )}
    </div>
  );
}

export function Navbar({ forceBackground }: { forceBackground?: boolean } = {}) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const clicks = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollCheckFrame = useRef<number | null>(null);
  const navigate = useNavigate();
  const matches = useMatches();

  // Ojo: nada de `window` durante el render. En el servidor no existe y rompía el SSR
  // completo (la página llegaba vacía y el celular tenía que construir todo con JS).
  const pathname = useLocation({ select: (l) => l.pathname });
  const isHome = pathname === "/";

  useEffect(() => {
    setDrawerOpen(false);
  }, [matches]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // ── ESCÁNER GEOMÉTRICO CONTINUO PARA MÓVILES Y PC ──
  useEffect(() => {
    const checkScroll = () => {
      const heroSection = document.getElementById("inicio");
      let isPastHero = false;
      
      if (heroSection) {
        const rect = heroSection.getBoundingClientRect();
        // Si la parte superior de la foto Hero sube más de 15px, ya bajamos
        isPastHero = rect.top < -15 || rect.bottom <= 80;
      }
      
      // Múltiples fuentes de scroll en caso de navegadores móviles rebeldes
      const winScroll =
        window.scrollY ||
        window.pageYOffset ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        (document.getElementById("root")?.scrollTop ?? 0) ||
        0;

      const nextScrolled = isPastHero || winScroll > 15;
      setScrolled(nextScrolled);
    };

    const scheduleScrollCheck = () => {
      if (scrollCheckFrame.current !== null) return;
      scrollCheckFrame.current = window.requestAnimationFrame(() => {
        scrollCheckFrame.current = null;
        checkScroll();
      });
    };

    if (isHome) {
      scheduleScrollCheck();
      window.addEventListener("scroll", scheduleScrollCheck, { passive: true });
      window.addEventListener("resize", scheduleScrollCheck);

      return () => {
        window.removeEventListener("scroll", scheduleScrollCheck);
        window.removeEventListener("resize", scheduleScrollCheck);
        if (scrollCheckFrame.current !== null) {
          window.cancelAnimationFrame(scrollCheckFrame.current);
          scrollCheckFrame.current = null;
        }
      };
    } else {
      setScrolled(true);
    }
  }, [isHome]);

  useEffect(() => {
    const checkMobile = () => {
      const isSmallScreen = window.innerWidth < 1024;
      const isTouchOrMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
      setIsMobileDevice(isSmallScreen && isTouchOrMobile);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawerOpen]);

  const onLogoClick = () => {
    clicks.current += 1;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => (clicks.current = 0), 1500);
    if (clicks.current >= 5) {
      clicks.current = 0;
      navigate({ to: "/admin/login" });
    }
  };

  const bg = !!forceBackground || !isHome || scrolled || drawerOpen;

  const handleNavClick = useCallback((href: string, isRoute?: boolean) => {
    setDrawerOpen(false);
    if (isRoute) {
      navigate({ to: `/${href}` });
    } else {
      scrollToSection(href);
    }
  }, [navigate]);

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-[100] transition-all duration-300 ${
          bg ? "bg-background/95 backdrop-blur-md border-b border-border shadow-card" : "bg-gradient-to-b from-[#0a0f24]/60 to-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 lg:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onLogoClick}
            className="flex items-center gap-3 select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 bg-transparent border-0 p-0"
            aria-label="Parroquia Santísima Trinidad Tingo - Arequipa"
          >
            <img src="/assets/logo-96.webp" width={40} height={40} alt="" className="h-10 w-10 rounded-full overflow-hidden object-cover pointer-events-none" />
            <div className="hidden sm:block lg:hidden xl:block leading-tight text-left whitespace-nowrap">
              <p className={`font-display text-base font-semibold transition-colors ${bg ? "text-foreground" : "text-white"}`}>
                Parroquia Santísima Trinidad
              </p>
              <p className={`text-[11px] uppercase tracking-widest transition-colors ${bg ? "text-muted-foreground" : "text-white/80"}`}>
                Tingo - Arequipa
              </p>
            </div>
          </button>

          {/* NAVEGACIÓN DE ESCRITORIO */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-6">
            {links.map((l) =>
              l.route ? (
                <Link
                  key={l.href}
                  to={`/${l.href}` as any}
                  className={`text-[13px] xl:text-sm whitespace-nowrap font-medium transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 hover:text-gold ${
                    bg ? "text-foreground/80" : "text-white/90"
                  }`}
                  activeProps={{ className: "text-gold" }}
                >
                  {l.label}
                </Link>
              ) : (
                <button
                  key={l.href}
                  type="button"
                  onClick={() => handleNavClick(l.href)}
                  className={`text-[13px] xl:text-sm whitespace-nowrap font-medium transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 hover:text-gold cursor-pointer bg-transparent border-0 p-0 ${
                    bg ? "text-foreground/80" : "text-white/90"
                  }`}
                >
                  {l.label}
                </button>
              ),
            )}

            <EvangelioDropdown bg={bg} />

            <div className="flex items-center gap-3">
              {isMobileDevice && <InstallPWA />}
              <button
                type="button"
                onClick={() => handleNavClick("contacto")}
                className="px-4 py-2 rounded-full bg-gradient-gold text-primary-foreground text-sm font-semibold shadow-card hover:shadow-elegant transition-shadow cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 border-0"
              >
                Visítanos
              </button>
            </div>
          </nav>

          {/* BOTONES MÓVILES CON CÁPSULA DE CONTRASTE PROPIA */}
          <div className="lg:hidden flex items-center gap-2">
            <EvangelioDropdown bg={bg} />
            
            {/* EL BOTÓN HAMBURGUESA BLINDADO: Tiene fondo propio, ¡jamás desaparecerá sobre blanco ni sobre negro! */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`p-2 rounded-xl border transition-all select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 shadow-sm ${
                bg
                  ? "bg-secondary/80 border-border text-foreground hover:bg-secondary"
                  : "bg-black/30 backdrop-blur-md border-white/20 text-white hover:bg-black/50"
              }`}
              aria-label="Abrir Menú"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* ═══════════════════ OVERLAY DEL DRAWER ═══════════════════ */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-[190] select-none animate-in fade-in duration-200"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* ═══════════════════ DRAWER MÓVIL A PANTALLA COMPLETA ═══════════════════ */}
      <div
        className={`lg:hidden fixed inset-y-0 right-0 w-[300px] max-w-[85vw] bg-background border-l border-border shadow-2xl z-[200] flex flex-col transition-transform duration-300 ease-out select-none ${
          drawerOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        {/* Encabezado del cajón con su propio botón de cerrar (X) */}
        <div className="px-5 pt-5 pb-4 border-b border-border/60 flex items-center justify-between">
          <div className="flex items-center gap-3 select-none">
            <img src="/assets/logo-96.webp" width={36} height={36} alt="" className="h-9 w-9 rounded-full object-cover pointer-events-none" />
            <div>
              <p className="font-display text-sm font-semibold text-foreground">Parroquia Santísima Trinidad</p>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Tingo - Arequipa</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-2 rounded-lg bg-secondary/80 text-foreground hover:bg-secondary transition-colors outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        {/* Enlaces de navegación */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {links.map((l) => {
            const Icon = l.icon;
            if (l.route) {
              return (
                <Link
                  key={l.href}
                  to={`/${l.href}` as any}
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-foreground/85 hover:bg-secondary/60 transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold/10">
                    <Icon size={16} className="text-gold" />
                  </span>
                  {l.label}
                </Link>
              );
            }
            return (
              <button
                key={l.href}
                type="button"
                onClick={() => handleNavClick(l.href)}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-foreground/85 hover:bg-secondary/60 transition-colors cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 bg-transparent border-0 text-left"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold/10">
                  <Icon size={16} className="text-gold" />
                </span>
                {l.label}
              </button>
            );
          })}

          <div className="pt-2">
            <a
              href={EVANGELIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-foreground/85 hover:bg-secondary/60 transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold/10">
                <BookOpen size={16} className="text-gold" />
              </span>
              Evangelio del día
            </a>
          </div>
        </nav>

        {/* Footer del cajón */}
        <div className="px-5 py-4 border-t border-border/60 space-y-3 bg-secondary/20 select-none">
          {isMobileDevice && <InstallPWA />}
          {isMobileDevice && <PushNotificationToggle />} {/* 👈 2. AQUÍ SE AGREGA EN MÓVILES */}
          <a href="tel:+51915049850" className="flex items-center gap-2.5 text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2">
            <Phone size={13} className="text-gold" />
            +51 915 049 850
          </a>
          <a href="mailto:pstrinidadtingo@gmail.com" className="flex items-center gap-2.5 text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2">
            <Mail size={13} className="text-gold" />
            pstrinidadtingo@gmail.com
          </a>
          <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
            <MapPin size={13} className="text-gold mt-0.5 shrink-0" />
            <span>Calle Ferrocarril 200, Tingo</span>
          </div>
        </div>
      </div>
    </>
  );
}