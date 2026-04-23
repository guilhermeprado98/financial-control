import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { Category } from '../models/category.model';
import { CategoriesService } from './categories.service';

describe('CategoriesService isolation', () => {
  let service: CategoriesService;
  const mockModel = {
    findOne: jest.fn(),
    create: jest.fn(),
    findAll: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: getModelToken(Category),
          useValue: mockModel,
        },
      ],
    }).compile();

    service = moduleRef.get(CategoriesService);
  });

  it('findOne scopes by user id', async () => {
    mockModel.findOne.mockResolvedValue(null);
    await expect(service.findOne(2, 99)).rejects.toBeInstanceOf(NotFoundException);
    expect(mockModel.findOne).toHaveBeenCalledWith({
      where: { id: 99, userId: 2 },
    });
  });
});
