import { useEffect, useMemo, useRef, useState } from "react";
import { getOptimizedSrc } from "@/lib/image-url";

type Props = {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  /** Carga inmediata y prioritaria (usar solo en imágenes visibles al entrar) */
  priority?: boolean;
  /** Deshabilitar la optimización automática (webp) */
  noOptimize?: boolean;
  /** Imagen de respaldo si `src` no carga (p. ej. foto local del ministerio) */
  fallbackSrc?: string | null;
  /** Se llama cuando ni `src` ni el respaldo cargan, para mostrar un placeholder */
  onFail?: () => void;
  /** Versiones por tamaño (p. ej. una más chica para celular) */
  srcSet?: string;
  sizes?: string;
};

/**
 * Imagen con fade-in, versión webp automática y cadena de respaldos:
 *   1. versión optimizada (webp local / Supabase)
 *   2. `src` original
 *   3. `fallbackSrc`
 * Si todo falla, la imagen deja de estar invisible y se avisa con `onFail`.
 */
export function OptimizedImage({
  src,
  alt,
  className,
  width,
  height,
  priority = false,
  noOptimize = false,
  fallbackSrc,
  onFail,
  srcSet,
  sizes,
}: Props) {
  const ref = useRef<HTMLImageElement>(null);

  const candidates = useMemo(() => {
    const list = [
      noOptimize ? src : getOptimizedSrc(src, { width: width ?? 800, quality: 80 }),
      src,
      fallbackSrc ? (noOptimize ? fallbackSrc : getOptimizedSrc(fallbackSrc)) : "",
      fallbackSrc ?? "",
    ].filter(Boolean);
    return Array.from(new Set(list));
  }, [src, fallbackSrc, noOptimize, width]);

  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(candidates.length === 0);

  // Si cambia la imagen, reiniciamos el estado
  useEffect(() => {
    setAttempt(0);
    setLoaded(false);
    setFailed(candidates.length === 0);
  }, [candidates]);

  // Si la imagen ya estaba en caché, `onLoad` puede no dispararse tras la hidratación.
  useEffect(() => {
    const img = ref.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0) setLoaded(true);
    else handleError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, candidates]);

  useEffect(() => {
    if (failed) onFail?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed]);

  function handleError() {
    if (attempt + 1 < candidates.length) {
      setAttempt((a) => a + 1);
    } else {
      setFailed(true);
    }
  }

  const current = candidates[attempt];
  if (!current) return null;

  return (
    <img
      ref={ref}
      src={current}
      // El srcSet solo se usa en el primer intento; los respaldos van sin él
      srcSet={attempt === 0 ? srcSet : undefined}
      sizes={attempt === 0 ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      onLoad={() => setLoaded(true)}
      onError={handleError}
      // En los reintentos la imagen ya estuvo en pantalla: cargamos el respaldo de inmediato
      loading={priority || attempt > 0 ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      // Solo opacidad: animar `filter: blur` no se compone en GPU y cuesta mucho en celulares
      className={`${className ?? ""} transition-opacity duration-700 ease-out ${
        loaded || failed ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}
