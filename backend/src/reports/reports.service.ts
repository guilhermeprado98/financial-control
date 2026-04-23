import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Category } from '../models/category.model';
import { Transaction } from '../models/transaction.model';

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Transaction)
    private readonly transactionModel: typeof Transaction,
  ) {}

  async summary(
    userId: number,
    from?: string,
    to?: string,
    categoryId?: number,
  ) {
    const where: Record<string, unknown> = { userId };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (from || to) {
      where.occurredAt = {
        ...(from ? { [Op.gte]: from.slice(0, 10) } : {}),
        ...(to ? { [Op.lte]: to.slice(0, 10) } : {}),
      };
    }

    const txs = await this.transactionModel.findAll({
      where,
      include: [{ model: Category, required: true }],
      order: [['occurredAt', 'ASC']],
    });

    let totalIncome = 0;
    let totalExpense = 0;

    const byDay = new Map<
      string,
      { date: string; income: number; expense: number }
    >();

    const categoryTotals = new Map<
      number,
      { categoryId: number; name: string; type: string; total: number }
    >();

    for (const t of txs) {
      const amount = Number(t.amount);
      const cat = t.category!;
      if (cat.type === 'income') {
        totalIncome += amount;
      } else {
        totalExpense += amount;
      }

      const dateKey = String(t.occurredAt).slice(0, 10);
      if (!byDay.has(dateKey)) {
        byDay.set(dateKey, { date: dateKey, income: 0, expense: 0 });
      }
      const day = byDay.get(dateKey)!;
      if (cat.type === 'income') {
        day.income += amount;
      } else {
        day.expense += amount;
      }

      if (!categoryTotals.has(cat.id)) {
        categoryTotals.set(cat.id, {
          categoryId: cat.id,
          name: cat.name,
          type: cat.type,
          total: 0,
        });
      }
      const ctot = categoryTotals.get(cat.id)!;
      ctot.total += amount;
    }

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      series: Array.from(byDay.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
      byCategory: Array.from(categoryTotals.values()),
    };
  }
}
