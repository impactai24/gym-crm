"use client";

import { Printer } from "@/components/icons";
import { SECONDARY } from "@/lib/look";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${SECONDARY} h-10`}>
      <Printer size={16} /> Print / PDF
    </button>
  );
}
