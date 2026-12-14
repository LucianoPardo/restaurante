import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Field, Float, InputType, Int } from '@nestjs/graphql';
import { MAX_AMOUNT } from '../../common/money';
import { SUPPLY_CATEGORIES } from '../supplies.constants';

// Sirve como body en REST y como "input" en GraphQL; las validaciones valen para los dos
@InputType('CreateSupplyInput')
export class CreateSupplyDto {
  @Field()
  @IsString()
  @IsNotEmpty({ message: 'El nombre del insumo es obligatorio' })
  @MaxLength(100)
  name: string;

  @Field()
  @IsIn(SUPPLY_CATEGORIES, { message: 'La categoría del insumo no es válida' })
  category: string;

  @Field(() => Int)
  @IsInt({ message: 'La cantidad del insumo debe ser un número entero' })
  @Min(0, { message: 'La cantidad del insumo no puede ser negativa' })
  quantity: number;

  @Field(() => Float)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message:
        'El precio del insumo debe ser un número con 2 decimales como máximo',
    },
  )
  @Min(0, { message: 'El precio del insumo no puede ser negativo' })
  @Max(MAX_AMOUNT, { message: 'El precio del insumo es demasiado grande' })
  price: number;
}
