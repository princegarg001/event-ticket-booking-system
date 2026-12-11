import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { GetProfile } from '../application/get-profile.use-case';
import { LoginUser, type LoginResult } from '../application/login-user.use-case';
import { RegisterUser } from '../application/register-user.use-case';
import { type UserView } from '../domain/user';
import { type AuthenticatedUser, CurrentUser } from './current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { Public } from './public.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUser,
    private readonly loginUser: LoginUser,
    private readonly getProfile: GetProfile,
  ) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto): Promise<UserView> {
    return this.registerUser.execute(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto): Promise<LoginResult> {
    return this.loginUser.execute(dto);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser): Promise<UserView> {
    return this.getProfile.execute(user.id);
  }
}
