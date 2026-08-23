type Device = "desktop" | "mobile";

type OpenAIImageGenerationResponse = {
  data?: Array<{ b64_json?: string; url?: string }>;
  usage?: Record<string, unknown>;
  error?: { message?: string };
};

export type GeneratedImage = {
  bytes: Buffer;
  mimeType: "image/png";
  filename: string;
  size: "1536x1024" | "1024x1536";
  usage?: Record<string, unknown>;
};

export async function generateBannerImage(prompt: string, device: Device): Promise<GeneratedImage> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is missing");

  const model = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2";
  const quality = process.env.OPENAI_IMAGE_QUALITY || "medium";
  const size = device === "desktop" ? "1536x1024" : "1024x1536";

  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt,
      n: 1,
      size,
      quality,
      output_format: "png",
    }),
  });

  const requestId = response.headers.get("x-request-id");
  const json = await response.json() as OpenAIImageGenerationResponse;
  if (!response.ok) {
    throw new Error(`OpenAI image generation failed${requestId ? ` (${requestId})` : ""}: ${json.error?.message || response.statusText}`);
  }

  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error("OpenAI returned no image data");

  return {
    bytes: Buffer.from(b64, "base64"),
    mimeType: "image/png",
    filename: `bannerpilot-${device}-${Date.now()}.png`,
    size,
    usage: json.usage,
  };
}
