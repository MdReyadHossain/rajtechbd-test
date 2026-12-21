import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { Hub } from './entities/hub.entity';
import { Truck } from './entities/truck.entity';
import { Shipment } from './entities/shipment.entity';
import { ShipmentAllocation } from './entities/shipment-allocation.entity';
import { IdempotencyKey } from './entities/idempotency-key.entity';
import { CoolingIncident } from './entities/cooling-incident.entity';
import { RescuePlan } from './entities/rescue-plan.entity';
import { AuditLog } from './entities/audit-log.entity';

export const COLDCHAIN_ENTITIES = [
    Hub,
    Truck,
    Shipment,
    ShipmentAllocation,
    IdempotencyKey,
    CoolingIncident,
    RescuePlan,
    AuditLog,
];

export function buildDataSourceOptions(): DataSourceOptions {
    const useSsl = process.env.DB_SSL === 'true';

    return {
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USER ?? 'coldchain',
        password: process.env.DB_PASSWORD ?? 'coldchain_pass',
        database: process.env.DB_DATABASE ?? 'coldchain_db',
        entities: COLDCHAIN_ENTITIES,
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
        synchronize: false,
        ssl: useSsl ? { rejectUnauthorized: false } : false,
    };
}

export const AppDataSource = new DataSource(buildDataSourceOptions());
