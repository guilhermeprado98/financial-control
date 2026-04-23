import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { ExchangeModule } from './exchange/exchange.module';
import { Category } from './models/category.model';
import { Transaction } from './models/transaction.model';
import { User } from './models/user.model';
import { ReportsModule } from './reports/reports.module';
import { TransactionsModule } from './transactions/transactions.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        dialect: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<string>('DB_PORT', '5432')),
        username: config.get<string>('DB_USER', 'finance'),
        password: config.get<string>('DB_PASSWORD', 'finance_secret'),
        database: config.get<string>('DB_NAME', 'finance_db'),
        models: [User, Category, Transaction],
        logging: false,
        define: {
          underscored: true,
        },
      }),
    }),
    UsersModule,
    AuthModule,
    CategoriesModule,
    TransactionsModule,
    ReportsModule,
    ExchangeModule,
  ],
})
export class AppModule {}
