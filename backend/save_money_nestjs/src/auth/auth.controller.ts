import { Controller, Post, Get, Body, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiOperation, ApiBody, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser, RequestUser } from './decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { UserResponseDto } from '../users/dto/user-response.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @ApiOperation({ summary: 'Login', description: 'Authenticates with username/password and returns a signed JWT Bearer token.' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: 'Login successful — returns token, user id, username and a message.', schema: { example: { token: 'eyJ...', id: 1, username: 'vega178', message: 'Hey vega178 you just signed in successfully' } } })
  @ApiResponse({ status: 401, description: 'Invalid credentials.' })
  @ApiResponse({ status: 429, description: 'Too many login attempts — try again later.' })
  @Throttle({ default: { limit: 10, ttl: 60_000 } }) // max 10 login attempts per minute per IP
  @UseGuards(AuthGuard('local'))
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Request() req, @Body() _dto: LoginDto) {
    return this.authService.login(req.user);
  }

  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Get current user', description: 'Returns the profile of the currently authenticated user based on the Bearer token.' })
  @ApiResponse({ status: 200, description: 'Current user profile.', type: UserResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or invalid JWT.' })
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() currentUser: RequestUser): Promise<UserResponseDto> {
    const user = await this.usersService.findById(currentUser.userId);
    return new UserResponseDto(user);
  }
}

