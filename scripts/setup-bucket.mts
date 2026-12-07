/**
 * Lets browsers upload straight to the bucket (CORS). Run once per bucket:
 *   npm run setup:bucket -- https://your-site.vercel.app http://localhost:3000
 */
import { PutBucketCorsCommand } from "@aws-sdk/client-s3";
import { bucket, s3 } from "../lib/server/s3";

const origins = process.argv.slice(2);
if (!origins.length) {
  console.error("Pass the site addresses that may upload, e.g. https://photos.example.com http://localhost:3000");
  process.exit(1);
}

await s3().send(new PutBucketCorsCommand({
  Bucket: bucket(),
  CORSConfiguration: {
    // One rule per address: Garage echoes a rule's whole origin list, and browsers only accept a single origin.
    CORSRules: origins.map((o) => ({ AllowedOrigins: [o], AllowedMethods: ["PUT", "GET", "HEAD"], AllowedHeaders: ["*"], MaxAgeSeconds: 3600 })),
  },
}));
console.log(`CORS set on ${bucket()} for: ${origins.join(", ")}`);
