import { getDb, runMigrations } from '../../infrastructure/index.js';
import { createApp } from './app.js';

runMigrations(getDb());

const port = Number(process.env.PORT ?? 3000);
const app = createApp();

app.listen(port, () => {
  console.log(`PulseLedger HTTP server listening on port ${port}`);
});

