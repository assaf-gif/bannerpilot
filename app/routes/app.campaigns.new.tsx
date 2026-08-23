import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Form, redirect, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { ensureShop } from "../services/shop.server";
import { buildBannerPrompt } from "../services/prompt-builder.server";
import { generateBannerImage } from "../services/openai-image.server";
import { uploadImageToShopify } from "../services/shopify-files.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShop(admin, session.shop);
  const brand = await prisma.brandProfile.findUnique({ where: { shopId: shop.id } });
  const url = new URL(request.url);
  const selectedEventId = url.searchParams.get("event");
  const events = await prisma.eventOccurrence.findMany({
    where: { template: { country: { in: [shop.country, "GLOBAL"] }, isActive: true } },
    include: { template: true },
    orderBy: { recommendedCampaignStart: "asc" },
  });
  return { shop, brand, events, selectedEventId };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShop(admin, session.shop);
  const brand = await prisma.brandProfile.findUnique({ where: { shopId: shop.id } });
  if (!brand) return redirect("/app/onboarding");

  const form = await request.formData();
  const eventOccurrenceId = String(form.get("eventOccurrenceId") || "");
  const occurrence = await prisma.eventOccurrence.findUnique({ where: { id: eventOccurrenceId }, include: { template: true } });
  if (!occurrence) throw new Response("Event not found", { status: 404 });

  const headline = String(form.get("headline") || occurrence.template.defaultHeadlineHe || occurrence.template.nameHe || occurrence.template.name);
  const subheadline = String(form.get("subheadline") || occurrence.template.defaultSubheadlineHe || "");
  const ctaLabel = String(form.get("ctaLabel") || "לכל המוצרים");
  const ctaUrl = String(form.get("ctaUrl") || "/collections/all");
  const alignment = String(form.get("alignment") || "RIGHT") as "RIGHT" | "LEFT" | "CENTER";

  const basePrompt = {
    brandName: brand.brandName,
    category: brand.categoryPrimary,
    style: brand.style,
    primaryColor: brand.primaryColor,
    secondaryColor: brand.secondaryColor,
    eventName: occurrence.template.nameHe || occurrence.template.name,
    visualDirection: occurrence.template.promptContext,
    copyAlignment: alignment.toLowerCase() as "right" | "left" | "center",
  };

  const [desktopGenerated, mobileGenerated] = await Promise.all([
    generateBannerImage(buildBannerPrompt({ ...basePrompt, device: "desktop" }), "desktop"),
    generateBannerImage(buildBannerPrompt({ ...basePrompt, device: "mobile" }), "mobile"),
  ]);

  const [desktop, mobile] = await Promise.all([
    uploadImageToShopify(admin, desktopGenerated.bytes, desktopGenerated.filename, desktopGenerated.mimeType, `${occurrence.template.name} desktop banner`),
    uploadImageToShopify(admin, mobileGenerated.bytes, mobileGenerated.filename, mobileGenerated.mimeType, `${occurrence.template.name} mobile banner`),
  ]);

  const campaign = await prisma.campaign.create({
    data: {
      shopId: shop.id,
      eventOccurrenceId: occurrence.id,
      name: `${occurrence.template.nameHe || occurrence.template.name} ${occurrence.year}`,
      status: "READY_FOR_REVIEW",
      headline,
      subheadline,
      ctaLabel,
      ctaUrl,
      textColor: brand.textColor || "#FFFFFF",
      alignment,
      overlay: 0.24,
      assets: {
        create: [
          {
            type: "DESKTOP_BACKGROUND",
            source: "AI",
            status: "READY",
            provider: "OPENAI",
            model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
            shopifyFileId: desktop.id,
            shopifyCdnUrl: desktop.url,
            width: 1536,
            height: 1024,
          },
          {
            type: "MOBILE_BACKGROUND",
            source: "AI",
            status: "READY",
            provider: "OPENAI",
            model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
            shopifyFileId: mobile.id,
            shopifyCdnUrl: mobile.url,
            width: 1024,
            height: 1536,
          },
        ],
      },
    },
  });

  return redirect(`/app/campaigns/${campaign.id}`);
};

export default function NewCampaign() {
  const { brand, events, selectedEventId } = useLoaderData<typeof loader>();
  if (!brand) {
    return (
      <s-page heading="קמפיין חדש">
        <s-section><s-paragraph>לפני יצירת באנר יש להגדיר את המותג.</s-paragraph><s-button href="/app/onboarding">להגדרת המותג</s-button></s-section>
      </s-page>
    );
  }
  const selected = events.find((e) => e.id === selectedEventId) || events[0];
  return (
    <s-page heading="יצירת קמפיין חדש">
      <s-section heading="GPT Image 2 ייצור את הוויזואל">
        <Form method="post">
          <div style={{ display: "grid", gap: 14, maxWidth: 760 }}>
            <label>אירוע
              <select name="eventOccurrenceId" defaultValue={selected?.id}>
                {events.map((event) => <option key={event.id} value={event.id}>{event.template.nameHe || event.template.name}</option>)}
              </select>
            </label>
            <label>כותרת<input name="headline" defaultValue={selected?.template.defaultHeadlineHe || selected?.template.nameHe || ""} /></label>
            <label>תת כותרת<input name="subheadline" defaultValue={selected?.template.defaultSubheadlineHe || ""} /></label>
            <label>טקסט כפתור<input name="ctaLabel" defaultValue="לכל המוצרים" /></label>
            <label>קישור CTA<input name="ctaUrl" defaultValue="/collections/all" /></label>
            <label>יישור
              <select name="alignment" defaultValue="RIGHT"><option value="RIGHT">ימין</option><option value="CENTER">מרכז</option><option value="LEFT">שמאל</option></select>
            </label>
            <button type="submit">צור Desktop + Mobile עם GPT Image 2</button>
          </div>
        </Form>
      </s-section>
    </s-page>
  );
}
