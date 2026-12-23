import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { httpCall, toHttpException } from '../common/http/http-call';

export interface UserData {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface UserDetail {
  creator: UserData | null;
  creatorSource: 'user-service' | 'cache' | 'not-found' | 'unavailable';
}

@Injectable()
export class UserClientService {
  private readonly logger = new Logger(UserClientService.name);
  private readonly cache = new Map<number, UserData>();

  constructor(private readonly httpService: HttpService) {}

  /** Dipakai saat membuat produk: wajib tervalidasi, tanpa fallback cache. */
  async findUserById(userId: number, attempts = 3, timeout = 5000): Promise<UserData | null> {
    try {
      const response = await httpCall(
        this.logger,
        `GET /users/${userId}`,
        // User Service membungkus hasil dengan { statusCode, message, data }
        () => firstValueFrom(this.httpService.get<{ data: UserData }>(`/users/${userId}`, { timeout })),
        attempts,
      );
      const user = response.data.data;
      this.cache.set(userId, user);
      return user;
    } catch (error) {
      if ((error as AxiosError).response?.status === 404) {
        this.logger.warn(`User dengan ID ${userId} tidak ditemukan`);
        this.cache.delete(userId);
        return null;
      }
      throw toHttpException(error, 'User Service');
    }
  }

  /** Dipakai saat menampilkan produk: jika User Service bermasalah, pakai cache. */
  async getUserDetail(userId: number): Promise<UserDetail> {
    try {
      const creator = await this.findUserById(userId, 1, 2000);
      return { creator, creatorSource: creator ? 'user-service' : 'not-found' };
    } catch {
      const cached = this.cache.get(userId);
      this.logger.warn(`Fallback detail user ${userId}: ${cached ? 'cache' : 'tidak tersedia'}`);
      return cached
        ? { creator: cached, creatorSource: 'cache' }
        : { creator: null, creatorSource: 'unavailable' };
    }
  }

  async validateUserExists(userId: number): Promise<boolean> {
    return (await this.findUserById(userId)) !== null;
  }

  async isHealthy(): Promise<boolean> {
    try {
      await firstValueFrom(this.httpService.get('/', { timeout: 2000 }));
      return true;
    } catch {
      return false;
    }
  }
}
