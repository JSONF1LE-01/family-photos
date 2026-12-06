import "server-only";

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return v;
}

export const env = {
  get databaseUrl() { return need("DATABASE_URL"); },
  get s3Endpoint() { return need("S3_ENDPOINT"); },
  get s3Region() { return process.env.S3_REGION || "auto"; },
  get s3Bucket() { return need("S3_BUCKET"); },
  get s3AccessKeyId() { return need("S3_ACCESS_KEY_ID"); },
  get s3SecretAccessKey() { return need("S3_SECRET_ACCESS_KEY"); },
  get sessionSecret() { return need("SESSION_SECRET"); },
  get adminPassword() { return need("ADMIN_PASSWORD"); },
};
