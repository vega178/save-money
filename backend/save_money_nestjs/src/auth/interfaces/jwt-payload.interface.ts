// Mirrors the claims structure built in JwtAuthenticationFilter.successfulAuthentication()
export interface JwtPayload {
  sub: string;           // username
  userId: number;        // user primary key (for ownership checks)
  isAdmin: boolean;
  authorities: string[]; // e.g. ['ROLE_USER', 'ROLE_ADMIN']
  iat?: number;
  exp?: number;
}
