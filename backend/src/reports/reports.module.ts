import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Category } from '../models/category.model';
import { Transaction } from '../models/transaction.model';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [SequelizeModule.forFeature([Transaction, Category])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
