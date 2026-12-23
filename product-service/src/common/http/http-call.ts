import { HttpException, HttpStatus, Logger } from '@nestjs/common';
import { AxiosError, AxiosResponse } from 'axios';

const TIMEOUT_CODES = ['ECONNABORTED', 'ETIMEDOUT'];

/** Menjalankan HTTP call dengan logging dan retry sederhana untuk koneksi gagal/timeout. */
export async function httpCall<T>(
  logger: Logger,
  label: string,
  request: () => Promise<AxiosResponse<T>>,
  attempts = 3,
): Promise<AxiosResponse<T>> {
  for (let attempt = 1; ; attempt++) {
    const start = Date.now();
    logger.log(`REQUEST ${label} (percobaan ${attempt}/${attempts})`);
    try {
      const response = await request();
      logger.log(`RESPONSE ${label} -> ${response.status} (${Date.now() - start} ms)`);
      return response;
    } catch (error) {
      const err = error as AxiosError;
      logger.warn(`GAGAL ${label} -> ${err.response?.status ?? err.code} (${Date.now() - start} ms)`);
      // Jika server sudah merespons (404, 400, 500) tidak perlu diulang
      if (err.response || attempt >= attempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }
}

/** Menerjemahkan error Axios menjadi status HTTP yang sesuai. */
export function toHttpException(error: unknown, service: string): HttpException {
  const err = error as AxiosError;
  if (err.code === 'ECONNREFUSED') {
    return new HttpException(`${service} sedang tidak tersedia`, HttpStatus.SERVICE_UNAVAILABLE);
  }
  if (err.code && TIMEOUT_CODES.includes(err.code)) {
    return new HttpException(`${service} timeout`, HttpStatus.GATEWAY_TIMEOUT);
  }
  return new HttpException(`Gagal berkomunikasi dengan ${service}`, HttpStatus.BAD_GATEWAY);
}
