import {
    DeterministicChecksSummary,
    RescuePlanAllocationItem,
} from '../../../db/entities/rescue-plan.entity';
import { Truck } from '../../../db/entities/truck.entity';

export const RESCUE_PLANNER_TOKEN = 'IRescuePlanner';

export interface RescuePlanningInput {
    distressedTruck: Truck;
    distressedPallets: number;
    remainingSpoilageMinutes: number;
    candidateTrucks: Truck[];
}

export interface RejectedCandidateDetail {
    truckId: string;
    truckCode: string;
    reason: string;
    etaMinutes?: number;
}

export interface ProposedRescuePlan {
    rank: number;
    aiScore: number;
    etaMinutes: number;
    allocationsJson: RescuePlanAllocationItem[];
    deterministicChecksJson: DeterministicChecksSummary;
    rationale: string;
}

export interface RescuePlanningResult {
    plans: ProposedRescuePlan[];
    eligibleCandidateCount: number;
    rejectedCandidates: RejectedCandidateDetail[];
}

export interface IRescuePlanner {
    generatePlans(input: RescuePlanningInput): RescuePlanningResult;
}
