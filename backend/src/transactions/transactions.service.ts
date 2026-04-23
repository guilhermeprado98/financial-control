import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { parse } from 'csv-parse/sync';
import { Category } from '../models/category.model';
import type { CategoryType } from '../models/category.model';
import { Transaction } from '../models/transaction.model';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectModel(Transaction)
    private readonly transactionModel: typeof Transaction,
    @InjectModel(Category)
    private readonly categoryModel: typeof Category,
  ) {}

  async create(userId: number, dto: CreateTransactionDto) {
    await this.ensureCategoryOwned(userId, dto.categoryId);
    const row = await this.transactionModel.create({
      userId,
      categoryId: dto.categoryId,
      amount: dto.amount.toFixed(2),
      occurredAt: dto.occurredAt.slice(0, 10),
      description: dto.description ?? null,
    });
    await row.reload({ include: [Category] });
    return this.serialize(row);
  }

  async findAll(userId: number, query: QueryTransactionsDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where: Record<string, unknown> = { userId };

    if (query.from || query.to) {
      where.occurredAt = {
        ...(query.from ? { [Op.gte]: query.from.slice(0, 10) } : {}),
        ...(query.to ? { [Op.lte]: query.to.slice(0, 10) } : {}),
      };
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }

    const { rows, count } = await this.transactionModel.findAndCountAll({
      where,
      include: [{ model: Category, required: true }],
      order: [
        ['occurredAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit,
      offset: (page - 1) * limit,
    });

    return {
      data: rows.map((t) => this.serialize(t)),
      meta: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit) || 1,
      },
    };
  }

  async findOne(userId: number, id: number) {
    const row = await this.transactionModel.findOne({
      where: { id, userId },
      include: [Category],
    });
    if (!row) {
      throw new NotFoundException('Transaction not found');
    }
    return this.serialize(row);
  }

  async update(userId: number, id: number, dto: UpdateTransactionDto) {
    const row = await this.transactionModel.findOne({
      where: { id, userId },
    });
    if (!row) {
      throw new NotFoundException('Transaction not found');
    }

    let categoryId = row.categoryId;
    if (dto.categoryId !== undefined) {
      await this.ensureCategoryOwned(userId, dto.categoryId);
      categoryId = dto.categoryId;
    }

    await row.update({
      categoryId,
      ...(dto.amount !== undefined
        ? { amount: dto.amount.toFixed(2) }
        : {}),
      ...(dto.occurredAt !== undefined
        ? { occurredAt: dto.occurredAt.slice(0, 10) }
        : {}),
      ...(dto.description !== undefined
        ? { description: dto.description ?? null }
        : {}),
    });
    await row.reload({ include: [Category] });
    return this.serialize(row);
  }

  async remove(userId: number, id: number): Promise<void> {
    const row = await this.transactionModel.findOne({
      where: { id, userId },
    });
    if (!row) {
      throw new NotFoundException('Transaction not found');
    }
    await row.destroy();
  }

  async importCsv(userId: number, buffer: Buffer) {
    let records: Record<string, string>[];
    try {
      const text = buffer.toString('utf8');
      records = parse(text, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Record<string, string>[];
    } catch {
      throw new BadRequestException('Invalid CSV file');
    }

    const created: number[] = [];
    const errors: string[] = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const line = i + 2;
      try {
        const date = row.date ?? row.Date ?? row.DATA;
        const amountRaw = row.amount ?? row.Amount ?? row.VALOR;
        const typeRaw = (row.type ?? row.Type ?? row.TIPO ?? '').toLowerCase();
        const catName = row.category ?? row.Category ?? row.CATEGORIA ?? '';
        const description =
          row.description ?? row.Description ?? row.DESCRICAO ?? '';

        if (!date || !amountRaw || !typeRaw || !catName) {
          throw new Error('Missing required columns (date, amount, type, category)');
        }

        const type: CategoryType =
          typeRaw === 'income' || typeRaw === 'receita'
            ? 'income'
            : typeRaw === 'expense' || typeRaw === 'despesa'
              ? 'expense'
              : (() => {
                  throw new Error('type must be income/expense (or receita/despesa)');
                })();

        const amount = Number(String(amountRaw).replace(',', '.'));
        if (Number.isNaN(amount) || amount <= 0) {
          throw new Error('amount must be a positive number');
        }

        const occurredAt = String(date).slice(0, 10);

        const category = await this.findOrCreateCategory(
          userId,
          catName.trim(),
          type,
        );

        const tx = await this.transactionModel.create({
          userId,
          categoryId: category.id,
          amount: amount.toFixed(2),
          occurredAt,
          description: description ? String(description).trim() : null,
        });
        created.push(tx.id);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Invalid row';
        errors.push(`Line ${line}: ${msg}`);
      }
    }

    return {
      imported: created.length,
      ids: created,
      errors,
    };
  }

  private async findOrCreateCategory(
    userId: number,
    name: string,
    type: CategoryType,
  ): Promise<Category> {
    const existing = await this.categoryModel.findOne({
      where: { userId, name, type },
    });
    if (existing) {
      return existing;
    }
    return this.categoryModel.create({ userId, name, type });
  }

  private async ensureCategoryOwned(
    userId: number,
    categoryId: number,
  ): Promise<Category> {
    const cat = await this.categoryModel.findOne({
      where: { id: categoryId, userId },
    });
    if (!cat) {
      throw new NotFoundException('Category not found');
    }
    return cat;
  }

  private serialize(row: Transaction) {
    const plain = row.get({ plain: true }) as Transaction & {
      category?: Category;
    };
    return {
      id: plain.id,
      userId: plain.userId,
      categoryId: plain.categoryId,
      amount: Number(plain.amount),
      occurredAt: plain.occurredAt,
      description: plain.description,
      category: plain.category
        ? {
            id: plain.category.id,
            name: plain.category.name,
            type: plain.category.type,
          }
        : undefined,
    };
  }
}
