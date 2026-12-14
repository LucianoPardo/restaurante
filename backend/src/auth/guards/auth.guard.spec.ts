import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { UsersService } from '../../users/users.service';
import { Role } from '../../users/role.enum';
import { AuthGuard } from './auth.guard';

// Una petición REST de mentira con la cabecera Authorization indicada
function httpContext(request: Partial<Request>): ExecutionContext {
  return {
    getType: () => 'http',
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

function requestWithToken(token?: string): Partial<Request> {
  return {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  };
}

describe('AuthGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() };
  const jwtService = { verifyAsync: jest.fn() };
  const usersService = { findById: jest.fn() };
  const guard = new AuthGuard(
    jwtService as unknown as JwtService,
    reflector as unknown as Reflector,
    usersService as unknown as UsersService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    reflector.getAllAndOverride.mockReturnValue(false); // ruta protegida
  });

  it('deja pasar las rutas @Public() sin token', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);

    await expect(
      guard.canActivate(httpContext(requestWithToken())),
    ).resolves.toBe(true);
  });

  it('pide iniciar sesión si no hay token', async () => {
    await expect(
      guard.canActivate(httpContext(requestWithToken())),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rechaza un token inválido', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('jwt malformed'));

    await expect(
      guard.canActivate(httpContext(requestWithToken('falso'))),
    ).rejects.toThrow('Sesión inválida o expirada');
  });

  it('toma el rol de la base de datos, no del token', async () => {
    // Token antiguo que todavía dice "admin", pero en la base ya es empleado
    jwtService.verifyAsync.mockResolvedValue({ sub: 5, role: Role.Admin });
    usersService.findById.mockResolvedValue({ id: 5, role: Role.Empleado });
    const request = requestWithToken('token-valido');

    await guard.canActivate(httpContext(request));

    expect(request.user).toEqual({ sub: 5, role: Role.Empleado });
  });

  it('rechaza el token de un usuario eliminado', async () => {
    jwtService.verifyAsync.mockResolvedValue({ sub: 5 });
    usersService.findById.mockResolvedValue(null);

    await expect(
      guard.canActivate(httpContext(requestWithToken('token-valido'))),
    ).rejects.toThrow('Tu cuenta ya no existe');
  });
});
