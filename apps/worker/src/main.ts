import { startWorker } from './index';

async function bootstrap() {
  const app = await startWorker();

  const keepAlive = setInterval(() => undefined, 60_000);

  await new Promise<void>((resolve) => {
    const shutdown = async () => {
      clearInterval(keepAlive);
      await app.close();
      resolve();
    };

    process.once('SIGTERM', () => void shutdown());
    process.once('SIGINT', () => void shutdown());
  });
}
void bootstrap();
