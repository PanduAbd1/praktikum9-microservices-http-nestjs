import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Konfigurasi Validation Pipe Global
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    }),
  );

  // Simulasi respons lambat untuk menguji timeout (aktif hanya jika DELAY_MS diisi)
  const delay = Number(process.env.DELAY_MS ?? 0);
  if (delay > 0) {
    app.use((_req: unknown, _res: unknown, next: () => void) => setTimeout(next, delay));
  }

  await app.listen(3001);
  console.log('User Service running on http://localhost:3001');
}
bootstrap();