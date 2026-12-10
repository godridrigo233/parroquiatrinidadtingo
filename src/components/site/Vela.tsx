/**
 * Vela dibujada con CSS. Encendida, la llama "titila" con una animación de
 * transform/opacity (compuesta en GPU, no gasta batería). Respeta
 * prefers-reduced-motion (ver styles.css, clases vela-*).
 */
export function Vela({ encendida, size = "lg", recienEncendida = false }: { encendida: boolean; size?: "sm" | "lg"; recienEncendida?: boolean }) {
  const big = size === "lg";
  return (
    <div
      className={`relative flex flex-col items-center justify-end ${big ? "h-44 w-24" : "h-14 w-7"}`}
      role="img"
      aria-label={encendida ? "Vela encendida" : "Vela apagada"}
    >
      {/* Resplandor */}
      <div
        className={`absolute rounded-full bg-gold/40 blur-2xl transition-opacity duration-1000 ${big ? "top-0 h-24 w-24" : "-top-1 h-8 w-8"} ${
          encendida ? "opacity-100 vela-glow" : "opacity-0"
        }`}
        aria-hidden
      />
      {/* Llama */}
      <div className={`relative ${big ? "h-14 w-7 -mb-1" : "h-5 w-2.5 -mb-px"}`} aria-hidden>
        {encendida && (
          <div className={`absolute inset-0 origin-bottom vela-llama ${recienEncendida ? "vela-ignite" : ""}`}>
            <div className="absolute inset-0 rounded-[50%_50%_45%_45%/65%_65%_35%_35%] bg-[radial-gradient(ellipse_at_50%_80%,#fff7d6_0%,#ffd166_35%,#f59e0b_65%,rgba(234,88,12,0)_100%)]" />
            <div className="absolute left-1/2 bottom-[8%] h-[38%] w-[38%] -translate-x-1/2 rounded-full bg-[#7dd3fc]/50 blur-[2px]" />
          </div>
        )}
      </div>
      {/* Mecha */}
      <div className={`${big ? "h-3 w-[3px]" : "h-1 w-px"} rounded-full ${encendida ? "bg-neutral-800" : "bg-neutral-500"}`} aria-hidden />
      {/* Cera */}
      <div
        className={`relative rounded-t-md rounded-b-sm bg-gradient-to-r from-[#efe6d2] via-[#fffaf0] to-[#e6dbc3] shadow-[inset_0_-6px_12px_rgba(0,0,0,0.08)] ${
          big ? "h-24 w-12" : "h-7 w-4"
        }`}
        aria-hidden
      >
        {big && <div className="absolute -top-1 left-2 h-4 w-2 rounded-b-full bg-[#fffaf0]" />}
      </div>
      {/* Platito */}
      <div className={`rounded-full bg-gradient-to-b from-gold to-[#8a6a2b] ${big ? "h-2.5 w-20" : "h-1 w-6"}`} aria-hidden />
    </div>
  );
}
