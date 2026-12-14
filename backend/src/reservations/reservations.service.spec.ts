import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Reservation } from './entities/reservation.entity';
import {
  MAX_ACTIVE_RESERVATIONS,
  ReservationsService,
} from './reservations.service';

// Fecha a N días de hoy, en el mismo formato que usa el service ("AAAA-MM-DD")
function daysFromToday(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('en-CA');
}

const CLIENT_ID = 7;

describe('ReservationsService', () => {
  let service: ReservationsService;
  const repo = {
    countBy: jest.fn(),
    findOneBy: jest.fn(),
    create: jest.fn((data: Partial<Reservation>) => data),
    save: jest.fn((reservation: Partial<Reservation>) =>
      Promise.resolve(reservation),
    ),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservationsService,
        { provide: getRepositoryToken(Reservation), useValue: repo },
        // Sin APP_TIMEZONE: "hoy" es el día del servidor (igual que daysFromToday)
        { provide: ConfigService, useValue: { get: () => undefined } },
      ],
    }).compile();

    service = module.get(ReservationsService);
  });

  describe('create', () => {
    it('no permite reservar en una fecha pasada', async () => {
      await expect(
        service.create(CLIENT_ID, {
          fecha: daysFromToday(-1),
          numeroPersonas: 2,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it(`no permite más de ${MAX_ACTIVE_RESERVATIONS} reservas activas`, async () => {
      repo.countBy.mockResolvedValue(MAX_ACTIVE_RESERVATIONS);

      await expect(
        service.create(CLIENT_ID, {
          fecha: daysFromToday(1),
          numeroPersonas: 2,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('guarda la reserva a nombre del cliente', async () => {
      repo.countBy.mockResolvedValue(0);
      const fecha = daysFromToday(0); // hoy todavía se puede reservar

      await service.create(CLIENT_ID, { fecha, numeroPersonas: 4 });

      expect(repo.save).toHaveBeenCalledWith({
        fecha,
        numeroPersonas: 4,
        user: { id: CLIENT_ID },
      });
    });
  });

  describe('cancel', () => {
    it('solo encuentra reservas del propio cliente', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.cancel(1, CLIENT_ID)).rejects.toThrow(
        NotFoundException,
      );
      expect(repo.findOneBy).toHaveBeenCalledWith({
        id: 1,
        user: { id: CLIENT_ID },
      });
    });

    it('no permite cancelar una reserva que ya pasó', async () => {
      repo.findOneBy.mockResolvedValue({ id: 1, fecha: daysFromToday(-3) });

      await expect(service.cancel(1, CLIENT_ID)).rejects.toThrow(
        BadRequestException,
      );
      expect(repo.remove).not.toHaveBeenCalled();
    });

    it('cancela una reserva futura', async () => {
      const reservation = { id: 1, fecha: daysFromToday(2) };
      repo.findOneBy.mockResolvedValue(reservation);

      await expect(service.cancel(1, CLIENT_ID)).resolves.toEqual({
        message: 'Reserva cancelada',
      });
      expect(repo.remove).toHaveBeenCalledWith(reservation);
    });
  });
});
