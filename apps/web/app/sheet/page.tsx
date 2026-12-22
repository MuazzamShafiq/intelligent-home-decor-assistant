import type { Metadata } from "next";
import { Suspense } from "react";
import { Notice } from "../Interface";
import { SheetView } from "./SheetView";

export const metadata: Metadata = {
  title: "Carpenter sheet · Home Décor Assistant",
  robots: { index: false, follow: false },
};

/** [Carpenter sheet] Show a loading notice while the client reads /sheet?t=<token> or /sheet#<snapshot>. */
export default function SheetPage() {
  return (
    <Suspense fallback={<Notice/>}>
      <SheetView />
    </Suspense>
  );
}
