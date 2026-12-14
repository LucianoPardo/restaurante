import { join } from 'path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import type { Request, Response } from 'express';
import { SuppliesModule } from './supplies/supplies.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/guards/auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { ReservationsModule } from './reservations/reservations.module';
import { SalesModule } from './sales/sales.module';
import { validateEnv } from './config/env.validation';

const isProduction = (config: ConfigService) =>
  config.get<string>('NODE_ENV') === 'production';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get('DB_HOST'),
        port: Number(config.get('DB_PORT')),
        username: config.get('DB_USER'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        autoLoadEntities: true,
        // Crea y actualiza las tablas solo en desarrollo. Ojo: si cambia el TIPO de una
        // columna, TypeORM la borra y la vuelve a crear (se pierden sus datos).
        // En producción nunca debe tocar el esquema por su cuenta.
        synchronize: !isProduction(config),
      }),
    }),

    // GraphQL en /graphql (convive con las rutas REST).
    // "Code first": el esquema se genera solo a partir de las clases y se guarda en src/schema.gql
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // En producción el esquema se arma en memoria: no hace falta (ni conviene) escribir en src/
        autoSchemaFile: isProduction(config)
          ? true
          : join(process.cwd(), 'src/schema.gql'),
        sortSchema: true,
        // El editor GraphiQL solo en desarrollo
        graphiql: !isProduction(config),
        // req: para leer el token · res: lo necesita el límite de intentos del login
        context: ({ req, res }: { req: Request; res: Response }) => ({
          req,
          res,
        }),
      }),
    }),

    SuppliesModule,
    UsersModule,
    AuthModule,
    ReservationsModule,
    SalesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
