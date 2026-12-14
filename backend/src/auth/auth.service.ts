import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import type { JwtPayload } from './jwt-payload.interface';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);
    const passwordOk =
      user && (await bcrypt.compare(loginDto.password, user.password));

    if (!user || !passwordOk) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }

    // El rol no va en el token: el AuthGuard lo lee de la base de datos en cada petición
    const payload: JwtPayload = { sub: user.id };
    return {
      access_token: this.jwtService.sign(payload),
      user: { id: user.id, name: user.name, role: user.role },
    };
  }
}
