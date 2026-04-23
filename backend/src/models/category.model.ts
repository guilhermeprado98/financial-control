import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { User } from './user.model';

export type CategoryType = 'income' | 'expense';

@Table({ tableName: 'categories', underscored: true })
export class Category extends Model {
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

  @Column({ type: DataType.STRING(120) })
  declare name: string;

  @Column({ type: DataType.STRING(20) })
  declare type: CategoryType;
}
