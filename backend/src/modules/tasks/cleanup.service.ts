import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { VERIFICATION_TIME_LIMIT } from 'src/constants/coreConstants';
import { AuthEntity } from 'src/modules/auth/entities/auth.entity';
import { LessThan, Repository } from 'typeorm';

@Injectable()
export class CleanupService {
    private readonly logger = new Logger(CleanupService.name);

    constructor(
        @InjectRepository(AuthEntity) private readonly authRepo: Repository<AuthEntity>,
    ) { }

    @Cron(CronExpression.EVERY_5_MINUTES)
    async VerificationRemoveCron() {
        const now = new Date();
        const cutoffDate = new Date(now.getTime() - VERIFICATION_TIME_LIMIT * 60 * 1000);

        this.logger.log('Running expired email cleanup...');

        const expired = await this.authRepo.find({
            where: {
                createdAt: LessThan(cutoffDate),
            },
        });

        if (expired.length > 0) {
            await this.authRepo.remove(expired);
            this.logger.log(`Deleted ${expired.length} expired authentication records.`);
        } else {
            this.logger.log('No expired verification emails found.');
        }
    }
}
