import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Field, InputType, PartialType } from '@nestjs/graphql';
import { CreateUserDto } from './create-user.dto';

// skipNullProperties: false → enviar null en un campo obligatorio (ej. name: null)
// da un error de validación, en vez de llegar a la base de datos y romper con un 500
@InputType('UpdateProfileInput')
export class UpdateProfileDto extends PartialType(CreateUserDto, {
  skipNullProperties: false,
}) {
  // Estos dos sí admiten null: sirve para borrarlos
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  direccion?: string | null;

  // Antes se llamaba "celular" y no coincidía con la columna "telefono" de la entidad
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string | null;

  // Obligatoria solo para cambiar el email o la contraseña (lo comprueba UsersService)
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  currentPassword?: string;
}
