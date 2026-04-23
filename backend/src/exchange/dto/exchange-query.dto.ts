import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

export class ExchangeQueryDto {
  @ApiPropertyOptional({ example: 'BRL', default: 'EUR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  base?: string;

  @ApiPropertyOptional({
    example: 'USD,EUR',
    description: 'Comma-separated ISO currency codes',
  })
  @IsOptional()
  @IsString()
  symbols?: string;
}
