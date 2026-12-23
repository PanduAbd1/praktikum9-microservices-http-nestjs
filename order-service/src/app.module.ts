import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { OrdersController } from './orders/orders.controller';
import { OrdersService } from './orders/orders.service';

@Module({
  imports: [HttpModule.register({ timeout: 5000, baseURL: 'http://localhost:3002' })],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class AppModule {}
