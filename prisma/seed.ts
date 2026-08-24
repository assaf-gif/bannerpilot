import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function upsertEvent(data: {
  slug: string; country: string; name: string; nameHe: string; eventType: string; categories: string[];
  promptContext: string; defaultHeadlineHe: string; defaultSubheadlineHe: string;
  year: number; eventStart: Date; eventEnd: Date; campaignStart: Date; campaignEnd: Date;
}) {
  const template = await prisma.eventTemplate.upsert({
    where: { slug: data.slug },
    create: {
      slug: data.slug, country: data.country, name: data.name, nameHe: data.nameHe,
      eventType: data.eventType, categories: data.categories, promptContext: data.promptContext,
      defaultHeadlineHe: data.defaultHeadlineHe, defaultSubheadlineHe: data.defaultSubheadlineHe,
    },
    update: {
      country: data.country, name: data.name, nameHe: data.nameHe, eventType: data.eventType,
      categories: data.categories, promptContext: data.promptContext,
      defaultHeadlineHe: data.defaultHeadlineHe, defaultSubheadlineHe: data.defaultSubheadlineHe,
    },
  });
  await prisma.eventOccurrence.upsert({
    where: { templateId_year: { templateId: template.id, year: data.year } },
    create: {
      templateId: template.id, year: data.year, eventStart: data.eventStart, eventEnd: data.eventEnd,
      recommendedCampaignStart: data.campaignStart, recommendedCampaignEnd: data.campaignEnd,
    },
    update: {
      eventStart: data.eventStart, eventEnd: data.eventEnd,
      recommendedCampaignStart: data.campaignStart, recommendedCampaignEnd: data.campaignEnd,
    },
  });
}

const all = ["GENERAL_ECOMMERCE"];

async function main() {
  await upsertEvent({
    slug: "back-to-school-il", country: "IL", name: "Back to School", nameHe: "חזרה לבית הספר",
    eventType: "SEASONAL", categories: ["KIDS", "FASHION", "FURNITURE", "ELECTRONICS", "GENERAL_ECOMMERCE"],
    promptContext: "Fresh start, organized home, optimistic end-of-summer mood. Adapt the scene to the store category.",
    defaultHeadlineHe: "חוזרים לשגרה בסטייל", defaultSubheadlineHe: "מתחדשים לקראת שנת הלימודים",
    year: 2026, eventStart: new Date("2026-09-01T00:00:00+03:00"), eventEnd: new Date("2026-09-01T23:59:59+03:00"),
    campaignStart: new Date("2026-08-10T08:00:00+03:00"), campaignEnd: new Date("2026-09-01T23:59:00+03:00"),
  });
  await upsertEvent({
    slug: "rosh-hashanah-il", country: "IL", name: "Rosh Hashanah", nameHe: "ראש השנה",
    eventType: "HOLIDAY", categories: ["FASHION", "KIDS", "HOME", "FURNITURE", "BEAUTY", "JEWELRY", "FOOD", "GENERAL_ECOMMERCE"],
    promptContext: "Elegant Israeli new-year atmosphere, warm festive light, subtle apples, honey or pomegranate only when appropriate to the brand.",
    defaultHeadlineHe: "שנה חדשה מתחילה כאן", defaultSubheadlineHe: "מתחדשים לקראת החג",
    year: 2026, eventStart: new Date("2026-09-11T18:00:00+03:00"), eventEnd: new Date("2026-09-13T20:00:00+03:00"),
    campaignStart: new Date("2026-08-30T08:00:00+03:00"), campaignEnd: new Date("2026-09-13T23:59:00+03:00"),
  });
  await upsertEvent({
    slug: "sukkot-il", country: "IL", name: "Sukkot", nameHe: "סוכות",
    eventType: "HOLIDAY", categories: ["HOME", "FURNITURE", "FASHION", "KIDS", "FOOD", "GENERAL_ECOMMERCE"],
    promptContext: "Bright autumn holiday atmosphere with natural textures and subtle seasonal references, premium ecommerce advertising style.",
    defaultHeadlineHe: "מתחדשים לחג", defaultSubheadlineHe: "סוכות הוא זמן מצוין לרענן ולהתחדש",
    year: 2026, eventStart: new Date("2026-09-25T18:00:00+03:00"), eventEnd: new Date("2026-10-02T20:00:00+03:00"),
    campaignStart: new Date("2026-09-14T08:00:00+03:00"), campaignEnd: new Date("2026-10-02T23:59:00+03:00"),
  });
  await upsertEvent({
    slug: "black-friday-global", country: "GLOBAL", name: "Black Friday", nameHe: "Black Friday",
    eventType: "SALE_DAY", categories: all,
    promptContext: "High-impact premium sale campaign, dark sophisticated commercial lighting, energetic but uncluttered composition, no text in image.",
    defaultHeadlineHe: "Black Friday התחיל", defaultSubheadlineHe: "ההזדמנות שחיכיתם לה כבר כאן",
    year: 2026, eventStart: new Date("2026-11-27T00:00:00Z"), eventEnd: new Date("2026-11-27T23:59:59Z"),
    campaignStart: new Date("2026-11-20T08:00:00Z"), campaignEnd: new Date("2026-11-28T23:59:00Z"),
  });
  await upsertEvent({
    slug: "cyber-monday-global", country: "GLOBAL", name: "Cyber Monday", nameHe: "Cyber Monday",
    eventType: "SALE_DAY", categories: all,
    promptContext: "Modern digital shopping campaign, premium technology-inspired ecommerce visual, clean composition, energetic lighting, no text in image.",
    defaultHeadlineHe: "Cyber Monday כאן", defaultSubheadlineHe: "עוד הזדמנות להתחדש במחירים מיוחדים",
    year: 2026, eventStart: new Date("2026-11-30T00:00:00Z"), eventEnd: new Date("2026-11-30T23:59:59Z"),
    campaignStart: new Date("2026-11-29T08:00:00Z"), campaignEnd: new Date("2026-11-30T23:59:00Z"),
  });
  await upsertEvent({
    slug: "hanukkah-il", country: "IL", name: "Hanukkah", nameHe: "חנוכה",
    eventType: "HOLIDAY", categories: ["FASHION", "KIDS", "HOME", "FURNITURE", "BEAUTY", "JEWELRY", "FOOD", "GENERAL_ECOMMERCE"],
    promptContext: "Warm premium Festival of Lights atmosphere, subtle candle glow and seasonal cues adapted to the store category, contemporary ecommerce photography, no text in image.",
    defaultHeadlineHe: "מאירים את החג", defaultSubheadlineHe: "מתחדשים בחנוכה עם בחירות שעושות אור",
    year: 2026, eventStart: new Date("2026-12-04T16:30:00+02:00"), eventEnd: new Date("2026-12-12T18:00:00+02:00"),
    campaignStart: new Date("2026-11-24T08:00:00+02:00"), campaignEnd: new Date("2026-12-12T23:59:00+02:00"),
  });
  await upsertEvent({
    slug: "end-of-year-global", country: "GLOBAL", name: "End of Year", nameHe: "סוף שנה",
    eventType: "SEASONAL", categories: all,
    promptContext: "Polished end-of-year ecommerce campaign, celebratory but premium, subtle sparkle and festive atmosphere, clean commercial composition, no text in image.",
    defaultHeadlineHe: "מסיימים את השנה בסטייל", defaultSubheadlineHe: "הזדמנות אחרונה להתחדש לפני השנה החדשה",
    year: 2026, eventStart: new Date("2026-12-31T00:00:00Z"), eventEnd: new Date("2026-12-31T23:59:59Z"),
    campaignStart: new Date("2026-12-20T08:00:00Z"), campaignEnd: new Date("2026-12-31T23:59:00Z"),
  });
}

main().finally(() => prisma.$disconnect());
