import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// Amplify Hosting's SSR compute runs on Lambda: the filesystem is
// read-only and ephemeral, so uploaded photos can't be written to disk
// (as the original prototype/localStorage version and the first Next.js
// rebuild both did). They're written to S3 instead and served via the
// bucket's public URL (or a CloudFront distribution in front of it).

let client: S3Client | undefined;

function getClient(): S3Client {
  if (!client) {
    client = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });
  }
  return client;
}

function getBucket(): string {
  const bucket = process.env.S3_UPLOADS_BUCKET;
  if (!bucket) {
    throw new Error(
      "S3_UPLOADS_BUCKET is not set. Create an S3 bucket for uploaded photos and set " +
        "S3_UPLOADS_BUCKET (and optionally S3_PUBLIC_URL_BASE) in Amplify Hosting > Environment variables."
    );
  }
  return bucket;
}

export async function uploadPublicFile(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  const bucket = getBucket();
  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      // Requires the bucket policy to allow public reads on this prefix
      // (or front the bucket with CloudFront and drop this ACL — see README).
      ACL: "public-read",
    })
  );
  const base = process.env.S3_PUBLIC_URL_BASE || `https://${bucket}.s3.${process.env.AWS_REGION || "us-east-1"}.amazonaws.com`;
  return `${base}/${key}`;
}
