import { ExecutionContext, Injectable } from '@nestjs/common';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';

// Limita los intentos de login por IP (la configuración está en AuthModule)
// para que nadie pueda probar contraseñas sin parar.
// ThrottlerGuard solo sabe leer peticiones REST: en GraphQL la petición y la
// respuesta viajan dentro del "context" de Apollo.
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected getRequestResponse(context: ExecutionContext) {
    if (context.getType<GqlContextType>() === 'graphql') {
      const { req, res } = GqlExecutionContext.create(context).getContext<{
        req: Request;
        res: Response;
      }>();
      return { req, res };
    }
    return super.getRequestResponse(context);
  }
}
