import prisma from "../db.server";

type AdminGraphql = {
  graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

export type RuntimeCampaign = {
  id: string;
  startAt: string;
  endAt: string;
  desktopImage: string;
  mobileImage: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  ctaUrl: string;
  textColor: string;
  alignment: string;
  overlay: number;
};

export type RuntimeManifest = {
  version: number;
  generatedAt: string;
  campaigns: RuntimeCampaign[];
};

export async function buildRuntimeManifest(shopDomain: string): Promise<RuntimeManifest> {
  const shop = await prisma.shop.findUnique({ where: { shopDomain } });
  if (!shop) return { version: 0, generatedAt: new Date().toISOString(), campaigns: [] };

  const campaigns = await prisma.campaign.findMany({
    where: {
      shopId: shop.id,
      status: { in: ["SCHEDULED", "LIVE"] },
      startAt: { not: null },
      endAt: { not: null },
    },
    include: { assets: true },
    orderBy: { startAt: "asc" },
  });

  const version = campaigns.reduce((max, campaign) => Math.max(max, campaign.updatedAt.getTime()), 0);

  return {
    version,
    generatedAt: new Date().toISOString(),
    campaigns: campaigns.flatMap((campaign) => {
      const desktop = campaign.assets.find((a) => a.type === "DESKTOP_BACKGROUND" && a.status === "READY");
      const mobile = campaign.assets.find((a) => a.type === "MOBILE_BACKGROUND" && a.status === "READY");
      if (!desktop?.shopifyCdnUrl || !mobile?.shopifyCdnUrl || !campaign.startAt || !campaign.endAt) return [];
      return [{
        id: campaign.id,
        startAt: campaign.startAt.toISOString(),
        endAt: campaign.endAt.toISOString(),
        desktopImage: desktop.shopifyCdnUrl,
        mobileImage: mobile.shopifyCdnUrl,
        headline: campaign.headline,
        subheadline: campaign.subheadline || "",
        ctaLabel: campaign.ctaLabel || "",
        ctaUrl: campaign.ctaUrl || "",
        textColor: campaign.textColor,
        alignment: campaign.alignment.toLowerCase(),
        overlay: campaign.overlay,
      }];
    }),
  };
}

export async function syncRuntimeManifestToShopify(admin: AdminGraphql, shopDomain: string) {
  const manifest = await buildRuntimeManifest(shopDomain);

  const appResponse = await admin.graphql(`#graphql
    query BannerPilotCurrentAppInstallation {
      currentAppInstallation { id }
    }
  `);
  const appJson = await appResponse.json() as any;
  const ownerId = appJson.data?.currentAppInstallation?.id;
  if (!ownerId) throw new Error("Unable to resolve current app installation");

  const response = await admin.graphql(`#graphql
    mutation BannerPilotSetRuntime($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        metafields { id namespace key type }
        userErrors { field message }
      }
    }
  `, {
    variables: {
      metafields: [{
        ownerId,
        namespace: "bannerpilot",
        key: "runtime",
        type: "json",
        value: JSON.stringify(manifest),
      }],
    },
  });
  const json = await response.json() as any;
  const errors = json.data?.metafieldsSet?.userErrors || [];
  if (errors.length) throw new Error(errors.map((e: any) => e.message).join(", "));

  return manifest;
}
