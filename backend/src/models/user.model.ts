import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'users', underscored: true })
export class User extends Model {
  @Column({
    primaryKey: true,
    autoIncrement: true,
    type: DataType.INTEGER,
  })
  declare id: number;

  @Column({ type: DataType.STRING(255), unique: true })
  declare email: string;

  @Column({ type: DataType.STRING(255) })
  declare passwordHash: string;
}
