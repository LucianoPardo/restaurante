import { BadRequestException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './entities/user.entity';
import { Role } from './role.enum';
import { UsersService } from './users.service';

const CURRENT_PASSWORD = 'clave-actual';

describe('UsersService', () => {
  let service: UsersService;
  let client: User;
  const repo = {
    findOneBy: jest.fn(),
    create: jest.fn((data: Partial<User>) => data),
    save: jest.fn((user: User) => Promise.resolve(user)),
    remove: jest.fn(),
  };

  beforeAll(async () => {
    // Coste 4 en vez de 10: en los tests no hace falta que sea lento
    client = {
      id: 1,
      name: 'Ana',
      lastName: 'Pérez',
      email: 'ana@example.com',
      password: await bcrypt.hash(CURRENT_PASSWORD, 4),
      direccion: null,
      telefono: null,
      role: Role.Cliente,
    };
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: repo },
        { provide: ConfigService, useValue: { get: () => undefined } },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  it('no permite registrar un email que ya existe', async () => {
    repo.findOneBy.mockResolvedValue({ ...client });

    await expect(
      service.create({
        name: 'Otra',
        lastName: 'Persona',
        email: client.email,
        password: '123456',
      }),
    ).rejects.toThrow(ConflictException);
  });

  describe('updateProfile', () => {
    it('cambia el nombre sin pedir la contraseña actual', async () => {
      repo.findOneBy.mockResolvedValue({ ...client });

      const updated = await service.updateProfile(client.id, { name: 'Anita' });

      expect(updated.name).toBe('Anita');
    });

    it('pide la contraseña actual para cambiar el email', async () => {
      repo.findOneBy.mockResolvedValue({ ...client });

      await expect(
        service.updateProfile(client.id, { email: 'nuevo@example.com' }),
      ).rejects.toThrow(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('rechaza una contraseña actual incorrecta', async () => {
      repo.findOneBy.mockResolvedValue({ ...client });

      await expect(
        service.updateProfile(client.id, {
          password: 'nueva-clave',
          currentPassword: 'no-es-esta',
        }),
      ).rejects.toThrow('La contraseña actual no es correcta');
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('cambia la contraseña (cifrada) si la actual es correcta', async () => {
      repo.findOneBy.mockResolvedValue({ ...client });

      const updated = await service.updateProfile(client.id, {
        password: 'nueva-clave',
        currentPassword: CURRENT_PASSWORD,
      });

      expect(await bcrypt.compare('nueva-clave', updated.password)).toBe(true);
      expect(updated).not.toHaveProperty('currentPassword');
    });
  });

  describe('empleados', () => {
    const ADMIN_ID = 2;

    it('un admin no puede quitarse su propio rol', async () => {
      repo.findOneBy.mockResolvedValue({
        ...client,
        id: ADMIN_ID,
        role: Role.Admin,
      });

      await expect(
        service.updateEmployee(ADMIN_ID, { role: Role.Empleado }, ADMIN_ID),
      ).rejects.toThrow(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('un admin no puede eliminar su propia cuenta', async () => {
      await expect(service.removeEmployee(ADMIN_ID, ADMIN_ID)).rejects.toThrow(
        BadRequestException,
      );
      expect(repo.remove).not.toHaveBeenCalled();
    });
  });
});
