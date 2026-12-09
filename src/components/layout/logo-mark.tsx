import { NEBRAS_LOGO_MARK } from "@/lib/logo";

/**
 * Official Nebras Company Ltd logo
 * (from https://www.nebrasltd.sa/).
 * Wide wordmark for the expanded sidebar, N mark for the collapsed rail.
 */
export function LogoMark({ size = 28, wide = false }: { size?: number; wide?: boolean }) {
  if (wide) {
    return (
      <span
        className="inline-flex items-center gap-2 rounded-md px-2 py-1"
        style={{ backgroundColor: "#ffffff" }}
      >
        <img
          src={NEBRAS_LOGO_MARK}
          alt="Nebras Company Ltd"
          style={{ height: 30, width: 30, objectFit: "contain" }}
        />
        <span style={{ fontWeight: 700, fontSize: 16, color: "#111827" }}>Nebras</span>
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center overflow-hidden rounded-md"
      style={{ width: size + 10, height: size + 10 }}
      title="Nebras Company Ltd"
    >
      <img
        src={NEBRAS_LOGO_MARK}
        alt="Nebras Company Ltd"
        style={{ height: size + 10, width: size + 10, objectFit: "cover" }}
      />
    </span>
  );
}
