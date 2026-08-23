export type BannerPromptInput = {
  brandName: string;
  category: string;
  style: string;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  eventName: string;
  visualDirection?: string | null;
  device: "desktop" | "mobile";
  copyAlignment?: "right" | "left" | "center";
};

export function buildBannerPrompt(input: BannerPromptInput) {
  const isDesktop = input.device === "desktop";
  const format = isDesktop
    ? "wide landscape ecommerce homepage hero composition"
    : "portrait-oriented mobile ecommerce hero composition";
  const textSpace = input.copyAlignment === "left"
    ? "Keep the left 35 to 45 percent visually calm for HTML marketing copy."
    : input.copyAlignment === "center"
      ? "Keep a calm central area for HTML marketing copy."
      : "Keep the right 35 to 45 percent visually calm for Hebrew RTL HTML marketing copy.";

  return [
    `Create a premium commercial visual for ${input.brandName}.`,
    `Store category: ${input.category}.`,
    `Campaign event: ${input.eventName}.`,
    `Brand style: ${input.style}.`,
    input.primaryColor ? `Primary brand color reference: ${input.primaryColor}.` : "",
    input.secondaryColor ? `Secondary brand color reference: ${input.secondaryColor}.` : "",
    input.visualDirection ? `Creative direction: ${input.visualDirection}.` : "",
    `Format: ${format}.`,
    textSpace,
    "The image is a background visual only.",
    "Do not render words, letters, prices, logos, watermarks, UI, buttons, or fake typography inside the image.",
    "Use polished ecommerce advertising photography and a clear visual hierarchy.",
    "Avoid clutter in the copy area and keep the main subject inside the safe area for responsive cropping.",
  ].filter(Boolean).join("\n");
}
