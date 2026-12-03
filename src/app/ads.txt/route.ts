import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function normalizePublisherId(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("ca-") ? trimmed.slice(3) : trimmed;
}

export async function GET() {
  const rawClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "";
  const publisherId = normalizePublisherId(rawClientId);

  const body = publisherId
    ? `google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`
    : `# Configure NEXT_PUBLIC_ADSENSE_CLIENT_ID to declare your Google AdSense seller ID.\n# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
