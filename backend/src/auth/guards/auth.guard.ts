import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { UsersService } from '../../users/users.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { getRequest } from '../get-request';
import type { JwtPayload } from '../jwt-payload.interface';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // reflector.getAllAndOverride lee la etiqueta pública. Primero la busca en el método (getHandler) y después en la clase (getClass).
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = getRequest(context);
    // En GraphQL una misma petición puede pedir varias queries y el guard se ejecuta
    // en cada una: si ya se comprobó el usuario, no se repite la consulta
    if (request.user) {
      return true;
    }

    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedException('Debes iniciar sesión');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Sesión inválida o expirada');
    }

    // El token solo dice quién es. El rol se lee de la base de datos: si un admin
    // elimina a un empleado o le cambia el rol, vale desde la siguiente petición
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Tu cuenta ya no existe');
    }
    request.user = { sub: user.id, role: user.role };
    return true;
  }

  private extractToken(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
