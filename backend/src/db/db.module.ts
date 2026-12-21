import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { COLDCHAIN_ENTITIES } from './data-source';
import { SeedService } from './seed.service';

@Module({
    imports: [TypeOrmModule.forFeature(COLDCHAIN_ENTITIES)],
    providers: [SeedService],
    exports: [SeedService, TypeOrmModule],
})
export class DbModule {}
