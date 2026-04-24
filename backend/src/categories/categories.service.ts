import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Category } from '../models/category.model';
import { CreateCategoryDto } from './dto/create-category.dto';
import { QueryCategoriesDto } from './dto/query-categories.dto';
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

  async findAll(userId: number, query: QueryCategoriesDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const { rows, count } = await this.categoryModel.findAndCountAll({
      where: { userId },
      order: [['name', 'ASC']],
      limit,
      offset: (page - 1) * limit,
    });
    return {
      data: rows,
      meta: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit) || 1,
      },
    };
  }

  /** Todas as categorias (id, nome, tipo) para selects em outras telas. */
  async findAllForSelect(
    userId: number,
  ): Promise<Pick<Category, 'id' | 'name' | 'type'>[]> {
    const rows = await this.categoryModel.findAll({
      where: { userId },
      attributes: ['id', 'name', 'type'],
      order: [['name', 'ASC']],
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
    }));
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
