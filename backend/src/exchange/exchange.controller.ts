import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ExchangeQueryDto } from './dto/exchange-query.dto';
import { ExchangeService } from './exchange.service';

@ApiTags('exchange')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('exchange')
export class ExchangeController {
  constructor(private readonly exchangeService: ExchangeService) {}

  @Get('rates')
  @ApiOperation({
    summary: 'Latest FX rates (Frankfurter public API)',
    description: 'Uses ISO 4217 codes. Example: base=BRL&symbols=USD,EUR',
  })
  rates(
    @CurrentUser() _user: AuthUser,
    @Query() query: ExchangeQueryDto,
  ) {
    const base = (query.base ?? 'EUR').toUpperCase();
    const raw = query.symbols ?? 'USD,EUR,BRL';
    const symbols = raw
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    return this.exchangeService.getLatest(base, symbols);
  }
}
