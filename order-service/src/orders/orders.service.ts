import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError, AxiosResponse } from 'axios';
import { CreateOrderDto } from './create-order.dto';
import { httpCall, toHttpException } from '../common/http/http-call';

interface ProductData {
  id: number;
  name: string;
  price: number;
  stock: number;
}
type Wrapped = { data: ProductData };

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  private readonly orders: object[] = [];

  constructor(private readonly httpService: HttpService) {}

  findAll() {
    return this.orders;
  }

  async create({ productId, quantity }: CreateOrderDto) {
    // 1. Ambil produk dan validasi stok
    const product = await this.call(productId, `GET /products/${productId}`, 3, () =>
      firstValueFrom(this.httpService.get<Wrapped>(`/products/${productId}`)),
    );
    if (product.stock < quantity) {
      throw new BadRequestException(`Stok tidak mencukupi. Tersedia: ${product.stock}`);
    }

    // 2. Kurangi stok. Hanya 1 percobaan agar stok tidak terpotong dua kali
    await this.call(productId, `PATCH /products/${productId}/stock`, 1, () =>
      firstValueFrom(this.httpService.patch<Wrapped>(`/products/${productId}/stock`, { quantity })),
    );

    const order = {
      id: this.orders.length + 1,
      productId,
      productName: product.name,
      quantity,
      total: product.price * quantity,
      createdAt: new Date(),
    };
    this.orders.push(order);
    return order;
  }

  private async call(
    productId: number,
    label: string,
    attempts: number,
    request: () => Promise<AxiosResponse<Wrapped>>,
  ): Promise<ProductData> {
    try {
      const response = await httpCall(this.logger, label, request, attempts);
      return response.data.data;
    } catch (error) {
      const err = error as AxiosError<{ message: string }>;
      if (err.response?.status === 404) {
        throw new NotFoundException(`Produk dengan ID ${productId} tidak ditemukan`);
      }
      if (err.response?.status === 400) {
        throw new BadRequestException(err.response.data.message);
      }
      throw toHttpException(error, 'Product Service');
    }
  }
}
