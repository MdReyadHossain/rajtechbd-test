import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDataSourceOptions } from './db/data-source';
import { DbModule } from './db/db.module';
import { HealthModule } from './modules/health/health.module';
import { SimulatorModule } from './modules/simulator/simulator.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        TypeOrmModule.forRootAsync({
            useFactory: () => ({
                ...buildDataSourceOptions(),
                autoLoadEntities: true,
            }),
        }),
        DbModule,
        HealthModule,
        SimulatorModule,
    ],
})
export class AppModule {}
