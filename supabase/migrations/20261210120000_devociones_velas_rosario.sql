-- Velas virtuales y rosarios rezados desde la web.
-- Sin texto libre (solo una intención de una lista fija), así que no hay nada que moderar.
-- Las filas no se pueden leer directamente: la web solo ve los totales con devociones_resumen().

CREATE TABLE IF NOT EXISTS public.devociones (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tipo text NOT NULL CHECK (tipo IN ('vela', 'rosario')),
  intencion text CHECK (
    intencion IS NULL OR intencion IN ('enfermos', 'difuntos', 'familia', 'trabajo', 'gracias', 'paz', 'vocaciones', 'personal')
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS devociones_created_at_idx ON public.devociones (created_at);

ALTER TABLE public.devociones ENABLE ROW LEVEL SECURITY;

-- Cualquier visitante (sin cuenta) puede registrar una vela o un rosario.
DROP POLICY IF EXISTS "Visitantes registran devociones" ON public.devociones;
CREATE POLICY "Visitantes registran devociones" ON public.devociones
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);
-- (No hay política de SELECT a propósito.)

-- Freno simple contra abusos: como máximo 120 registros por minuto en total.
CREATE OR REPLACE FUNCTION public.devociones_limite()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.devociones WHERE created_at > now() - interval '1 minute') >= 120 THEN
    RAISE EXCEPTION 'Demasiadas solicitudes, intenta en un momento';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS devociones_limite_trg ON public.devociones;
CREATE TRIGGER devociones_limite_trg BEFORE INSERT ON public.devociones
  FOR EACH ROW EXECUTE FUNCTION public.devociones_limite();

-- Totales para mostrar en la web: hoy (hora de Lima) y desde siempre.
CREATE OR REPLACE FUNCTION public.devociones_resumen()
RETURNS TABLE (tipo text, intencion text, hoy bigint, total bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    d.tipo,
    d.intencion,
    count(*) FILTER (
      WHERE d.created_at >= (date_trunc('day', now() AT TIME ZONE 'America/Lima') AT TIME ZONE 'America/Lima')
    ) AS hoy,
    count(*) AS total
  FROM public.devociones d
  GROUP BY d.tipo, d.intencion;
$$;

GRANT EXECUTE ON FUNCTION public.devociones_resumen() TO anon, authenticated;
