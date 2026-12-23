function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export function loadEnv() {
  const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000';

  return {
    port: Number(process.env.PORT ?? 3000),
    isProduction: process.env.NODE_ENV === 'production',
    jwtSecret: required('JWT_SECRET'),
    jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS ?? 3600),
    google: {
      clientID: required('GOOGLE_CLIENT_ID'),
      clientSecret: required('GOOGLE_CLIENT_SECRET'),
      redirectUri: `${baseUrl}/auth/google/callback`,
    },
    linkedin: {
      clientID: required('LINKEDIN_CLIENT_ID'),
      clientSecret: required('LINKEDIN_CLIENT_SECRET'),
      redirectUri: `${baseUrl}/auth/linkedin/callback`,
    },
    mongo: {
      uri: required('MONGODB_URI'),
      dbName: required('MONGODB_DB_NAME'),
    },
  };
}