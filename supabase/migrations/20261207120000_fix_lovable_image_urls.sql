-- Corrige imágenes que aún apuntan al proyecto antiguo de Lovable
-- (https://parroquiatrinidadtingo.lovable.app/__l5e/assets-v1/<id>/<archivo>).
-- Ese host ya no sirve los archivos, por eso "Alas de Fe" y "Monaguillos" salían sin foto.
--
-- Las fotos existen en el propio sitio en /assets/ministries/<archivo>.webp,
-- así que reemplazamos la URL por la ruta local equivalente.
-- Si el archivo no es uno de los conocidos, se deja en NULL y la web muestra
-- la foto local por nombre o el ícono del ministerio.

-- 1) Ver qué filas se van a tocar (ejecutar primero para revisar)
-- SELECT id, name, image_url FROM public.ministries
-- WHERE image_url ILIKE '%lovable.app/__l5e/%' OR image_url ILIKE '%lovableproject.com/__l5e/%';

UPDATE public.ministries
SET image_url = CASE
  WHEN lower(regexp_replace(image_url, '^.*/([^/?]+)\.(png|jpe?g|webp)(\?.*)?$', '\1')) IN (
    'acolitos', 'alas-de-fe', 'catequistas', 'legion-de-maria',
    'senor-de-los-milagros', 'siervos-de-luz', 'virgen-de-los-dolores'
  )
  THEN '/assets/ministries/' || lower(regexp_replace(image_url, '^.*/([^/?]+)\.(png|jpe?g|webp)(\?.*)?$', '\1')) || '.webp'
  ELSE NULL
END
WHERE image_url ILIKE '%lovable.app/__l5e/%'
   OR image_url ILIKE '%lovableproject.com/__l5e/%';

-- 2) Por si alguna otra tabla también quedó con URLs de Lovable (no se pueden
--    recuperar automáticamente: se limpian para que la web use su imagen por defecto).
UPDATE public.events          SET image_url = NULL WHERE image_url ILIKE '%lovable%/__l5e/%';
-- gallery_images.image_url es obligatorio, así que no se limpia automáticamente.
-- Revisar a mano (hoy no hay ninguna, pero por si acaso):
-- SELECT id, title, image_url FROM public.gallery_images WHERE image_url ILIKE '%lovable%';
