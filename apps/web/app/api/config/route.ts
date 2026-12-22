// [Cloud sync] Mobile pairing reads this public configuration. A missing Supabase URL or public key leaves
// cloud support off.
export function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Response.json({ viewer: 1, cloud: url && key ? { url, key } : null });
}
