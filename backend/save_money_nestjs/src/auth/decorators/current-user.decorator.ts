import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Extracts the authenticated user from the request object,
 * populated by JwtStrategy.validate() after a valid Bearer token.
 *
 * Usage in a controller:
 *   @Get('profile')
 *   @UseGuards(JwtAuthGuard)
 *   getProfile(@CurrentUser() user: RequestUser) { ... }
 */
export interface RequestUser {
  userId: number;
  username: string;
  isAdmin: boolean;
  roles: string[];
}

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): RequestUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
