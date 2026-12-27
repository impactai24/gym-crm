/** The app icon for next/og ImageResponse: a loaded bar in ink lines on white. Plain boxes, shrunk to 75% so "maskable" cropping keeps it whole. */
export function Dumbbell({ px }: { px: number }) {
  const u = px / 64;
  const box = (x: number, y: number, w: number, h: number) => (
    <div style={{ position: "absolute", left: (8 + x * 0.75) * u, top: (8 + y * 0.75) * u, width: w * 0.75 * u, height: h * 0.75 * u, background: "#f5f8ff", border: `${2.2 * u}px solid #003783`, borderRadius: 2.5 * u }} />
  );
  return (
    <div style={{ width: px, height: px, background: "#f5f8ff", display: "flex", position: "relative" }}>
      <div style={{ position: "absolute", left: 11 * u, top: 30.9 * u, width: 42 * u, height: 2.2 * u, background: "#003783", borderRadius: 1.1 * u }} />
      {box(10, 22, 9.5, 20)}
      {box(44.5, 22, 9.5, 20)}
      {box(17, 14, 10, 36)}
      {box(37, 14, 10, 36)}
    </div>
  );
}
