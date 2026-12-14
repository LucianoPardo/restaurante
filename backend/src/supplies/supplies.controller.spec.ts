import { Test, TestingModule } from '@nestjs/testing';
import { SUPPLY_CATEGORIES } from './supplies.constants';
import { SuppliesController } from './supplies.controller';
import { SuppliesService } from './supplies.service';

describe('SuppliesController', () => {
  let controller: SuppliesController;
  // El controller solo reparte el trabajo: basta con un service falso
  const suppliesService = { findAll: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SuppliesController],
      providers: [{ provide: SuppliesService, useValue: suppliesService }],
    }).compile();

    controller = module.get(SuppliesController);
  });

  it('pasa al service la categoría del filtro', async () => {
    suppliesService.findAll.mockResolvedValue([]);

    await controller.findAll('Bebidas');

    expect(suppliesService.findAll).toHaveBeenCalledWith('Bebidas');
  });

  it('devuelve la lista de categorías', () => {
    expect(controller.getCategories()).toEqual(SUPPLY_CATEGORIES);
  });
});
