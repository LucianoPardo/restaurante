import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { MONEY_COLUMN } from '../../common/money';

@ObjectType()
@Entity()
export class Sale {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id: number;

  @Field()
  @Column({ type: 'date' })
  fecha: string;

  @Field(() => Float)
  @Column(MONEY_COLUMN)
  monto: number;
}
