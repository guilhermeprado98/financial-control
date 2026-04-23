import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Category } from '../models/category.model';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category)
    private readonly categoryModel: typeof Category,
  ) {}

  async create(userId: number, dto: CreateCategoryDto): Promise<Category> {
    try {
      return await this.categoryModel.create({
        userId,
        name: dto.name.trim(),
        type: dto.type,
      });
    } catch (err: unknown) {
      if (this.isUniqueViolation(err)) {
        throw new ConflictException(
          'A category with this name and type already exists',
        );
      }
      throw err;
    }
  }

  async findAll(userId: number): Promise<Category[]> {
    return this.categoryModel.findAll({
      where: { userId },
      order: [['name', 'ASC']],
    });
  }

  async findOne(userId: number, id: number): Promise<Category> {
    const row = await this.categoryModel.findOne({
      where: { id, userId },
    });
    if (!row) {
      throw new NotFoundException('Category not found');
    }
    return row;
  }

  async update(
    userId: number,
    id: number,
    dto: UpdateCategoryDto,
  ): Promise<Category> {
    const row = await this.findOne(userId, id);
    try {
      await row.update({
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.type !== undefined ? { type: dto.type } : {}),
      });
      return row.reload();
    } catch (err: unknown) {
      if (this.isUniqueViolation(err)) {
        throw new ConflictException(
          'A category with this name and type already exists',
        );
      }
      throw err;
    }
  }

  async remove(userId: number, id: number): Promise<void> {
    const row = await this.findOne(userId, id);
    await row.destroy();
  }

  private isUniqueViolation(err: unknown): boolean {
    return Boolean(
      err &&
        typeof err === 'object' &&
        'name' in err &&
        (err as { name?: string }).name === 'SequelizeUniqueConstraintError',
    );
  }
}
