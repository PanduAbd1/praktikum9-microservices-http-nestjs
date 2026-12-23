import { Test } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { UserClientService } from './user-client.service';

describe('UserClientService', () => {
  it('should be defined', async () => {
    const module = await Test.createTestingModule({
      providers: [UserClientService, { provide: HttpService, useValue: {} }],
    }).compile();
    expect(module.get(UserClientService)).toBeDefined();
  });
});
