import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { User } from './user.model';
import { Category } from './category.model';

@Table({ tableName: 'transactions', underscored: true })
export class Transaction extends Model {
  @Column({
    primaryKey: true,
    autoIncrement: true,
    type: DataType.INTEGER,
  })
  declare id: number;

  @ForeignKey(() => User)
  @Column({ type: DataType.INTEGER })
  declare userId: number;

  @BelongsTo(() => User)
  declare user: User;

  @ForeignKey(() => Category)
  @Column({ type: DataType.INTEGER })
  declare categoryId: number;

  @BelongsTo(() => Category)
  declare category: Category;

  @Column({ type: DataType.DECIMAL(14, 2) })
  declare amount: string;

  @Column({ type: DataType.DATEONLY })
  declare occurredAt: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare description: string | null;
}
