import { Injectable, ServiceUnavailableException } from '@nestjs/common';

@Injectable()
export class ExchangeService {
  async getLatest(base: string, symbols: string[]) {
    const uniq = [...new Set(symbols.map((s) => s.toUpperCase()))].filter(
      (s) => s.length === 3 && s !== base.toUpperCase(),
    );

    const rates: Record<string, number> = {};
    let date = new Date().toISOString().slice(0, 10);
    let amount = 1;

    if (uniq.length === 0) {
      return { amount: 1, base, date, rates: {} };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      for (const sym of uniq) {
        const url = `https://api.frankfurter.app/latest?from=${encodeURIComponent(base)}&to=${encodeURIComponent(sym)}`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          clearTimeout(timeout);
          throw new ServiceUnavailableException(
            'Exchange service returned an error',
          );
        }
        const data = (await res.json()) as {
          amount: number;
          base: string;
          date: string;
          rates: Record<string, number>;
        };
        Object.assign(rates, data.rates);
        date = data.date;
        amount = data.amount;
      }

      clearTimeout(timeout);

      return {
        amount,
        base,
        date,
        rates,
      };
    } catch {
      throw new ServiceUnavailableException(
        'Unable to fetch exchange rates. Try again later.',
      );
    }
  }
}
