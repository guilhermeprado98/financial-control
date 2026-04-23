import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { User } from '../models/user.model';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<
    Pick<UsersService, 'create' | 'findByEmail' | 'findById'>
  >;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync'>>;

  beforeEach(() => {
    usersService = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      findById: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('jwt-token'),
    };
    service = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
    );
  });

  it('register rejects duplicate email', async () => {
    usersService.findByEmail.mockResolvedValue({ id: 1 } as User);
    await expect(
      service.register('dup@example.com', 'password12'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('login rejects unknown user', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    await expect(
      service.login('none@example.com', 'password12'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('login rejects wrong password', async () => {
    usersService.findByEmail.mockResolvedValue({
      id: 1,
      email: 'a@b.com',
      passwordHash: '$2b$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    } as User);
    await expect(
      service.login('a@b.com', 'wrong-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
