import type { AuthenticatedUser } from '../auth/jwt-payload.interface';

// Le dice a TypeScript que las peticiones de Express pueden llevar el usuario
// que dejó el AuthGuard (request.user)
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
