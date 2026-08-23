import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { ensureShop } from "../services/shop.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShop(admin, session.shop);
  const events = await prisma.eventOccurrence.findMany({
    where: {
      template: { country: { in: [shop.country, "GLOBAL"] }, isActive: true },
      recommendedCampaignEnd: { gte: new Date() },
    },
    include: { template: true },
    orderBy: { recommendedCampaignStart: "asc" },
    take: 6,
  });
  const live = await prisma.campaign.findFirst({ where: { shopId: shop.id, status: "LIVE" }, include: { eventOccurrence: { include: { template: true } } } });
  return { shop, events, live };
};

export default function Dashboard() {
  const { shop, events, live } = useLoaderData<typeof loader>();
  return (
    <s-page heading={`BannerPilot - ${shop.name || shop.shopDomain}`}>
      <s-section heading="הבאנר שלך, מנוהל לפי לוח השנה">
        <s-paragraph>בחר אירוע קרוב, צור ויזואל עם GPT Image 2 ותזמן אותו לעלייה אוטומטית.</s-paragraph>
        <s-button href="/app/campaigns/new" variant="primary">צור קמפיין</s-button>
      </s-section>

      {live ? (
        <s-section heading="קמפיין פעיל">
          <s-paragraph>{live.name}</s-paragraph>
        </s-section>
      ) : null}

      <s-section heading="אירועים קרובים">
        <s-stack direction="block" gap="base">
          {events.map((event) => (
            <s-box key={event.id} padding="base" borderWidth="base" borderRadius="base">
              <s-heading>{event.template.nameHe || event.template.name}</s-heading>
              <s-paragraph>
                קמפיין מומלץ: {new Date(event.recommendedCampaignStart).toLocaleDateString("he-IL")} עד {new Date(event.recommendedCampaignEnd).toLocaleDateString("he-IL")}
              </s-paragraph>
              <s-button href={`/app/campaigns/new?event=${event.id}`}>צור באנר</s-button>
            </s-box>
          ))}
        </s-stack>
      </s-section>
    </s-page>
  );
}
