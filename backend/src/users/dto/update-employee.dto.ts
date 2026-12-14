import { InputType, PartialType } from '@nestjs/graphql';
import { CreateEmployeeDto } from './create-employee.dto';

// skipNullProperties: false → null en un campo da error de validación (ver UpdateProfileDto)
@InputType('UpdateEmployeeInput')
export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto, {
  skipNullProperties: false,
}) {}
