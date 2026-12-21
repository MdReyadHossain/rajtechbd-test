import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDataSourceOptions } from './db/data-source';
import { DbModule } from './db/db.module';
import { AuditModule } from './modules/audit/audit.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { EventsModule } from './modules/events/events.module';
import { FleetModule } from './modules/fleet/fleet.module';
import { HealthModule } from './modules/health/health.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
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
        EventsModule,
        HealthModule,
        AuditModule,
        FleetModule,
        BookingsModule,
        IncidentsModule,
        SimulatorModule,
    ],
})
export class AppModule {}
