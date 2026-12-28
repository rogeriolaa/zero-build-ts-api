// src/main.ts — Run directly with: node src/main.ts
import { createApp } from './app.ts';

const port = Number(process.env.PORT ?? 3000);
const server = createApp();

server.listen(port, () => {
  console.log(`zero-build-ts-api listening on http://localhost:${port} (${process.version})`);
});
