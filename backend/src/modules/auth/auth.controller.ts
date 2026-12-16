import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import {
  ChangePasswordDto,
  LoginDto,
  RefreshTokenDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { LoginThrottleGuard } from '../../common/guards/login-throttle.guard'
import { AuthService } from './auth.service'

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(LoginThrottleGuard)
  @Post('login')
  login(@Body() body: LoginDto) {
    return this.authService.login(body.nim, body.password)
  }

  @Post('refresh')
  refresh(@Body() body: RefreshTokenDto) {
    return this.authService.refresh(body.refreshToken)
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  changePassword(
    @CurrentUser() user: JwtUser,
    @Body() body: ChangePasswordDto,
  ) {
    return this.authService.changePassword(user.sub, body.password)
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: JwtUser) {
    return user
  }
}
