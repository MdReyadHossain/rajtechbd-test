import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthEntity } from '../auth/entities/auth.entity';
import { CleanupService } from './cleanup.service';

@Module({
    imports: [TypeOrmModule.forFeature([AuthEntity])],
    providers: [CleanupService],
})
export class TasksModule { }
