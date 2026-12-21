import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { RescuePlan } from '../../../db/entities/rescue-plan.entity';
import { RescuePlanStatus } from '../../../db/enums/cold-chain.enums';
import { ProposedRescuePlan } from './rescue-planner.interface';

@Injectable()
export class RescuePlansRepository {
    async saveProposedPlans(
        manager: EntityManager,
        incidentId: string,
        plans: ProposedRescuePlan[],
    ): Promise<RescuePlan[]> {
        if (plans.length === 0) {
            return [];
        }

        const repo = manager.getRepository(RescuePlan);
        const entities = plans.map((plan) =>
            repo.create({
                incidentId,
                rank: plan.rank,
                aiScore: plan.aiScore,
                etaMinutes: plan.etaMinutes,
                allocationsJson: plan.allocationsJson,
                deterministicChecksJson: plan.deterministicChecksJson,
                rationale: plan.rationale,
                status: RescuePlanStatus.PROPOSED,
            }),
        );
        return repo.save(entities);
    }

    async findPlanForIncident(
        manager: EntityManager,
        incidentId: string,
        rescuePlanId: string,
    ): Promise<RescuePlan | null> {
        return manager.getRepository(RescuePlan).findOne({
            where: { id: rescuePlanId, incidentId },
        });
    }

    async markApprovedAndSupersedeOthers(
        manager: EntityManager,
        incidentId: string,
        approvedPlanId: string,
    ): Promise<void> {
        const repo = manager.getRepository(RescuePlan);
        await repo.update(
            { id: approvedPlanId, incidentId },
            { status: RescuePlanStatus.APPROVED },
        );
        await manager
            .createQueryBuilder()
            .update(RescuePlan)
            .set({ status: RescuePlanStatus.SUPERSEDED })
            .where('incident_id = :incidentId AND id != :approvedPlanId AND status = :status', {
                incidentId,
                approvedPlanId,
                status: RescuePlanStatus.PROPOSED,
            })
            .execute();
    }

    async markPlanFailed(
        manager: EntityManager,
        rescuePlanId: string,
    ): Promise<void> {
        await manager.getRepository(RescuePlan).update(
            { id: rescuePlanId },
            { status: RescuePlanStatus.FAILED },
        );
    }
}
