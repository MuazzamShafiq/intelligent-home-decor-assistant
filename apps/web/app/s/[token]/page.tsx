import type { Metadata } from "next";
import { Suspense } from "react";
import { Notice } from "../../Interface";
import { Viewer } from "../../view/Viewer";

export const metadata: Metadata = {
  title: "Room design · Home Décor Assistant",
  robots: { index: false, follow: false },
};

/**
 * [Share links] A cloud link uses /s/<token>. Supabase checks access on each request.
 * The viewer also rechecks the token while the page is open.
 */
export default function SharedPage({ params }: { params: Promise<{ token: string }> }) {
  // The token is only known per request, so it's read inside a Suspense boundary.
  return (
    <Suspense fallback={<Notice/>}>
      <SharedViewer params={params} />
    </Suspense>
  );
}

// [Web viewer] Read the dynamic token inside Suspense and pass it to the same viewer used by snapshot links.
async function SharedViewer({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <Viewer token={token} />;
}
