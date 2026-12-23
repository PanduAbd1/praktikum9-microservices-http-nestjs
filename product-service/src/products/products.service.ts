import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { UserClientService } from '../user-client/user-client.service';
import { plainToInstance } from 'class-transformer';
export interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  stock: number;
  description?: string;
  createdBy: number;
  createdAt: Date;
}
@Injectable()
export class ProductsService {
  private products: Product[] = [
    {
      id: 1,
      name: 'Laptop',
      slug: 'laptop',
      price: 15000000,
      stock: 10,
      description: 'Laptop gaming',
      createdBy: 1,
      createdAt: new Date(),
    },
  ];
  private nextId = 2;
  constructor(private readonly userClientService: UserClientService) { }
  async findAll() {
    return Promise.all(this.products.map((p) => this.withCreator(p)));
  }

  async findOne(id: number) {
    return this.withCreator(this.getProduct(id));
  }

  // Menggabungkan data produk dengan detail user dari User Service
  private async withCreator(product: Product) {
    const detail = await this.userClientService.getUserDetail(product.createdBy);
    return { ...this.toResponse(product), ...detail };
  }

  private getProduct(id: number): Product {
    const product = this.products.find((p) => p.id === id);
    if (!product) {
      throw new NotFoundException(`Produk dengan ID ${id} tidak ditemukan`);
    }
    return product;
  }

  private toResponse(product: Product): ProductResponseDto {
    return plainToInstance(ProductResponseDto, product, { excludeExtraneousValues: true });
  }

  reduceStock(id: number, quantity: number): ProductResponseDto {
    const product = this.getProduct(id);
    if (product.stock < quantity) {
      throw new BadRequestException(`Stok tidak mencukupi. Tersedia: ${product.stock}`);
    }
    product.stock -= quantity;
    return this.toResponse(product);
  }

  async create(createProductDto: CreateProductDto): Promise<ProductResponseDto> {
    // Validasi user via User Service
    const userExists = await this.userClientService.validateUserExists(
      createProductDto.createdBy,
    );
    if (!userExists) {
      throw new BadRequestException(
        `User dengan ID ${createProductDto.createdBy} tidak ditemukan`,
      );
    }
    const product: Product = {
      id: this.nextId++,
      ...createProductDto,
      createdAt: new Date(),
    };
    this.products.push(product);
    return plainToInstance(ProductResponseDto, product, { excludeExtraneousValues: true });
  }
  async update(id: number, updateProductDto: UpdateProductDto): Promise<ProductResponseDto> {
    const index = this.products.findIndex(p => p.id === id);
    if (index === -1) {
      throw new NotFoundException(`Produk dengan ID ${id} tidak ditemukan`);
    }
    this.products[index] = { ...this.products[index], ...updateProductDto };
    return plainToInstance(ProductResponseDto, this.products[index], {
      excludeExtraneousValues: true
    });
  }
  async remove(id: number): Promise<void> {
    const index = this.products.findIndex(p => p.id === id);
    if (index === -1) {
      throw new NotFoundException(`Produk dengan ID ${id} tidak ditemukan`);
    }
    this.products.splice(index, 1);
  }
}