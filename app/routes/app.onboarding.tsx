import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Form, redirect, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { ensureShop } from "../services/shop.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShop(admin, session.shop);
  const brand = await prisma.brandProfile.findUnique({ where: { shopId: shop.id } });
  const apiKey = process.env.SHOPIFY_API_KEY || "";
  const themeEditorUrl = `https://${session.shop}/admin/themes/current/editor?template=index&addAppBlockId=${apiKey}/bannerpilot-hero&target=newAppsSection`;
  return { shop, brand, themeEditorUrl };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await ensureShop(admin, session.shop);
  const form = await request.formData();

  await prisma.brandProfile.upsert({
    where: { shopId: shop.id },
    create: {
      shopId: shop.id,
      brandName: String(form.get("brandName") || shop.name || ""),
      primaryColor: String(form.get("primaryColor") || "#111111"),
      secondaryColor: String(form.get("secondaryColor") || "#F5F5F5"),
      textColor: String(form.get("textColor") || "#FFFFFF"),
      style: String(form.get("style") || "PREMIUM"),
      tone: String(form.get("tone") || "WARM"),
      categoryPrimary: String(form.get("categoryPrimary") || "GENERAL_ECOMMERCE"),
    },
    update: {
      brandName: String(form.get("brandName") || shop.name || ""),
      primaryColor: String(form.get("primaryColor") || "#111111"),
      secondaryColor: String(form.get("secondaryColor") || "#F5F5F5"),
      textColor: String(form.get("textColor") || "#FFFFFF"),
      style: String(form.get("style") || "PREMIUM"),
      tone: String(form.get("tone") || "WARM"),
      categoryPrimary: String(form.get("categoryPrimary") || "GENERAL_ECOMMERCE"),
    },
  });

  await prisma.shop.update({ where: { id: shop.id }, data: { onboardingStatus: "BRAND_SAVED" } });
  return redirect("/app");
};

export default function Onboarding() {
  const { shop, brand, themeEditorUrl } = useLoaderData<typeof loader>();
  return (
    <s-page heading="הגדרת BannerPilot">
      <s-section heading="1. פרופיל המותג">
        <Form method="post">
          <div style={{ display: "grid", gap: 16, maxWidth: 680 }}>
            <label>שם המותג<input name="brandName" defaultValue={brand?.brandName || shop.name || ""} /></label>
            <label>קטגוריה
              <select name="categoryPrimary" defaultValue={brand?.categoryPrimary || "GENERAL_ECOMMERCE"}>
                <option value="FASHION">אופנה</option>
                <option value="KIDS">ילדים</option>
                <option value="HOME">בית</option>
                <option value="FURNITURE">ריהוט</option>
                <option value="BEAUTY">ביוטי</option>
                <option value="JEWELRY">תכשיטים</option>
                <option value="ELECTRONICS">אלקטרוניקה</option>
                <option value="GENERAL_ECOMMERCE">איקומרס כללי</option>
              </select>
            </label>
            <label>סגנון
              <select name="style" defaultValue={brand?.style || "PREMIUM"}>
                <option value="PREMIUM">Premium</option>
                <option value="MINIMAL">Minimal</option>
                <option value="BOLD">Bold</option>
                <option value="PLAYFUL">Playful</option>
                <option value="LUXURY">Luxury</option>
                <option value="CLEAN">Clean</option>
              </select>
            </label>
            <label>צבע ראשי<input name="primaryColor" type="color" defaultValue={brand?.primaryColor || "#111111"} /></label>
            <label>צבע משני<input name="secondaryColor" type="color" defaultValue={brand?.secondaryColor || "#f5f5f5"} /></label>
            <label>צבע טקסט<input name="textColor" type="color" defaultValue={brand?.textColor || "#ffffff"} /></label>
            <input type="hidden" name="tone" value="WARM" />
            <button type="submit">שמור פרופיל</button>
          </div>
        </Form>
      </s-section>
      <s-section heading="2. חיבור הבאנר לעמוד הבית">
        <s-paragraph>הוסף פעם אחת את BannerPilot Hero לעמוד הבית. לאחר מכן הקמפיינים יתחלפו מתוך האפליקציה.</s-paragraph>
        <s-button href={themeEditorUrl} target="_top" variant="primary">פתח Theme Editor והוסף BannerPilot Hero</s-button>
      </s-section>
    </s-page>
  );
}
