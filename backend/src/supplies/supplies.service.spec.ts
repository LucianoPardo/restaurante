import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Supply } from './entities/supply.entity';
import { SuppliesService } from './supplies.service';

const fanta: Supply = {
  id: 1,
  name: 'Fanta',
  category: 'Bebidas',
  quantity: 12,
  price: 900,
};

describe('SuppliesService', () => {
  let service: SuppliesService;
  // Repositorio falso: cada test decide qué devuelve la "base de datos"
  const repo = {
    findOneBy: jest.fn(),
    create: jest.fn((data: Omit<Supply, 'id'>) => data),
    save: jest.fn((supply: Supply) => Promise.resolve(supply)),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SuppliesService,
        { provide: getRepositoryToken(Supply), useValue: repo },
      ],
    }).compile();

    service = module.get(SuppliesService);
  });

  describe('create', () => {
    it('no permite dos insumos con el mismo nombre', async () => {
      repo.findOneBy.mockResolvedValue(fanta);

      await expect(
        service.create({
          name: 'Fanta',
          category: 'Bebidas',
          quantity: 1,
          price: 1,
        }),
      ).rejects.toThrow(ConflictException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('guarda el insumo si el nombre está libre', async () => {
      repo.findOneBy.mockResolvedValue(null);
      const data = {
        name: 'Agua',
        category: 'Bebidas',
        quantity: 5,
        price: 500,
      };

      await service.create(data);

      expect(repo.save).toHaveBeenCalledWith(data);
    });
  });

  it('findOne avisa si el insumo no existe', async () => {
    repo.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  describe('update', () => {
    it('no comprueba el nombre si no cambia', async () => {
      repo.findOneBy.mockResolvedValueOnce({ ...fanta });

      const updated = await service.update(1, { name: 'Fanta', quantity: 20 });

      expect(repo.findOneBy).toHaveBeenCalledTimes(1); // solo para buscar el insumo
      expect(updated.quantity).toBe(20);
    });

    it('no permite cambiar a un nombre que ya usa otro insumo', async () => {
      repo.findOneBy
        .mockResolvedValueOnce({ ...fanta }) // el insumo que se edita
        .mockResolvedValueOnce({ ...fanta, id: 2, name: 'Sprite' }); // el que ya se llama así

      await expect(service.update(1, { name: 'Sprite' })).rejects.toThrow(
        ConflictException,
      );
      expect(repo.save).not.toHaveBeenCalled();
    });
  });
});
