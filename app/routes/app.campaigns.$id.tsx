import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Form, redirect, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { ensureShop } from "../services/shop.server";
import { syncRuntimeManifestToShopify } from "../services/runtime-manifest.server";
import prisma from "../db.server";
import { localDateTimeToUtc, utcToLocalInput } from "../services/timezone.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShop(admin, session.shop);
  const campaign = await prisma.campaign.findFirst({
    where: { id: params.id, shopId: shop.id },
    include: { assets: true, eventOccurrence: { include: { template: true } } },
  });
  if (!campaign) throw new Response("Campaign not found", { status: 404 });
  return {
    campaign,
    timezone: shop.timezone,
    defaultStart: campaign.startAt
      ? utcToLocalInput(campaign.startAt, shop.timezone)
      : campaign.eventOccurrence ? utcToLocalInput(campaign.eventOccurrence.recommendedCampaignStart, shop.timezone) : "",
    defaultEnd: campaign.endAt
      ? utcToLocalInput(campaign.endAt, shop.timezone)
      : campaign.eventOccurrence ? utcToLocalInput(campaign.eventOccurrence.recommendedCampaignEnd, shop.timezone) : "",
  };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShop(admin, session.shop);
  const form = await request.formData();
  const intent = String(form.get("intent") || "schedule");

  if (intent === "schedule") {
    const startAt = localDateTimeToUtc(String(form.get("startAt")), shop.timezone);
    const endAt = localDateTimeToUtc(String(form.get("endAt")), shop.timezone);
    if (!(startAt < endAt)) throw new Response("Invalid schedule", { status: 400 });
    await prisma.campaign.updateMany({
      where: { id: params.id, shopId: shop.id },
      data: { status: "SCHEDULED", startAt, endAt, approvedAt: new Date() },
    });
    await syncRuntimeManifestToShopify(admin, session.shop);
  }

  if (intent === "cancel") {
    await prisma.campaign.updateMany({ where: { id: params.id, shopId: shop.id }, data: { status: "CANCELLED" } });
    await syncRuntimeManifestToShopify(admin, session.shop);
  }

  return redirect(`/app/campaigns/${params.id}`);
};

export default function CampaignReview() {
  const { campaign, timezone, defaultStart, defaultEnd } = useLoaderData<typeof loader>();
  const desktop = campaign.assets.find((a) => a.type === "DESKTOP_BACKGROUND");
  const mobile = campaign.assets.find((a) => a.type === "MOBILE_BACKGROUND");

  return (
    <s-page heading={campaign.name}>
      <s-section heading="Preview">
        <div dir="rtl" style={{ position: "relative", borderRadius: 16, overflow: "hidden", minHeight: 360, background: "#111" }}>
          {desktop?.shopifyCdnUrl ? <img src={desktop.shopifyCdnUrl} alt="Desktop preview" style={{ width: "100%", height: 420, objectFit: "cover", display: "block" }} /> : null}
          <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${campaign.overlay})` }} />
          <div style={{ position: "absolute", right: "7%", top: "50%", transform: "translateY(-50%)", color: campaign.textColor, maxWidth: "40%", textAlign: "right" }}>
            <h2 style={{ fontSize: 42, margin: 0 }}>{campaign.headline}</h2>
            <p style={{ fontSize: 20 }}>{campaign.subheadline}</p>
            <span style={{ display: "inline-block", padding: "12px 20px", borderRadius: 999, background: "white", color: "black" }}>{campaign.ctaLabel}</span>
          </div>
        </div>
        {mobile?.shopifyCdnUrl ? <p><a href={mobile.shopifyCdnUrl} target="_blank" rel="noreferrer">פתח גרסת Mobile</a></p> : null}
      </s-section>

      <s-section heading="תזמון">
        <Form method="post">
          <div style={{ display: "grid", gap: 12, maxWidth: 520 }}>
            <s-paragraph>אזור זמן: {timezone}</s-paragraph>
            <label>מתחיל<input type="datetime-local" name="startAt" defaultValue={defaultStart} required /></label>
            <label>מסתיים<input type="datetime-local" name="endAt" defaultValue={defaultEnd} required /></label>
            <button type="submit" name="intent" value="schedule">אשר ותזמן</button>
          </div>
        </Form>
      </s-section>
    </s-page>
  );
}
