/** The loaded-bar app icon as plain boxes, for next/og ImageResponse (no SVG support there). */
export function Dumbbell({ px }: { px: number }) {
  const u = px / 64; // the 64-unit grid of icon.svg, shrunk to 75% so "maskable" cropping keeps it whole
  const bar = (x: number, y: number, w: number, h: number, background: string) => (
    <div style={{ position: "absolute", left: (8 + x * 0.75) * u, top: (8 + y * 0.75) * u, width: w * 0.75 * u, height: h * 0.75 * u, background, borderRadius: 1.5 * u }} />
  );
  return (
    <div style={{ width: px, height: px, background: "#1B3FAB", display: "flex", position: "relative" }}>
      {bar(5, 29.5, 54, 5, "#DCE2EC")}
      {bar(17, 14, 8, 36, "#D13A2C")}
      {bar(39, 14, 8, 36, "#D13A2C")}
      {bar(9, 20, 7, 24, "#F2B91D")}
      {bar(48, 20, 7, 24, "#F2B91D")}
    </div>
  );
}
