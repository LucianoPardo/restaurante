import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { today } from '../common/today';
import { Reservation } from './entities/reservation.entity';
import { CreateReservationDto } from './dto/create-reservation.dto';

export const MAX_ACTIVE_RESERVATIONS = 3;

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationsRepository: Repository<Reservation>,
    private readonly configService: ConfigService,
  ) {}

  async create(userId: number, createReservationDto: CreateReservationDto) {
    if (createReservationDto.fecha < this.today()) {
      throw new BadRequestException('No puedes reservar en una fecha pasada');
    }

    const active = await this.reservationsRepository.countBy({
      user: { id: userId },
      fecha: MoreThanOrEqual(this.today()),
    });
    if (active >= MAX_ACTIVE_RESERVATIONS) {
      throw new BadRequestException(
        `Ya tienes el máximo de ${MAX_ACTIVE_RESERVATIONS} reservas activas`,
      );
    }

    const reservation = this.reservationsRepository.create({
      ...createReservationDto,
      user: { id: userId },
    });
    return await this.reservationsRepository.save(reservation);
  }

  async findMine(userId: number) {
    return await this.reservationsRepository.find({
      where: { user: { id: userId } },
      order: { fecha: 'ASC' },
    });
  }

  async findAll() {
    return await this.reservationsRepository.find({
      relations: { user: true },
      order: { fecha: 'ASC' },
    });
  }

  async cancel(id: number, userId: number) {
    const reservation = await this.reservationsRepository.findOneBy({
      id,
      user: { id: userId },
    });
    if (!reservation) {
      throw new NotFoundException('Reserva no encontrada');
    }
    // La misma regla que el frontend (que solo muestra "Cancelar" en las futuras):
    // las reservas pasadas quedan como historial
    if (reservation.fecha < this.today()) {
      throw new BadRequestException(
        'No puedes cancelar una reserva que ya pasó',
      );
    }
    await this.reservationsRepository.remove(reservation);
    return { message: 'Reserva cancelada' };
  }

  // Hoy en la zona horaria del restaurante (APP_TIMEZONE en el .env; vacía = la del servidor)
  private today() {
    return today(this.configService.get<string>('APP_TIMEZONE') || undefined);
  }
}
