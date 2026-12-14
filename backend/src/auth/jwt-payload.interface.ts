import { Role } from '../users/role.enum';

// Lo que va dentro del token: solo quién es el usuario
export interface JwtPayload {
  sub: number;
}

// Lo que el AuthGuard deja en request.user y lo que devuelve @CurrentUser().
// El rol NO sale del token: se lee de la base de datos en cada petición,
// así un cambio de rol o un empleado eliminado se aplica al instante.
export interface AuthenticatedUser {
  sub: number;
  role: Role;
}
