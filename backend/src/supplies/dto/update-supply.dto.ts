import { InputType, PartialType } from '@nestjs/graphql';
import { CreateSupplyDto } from './create-supply.dto';

// PartialType de @nestjs/graphql (no el de mapped-types) para que también genere el tipo de GraphQL.
// skipNullProperties: false → null en un campo da error de validación en vez de un 500 de la base de datos
@InputType('UpdateSupplyInput')
export class UpdateSupplyDto extends PartialType(CreateSupplyDto, {
  skipNullProperties: false,
}) {}
