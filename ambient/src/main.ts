import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import { loadEnv } from './config/env.js';
import { MongoConnection } from './shared/infrastructure/mongo/mongo.connection.js';
import { createAuthModule } from './modules/auth/auth.module.js';
import { registerAuthRoutes } from './modules/auth/infrastructure/http/auth.routes.js';
import { httpErrorHandler } from './modules/auth/infrastructure/http/http-error-handler.js';

const env = loadEnv();

const mongo = new MongoConnection({ uri: env.mongo.uri, dbName: env.mongo.dbName });
const db = await mongo.connect();

const auth = await createAuthModule(
  {
    jwtSecret: env.jwtSecret,
    jwtExpiresInSeconds: env.jwtExpiresInSeconds,
    google: env.google,
    linkedin: env.linkedin,
  },
  db,
);

const app = Fastify({ logger: true });
await app.register(cookie);
app.setErrorHandler(httpErrorHandler);

// Fechar o servidor também fecha a conexão com o banco
app.addHook('onClose', async () => {
  await mongo.close();
});

await registerAuthRoutes(app, { ...auth, secureCookies: env.isProduction });
await app.listen({ port: env.port, host: '0.0.0.0' });

// Desligamento gracioso (Ctrl+C ou parada do container)
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close();
    process.exit(0);
  });
}