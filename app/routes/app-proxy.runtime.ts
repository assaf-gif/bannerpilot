import type { LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { buildRuntimeManifest } from "../services/runtime-manifest.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.public.appProxy(request);
  if (!session?.shop) return new Response(JSON.stringify({ version: 0, campaigns: [] }), { status: 404, headers: { "Content-Type": "application/json" } });
  const manifest = await buildRuntimeManifest(session.shop);
  return new Response(JSON.stringify(manifest), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store, max-age=0",
    },
  });
};
