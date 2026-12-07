import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { Request } from 'express';
import { AuthService } from '../auth.service';
import { LoginAuditService } from '../services/login-audit.service';

// Mirrors JwtAuthenticationFilter.attemptAuthentication()
// Handles POST /api/auth/login — validates credentials
@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly authService: AuthService,
    private readonly auditService: LoginAuditService,
  ) {
    super({ usernameField: 'username', passReqToCallback: true });
  }

  async validate(req: Request, username: string, password: string) {
    const ip = (req.ip ?? req.socket?.remoteAddress ?? 'unknown').replace('::ffff:', '');

    // Block immediately if account is locked
    this.auditService.assertNotLocked(username, ip);

    const user = await this.authService.validateUser(username, password);
    if (!user) {
      this.auditService.recordFailure(username, ip);
      throw new UnauthorizedException(
        "Username or password is incorrect.",
      );
    }

    this.auditService.recordSuccess(username, ip);
    return user;
  }
}
