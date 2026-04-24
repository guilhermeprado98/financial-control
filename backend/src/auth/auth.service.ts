import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(email: string, password: string) {
    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.usersService.create(email, passwordHash);
    return this.issueTokenPair(user.id, user.email);
  }

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.issueTokenPair(user.id, user.email);
  }

  /** Mesma regra do login: emite access + refresh com e-mail e senha. */
  async issueTokensWithCredentials(email: string, password: string) {
    return this.login(email, password);
  }

  async refresh(refreshToken: string) {
    const secret = this.config.get<string>('JWT_SECRET') ?? 'dev-secret-change-me';
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: number;
        email: string;
        typ?: string;
      }>(refreshToken, { secret });

      if (payload.typ !== 'refresh') {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const user = await this.usersService.findById(payload.sub);
      if (!user || user.email !== payload.email) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      return this.issueTokenPair(user.id, user.email);
    } catch (e) {
      if (e instanceof UnauthorizedException) {
        throw e;
      }
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  private async issueTokenPair(userId: number, email: string) {
    const accessExpires =
      this.config.get<string>('JWT_ACCESS_EXPIRES') ?? '15m';
    const refreshExpires =
      this.config.get<string>('JWT_REFRESH_EXPIRES') ?? '30d';

    const accessOpts: JwtSignOptions = {
      expiresIn: accessExpires as JwtSignOptions['expiresIn'],
    };
    const refreshOpts: JwtSignOptions = {
      expiresIn: refreshExpires as JwtSignOptions['expiresIn'],
    };

    const access_token = await this.jwtService.signAsync(
      { sub: userId, email },
      accessOpts,
    );
    const refresh_token = await this.jwtService.signAsync(
      { sub: userId, email, typ: 'refresh' },
      refreshOpts,
    );

    return {
      access_token,
      refresh_token,
      user: { id: userId, email },
    };
  }
}
