import { IsDateString, IsNumber, Matches, Max, Min } from 'class-validator';
import { Field, Float, InputType } from '@nestjs/graphql';
import { MAX_AMOUNT } from '../../common/money';

@InputType('CreateSaleInput')
export class CreateSaleDto {
  @Field()
  @IsDateString({ strict: true }, { message: 'La fecha no es válida' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha debe tener el formato AAAA-MM-DD',
  })
  fecha: string;

  @Field(() => Float)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El monto debe ser un número con 2 decimales como máximo' },
  )
  @Min(0, { message: 'El monto no puede ser negativo' })
  @Max(MAX_AMOUNT, { message: 'El monto es demasiado grande' })
  monto: number;
}
