export const dynamic = "force-dynamic";
export const GET = () => Response.json({ version: process.env.NEXT_PUBLIC_BUILD }, { headers: { "Cache-Control": "no-store" } });
