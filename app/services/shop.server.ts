import prisma from "../db.server";

type AdminGraphql = {
  graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

export async function ensureShop(admin: AdminGraphql, shopDomain: string) {
  const existing = await prisma.shop.findUnique({ where: { shopDomain } });
  if (existing) return existing;

  const response = await admin.graphql(`#graphql
    query BannerPilotShopInfo {
      shop {
        id
        name
        myshopifyDomain
        currencyCode
        ianaTimezone
        billingAddress { countryCodeV2 }
      }
    }
  `);
  const json = await response.json() as any;
  const shop = json.data?.shop;
  if (!shop) throw new Error("Unable to load Shopify shop details");

  return prisma.shop.create({
    data: {
      shopifyShopId: shop.id,
      shopDomain,
      name: shop.name,
      country: shop.billingAddress?.countryCodeV2 || "IL",
      locale: "he",
      currency: shop.currencyCode || "ILS",
      timezone: shop.ianaTimezone || "Asia/Jerusalem",
    },
  });
}
