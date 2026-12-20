/** The dumbbell app icon as plain boxes, for next/og ImageResponse (no SVG support there). */
export function Dumbbell({ px }: { px: number }) {
  const u = px / 64; // the 64-unit grid of icon.svg, shrunk to 75% so "maskable" cropping keeps it whole
  const bar = (x: number, y: number, w: number, h: number) => (
    <div style={{ position: "absolute", left: (8 + x * 0.75) * u, top: (8 + y * 0.75) * u, width: w * 0.75 * u, height: h * 0.75 * u, background: "#fff", borderRadius: 2.5 * u }} />
  );
  return (
    <div style={{ width: px, height: px, background: "#0284C7", display: "flex", position: "relative" }}>
      {bar(10, 22, 8, 20)}
      {bar(46, 22, 8, 20)}
      {bar(4, 27, 6, 10)}
      {bar(54, 27, 6, 10)}
      {bar(18, 29, 28, 6)}
    </div>
  );
}
