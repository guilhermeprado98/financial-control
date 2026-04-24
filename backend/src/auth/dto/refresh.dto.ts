import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class RefreshDto {
  @ApiProperty({
    description: 'JWT refresh emitido em login, register ou POST /auth/token',
  })
  @IsString()
  @MinLength(10)
  refresh_token: string;
}
