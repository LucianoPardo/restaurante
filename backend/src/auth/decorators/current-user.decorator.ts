import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { getRequest } from '../get-request';
import type { AuthenticatedUser } from '../jwt-payload.interface';

// Funciona igual en controllers (REST) y en resolvers (GraphQL).
// En las rutas que no son @Public() siempre hay usuario: lo garantiza el AuthGuard.
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): AuthenticatedUser | undefined => {
    return getRequest(ctx).user;
  },
);
