type AdminGraphql = {
  graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

export type UploadedShopifyImage = {
  id: string;
  url: string;
};

export async function uploadImageToShopify(
  admin: AdminGraphql,
  bytes: Buffer,
  filename: string,
  mimeType: string,
  alt: string,
): Promise<UploadedShopifyImage> {
  const stagedResponse = await admin.graphql(`#graphql
    mutation BannerPilotStagedUpload($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets {
          url
          resourceUrl
          parameters { name value }
        }
        userErrors { field message }
      }
    }
  `, {
    variables: {
      input: [{ filename, mimeType, resource: "IMAGE", httpMethod: "POST" }],
    },
  });
  const stagedJson = await stagedResponse.json() as any;
  const stagedErrors = stagedJson.data?.stagedUploadsCreate?.userErrors || [];
  if (stagedErrors.length) throw new Error(stagedErrors.map((e: any) => e.message).join(", "));

  const target = stagedJson.data?.stagedUploadsCreate?.stagedTargets?.[0];
  if (!target) throw new Error("Shopify did not return a staged upload target");

  const form = new FormData();
  for (const parameter of target.parameters) form.append(parameter.name, parameter.value);
  form.append("file", new Blob([new Uint8Array(bytes)], { type: mimeType }), filename);

  const uploadResponse = await fetch(target.url, { method: "POST", body: form });
  if (!uploadResponse.ok) throw new Error(`Staged upload failed: ${uploadResponse.status}`);

  const fileResponse = await admin.graphql(`#graphql
    mutation BannerPilotFileCreate($files: [FileCreateInput!]!) {
      fileCreate(files: $files) {
        files {
          id
          fileStatus
          ... on MediaImage { image { url } }
        }
        userErrors { field message }
      }
    }
  `, {
    variables: {
      files: [{ originalSource: target.resourceUrl, contentType: "IMAGE", alt }],
    },
  });
  const fileJson = await fileResponse.json() as any;
  const fileErrors = fileJson.data?.fileCreate?.userErrors || [];
  if (fileErrors.length) throw new Error(fileErrors.map((e: any) => e.message).join(", "));

  const file = fileJson.data?.fileCreate?.files?.[0];
  if (!file?.id) throw new Error("Shopify fileCreate returned no file");

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const nodeResponse = await admin.graphql(`#graphql
      query BannerPilotFileStatus($id: ID!) {
        node(id: $id) {
          ... on MediaImage {
            id
            fileStatus
            image { url }
          }
        }
      }
    `, { variables: { id: file.id } });
    const nodeJson = await nodeResponse.json() as any;
    const node = nodeJson.data?.node;
    if (node?.fileStatus === "READY" && node.image?.url) {
      return { id: node.id, url: node.image.url };
    }
    if (node?.fileStatus === "FAILED") throw new Error("Shopify failed to process the uploaded image");
    await new Promise((resolve) => setTimeout(resolve, 750));
  }

  throw new Error("Timed out waiting for Shopify image processing");
}
