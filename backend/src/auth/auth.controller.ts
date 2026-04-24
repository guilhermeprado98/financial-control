import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({
    summary: 'Create account',
    description: 'Returns access_token (API), refresh_token (renewal) and user.',
  })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto.email, dto.password);
  }

  @Post('login')
  @ApiOperation({
    summary: 'Login and obtain JWTs',
    description: 'Returns access_token (API), refresh_token (renewal) and user.',
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Post('token')
  @ApiOperation({
    summary: 'Issue tokens with email and password',
    description:
      'Same validation as login: returns a new access_token and refresh_token at any time.',
  })
  token(@Body() dto: LoginDto) {
    return this.authService.issueTokensWithCredentials(dto.email, dto.password);
  }

  @Post('refresh')
  @ApiOperation({
    summary: 'Renew tokens',
    description:
      'Send refresh_token from login/register/token. Returns a new access_token and refresh_token (rotation).',
  })
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refresh_token);
  }
}
