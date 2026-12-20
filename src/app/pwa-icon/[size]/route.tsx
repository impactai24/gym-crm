import { ImageResponse } from "next/og";
import { Dumbbell } from "@/components/app-icon";

/* PNG app icons for phones (Android needs PNGs to install; iPhone uses apple-icon). */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const px = (await params).size === "512" ? 512 : 192;
  return new ImageResponse(<Dumbbell px={px} />, { width: px, height: px, headers: { "Cache-Control": "public, max-age=604800" } });
}
