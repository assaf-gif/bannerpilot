import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, session, topic } = await authenticate.webhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);
  if (session) await prisma.session.deleteMany({ where: { shop } });
  await prisma.shop.updateMany({ where: { shopDomain: shop }, data: { uninstalledAt: new Date() } });
  return new Response();
};
