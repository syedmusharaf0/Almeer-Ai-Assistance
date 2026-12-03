import { ALMEER_LOGO_DARK_TEXT } from "@/lib/logo";

/**
 * Official AlMeer Saudi Technical Services Co. logo
 * (from https://www.almeer-saudi.com/).
 * Wide version for the expanded sidebar, gear mark for the collapsed rail.
 */
export function LogoMark({ size = 28, wide = false }: { size?: number; wide?: boolean }) {
  if (wide) {
    return (
      <span
        className="inline-flex items-center rounded-md px-2 py-1"
        style={{ backgroundColor: "#ffffff" }}
      >
        <img
          src={ALMEER_LOGO_DARK_TEXT}
          alt="AlMeer Saudi Technical Services Co."
          style={{ height: 30, width: "auto", maxWidth: 190, objectFit: "contain" }}
        />
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center overflow-hidden rounded-md"
      style={{ backgroundColor: "#ffffff", width: size + 10, height: size + 10 }}
      title="AlMeer Saudi Technical Services Co."
    >
      <img
        src={ALMEER_LOGO_DARK_TEXT}
        alt="AlMeer Saudi Technical Services Co."
        style={{
          height: size,
          width: "auto",
          maxWidth: "none",
          objectFit: "cover",
          objectPosition: "left center",
        }}
      />
    </span>
  );
}
