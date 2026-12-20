import { ImageResponse } from "next/og";
import { Dumbbell } from "@/components/app-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The iPhone home-screen icon. */
export default function AppleIcon() {
  return new ImageResponse(<Dumbbell px={180} />, size);
}
