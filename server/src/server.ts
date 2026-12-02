import 'dotenv/config';
import { env } from './config/env';
import app from './app';

app.listen(env.PORT, () => {
  console.log(`[SEIMS Server] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  console.log(`[SEIMS Server] Health check available at http://localhost:${env.PORT}/api/health`);
});
