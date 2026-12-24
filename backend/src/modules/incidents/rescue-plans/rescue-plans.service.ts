import { Injectable } from '@nestjs/common';
import { RescuePlanAllocationItem } from '../../../db/entities/rescue-plan.entity';
import { Truck } from '../../../db/entities/truck.entity';
import { TempZone, TruckStatus } from '../../../db/enums/cold-chain.enums';
import {
    IRescuePlanner,
    ProposedRescuePlan,
    RejectedCandidateDetail,
    RescuePlanningInput,
    RescuePlanningResult,
} from './rescue-planner.interface';

interface EligibleCandidate {
    truck: Truck;
    distanceKm: number;
    etaMinutes: number;
}

interface ScoredCandidatePlan {
    aiScore: number;
    etaMinutes: number;
    safetyMarginMinutes: number;
    isSingleTruck: boolean;
    hubAligned: boolean;
    allocations: RescuePlanAllocationItem[];
    sortKey: string;
}

const AVERAGE_HIGHWAY_SPEED_KMH = 60;
const RENDEZVOUS_OVERHEAD_MINUTES = 5;
const MAX_PLANS_TO_RETURN = 3;

export function calculateHaversineKm(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export function estimateRescueEtaMinutes(distanceKm: number): number {
    const travelMinutes = Math.ceil((distanceKm / AVERAGE_HIGHWAY_SPEED_KMH) * 60);
    return Math.max(5, travelMinutes + RENDEZVOUS_OVERHEAD_MINUTES);
}

@Injectable()
export class RescuePlansService implements IRescuePlanner {
    generatePlans(input: RescuePlanningInput): RescuePlanningResult {
        const {
            distressedTruck,
            distressedPallets,
            remainingSpoilageMinutes,
            candidateTrucks,
        } = input;

        const eligible: EligibleCandidate[] = [];
        const rejectedCandidates: RejectedCandidateDetail[] = [];

        // ============================================================
        // STAGE 1: DETERMINISTIC CONSTRAINT FILTER (HARD GUARDRAILS)
        // ============================================================
        for (const candidate of candidateTrucks) {
            if (candidate.id === distressedTruck.id) {
                continue;
            }

            if (candidate.status !== TruckStatus.ACTIVE) {
                rejectedCandidates.push({
                    truckId: candidate.id,
                    truckCode: candidate.code,
                    reason: `Status is ${candidate.status} (must be ACTIVE)`,
                });
                continue;
            }

            if (candidate.tempZone !== distressedTruck.tempZone) {
                rejectedCandidates.push({
                    truckId: candidate.id,
                    truckCode: candidate.code,
                    reason: `Temp zone ${candidate.tempZone} incompatible with ${distressedTruck.tempZone}`,
                });
                continue;
            }

            if (candidate.availablePallets <= 0) {
                rejectedCandidates.push({
                    truckId: candidate.id,
                    truckCode: candidate.code,
                    reason: 'Zero spare pallet capacity available',
                });
                continue;
            }

            const distanceKm = calculateHaversineKm(
                distressedTruck.currentLat,
                distressedTruck.currentLng,
                candidate.currentLat,
                candidate.currentLng,
            );
            const etaMinutes = estimateRescueEtaMinutes(distanceKm);

            if (etaMinutes >= remainingSpoilageMinutes) {
                rejectedCandidates.push({
                    truckId: candidate.id,
                    truckCode: candidate.code,
                    reason: `ETA ${etaMinutes}m >= ${remainingSpoilageMinutes}m spoilage window`,
                    etaMinutes,
                });
                continue;
            }

            eligible.push({ truck: candidate, distanceKm, etaMinutes });
        }

        if (distressedPallets <= 0 || eligible.length === 0) {
            return {
                plans: [],
                eligibleCandidateCount: eligible.length,
                rejectedCandidates,
            };
        }

        const totalEligibleCapacity = eligible.reduce(
            (sum, c) => sum + c.truck.availablePallets,
            0,
        );
        if (totalEligibleCapacity < distressedPallets) {
            return {
                plans: [],
                eligibleCandidateCount: eligible.length,
                rejectedCandidates,
            };
        }

        // ============================================================
        // STAGE 2: 100% LOCAL AI WEIGHTED SCORING ENGINE
        // Weights:
        //   - Spoilage Safety Margin: 45%
        //   - Single-Truck Consolidation Bonus: 25%
        //   - Route / Hub Alignment: 20%
        //   - Capacity Fit: 10%
        // ============================================================
        const scoredPlans: ScoredCandidatePlan[] = [];

        // 2a. Evaluate all feasible single-truck rescue plans
        for (const candidate of eligible) {
            if (candidate.truck.availablePallets >= distressedPallets) {
                const allocations: RescuePlanAllocationItem[] = [
                    {
                        truckId: candidate.truck.id,
                        truckCode: candidate.truck.code,
                        pallets: distressedPallets,
                        etaMinutes: candidate.etaMinutes,
                    },
                ];
                scoredPlans.push(
                    this.scorePlan(
                        distressedTruck,
                        distressedPallets,
                        remainingSpoilageMinutes,
                        [candidate],
                        allocations,
                    ),
                );
            }
        }

        // 2b. Evaluate feasible 2-truck split-rescue plans when needed or to provide competing alternatives
        const sortedByEta = [...eligible].sort((a, b) => a.etaMinutes - b.etaMinutes);
        for (let i = 0; i < sortedByEta.length; i++) {
            for (let j = i + 1; j < sortedByEta.length; j++) {
                const first = sortedByEta[i];
                const second = sortedByEta[j];
                const combinedCap =
                    first.truck.availablePallets + second.truck.availablePallets;

                if (combinedCap < distressedPallets) {
                    continue;
                }

                // Prefer split plans when neither truck alone covers all pallets,
                // or when fewer than 2 single-truck options exist.
                const neitherCoversAlone =
                    first.truck.availablePallets < distressedPallets &&
                    second.truck.availablePallets < distressedPallets;

                if (!neitherCoversAlone && scoredPlans.length >= 2) {
                    continue;
                }

                const firstPallets = Math.min(
                    first.truck.availablePallets,
                    distressedPallets - 1,
                );
                const secondPallets = distressedPallets - firstPallets;
                if (firstPallets <= 0 || secondPallets <= 0 || secondPallets > second.truck.availablePallets) {
                    continue;
                }

                const allocations: RescuePlanAllocationItem[] = [
                    {
                        truckId: first.truck.id,
                        truckCode: first.truck.code,
                        pallets: firstPallets,
                        etaMinutes: first.etaMinutes,
                    },
                    {
                        truckId: second.truck.id,
                        truckCode: second.truck.code,
                        pallets: secondPallets,
                        etaMinutes: second.etaMinutes,
                    },
                ];

                scoredPlans.push(
                    this.scorePlan(
                        distressedTruck,
                        distressedPallets,
                        remainingSpoilageMinutes,
                        [first, second],
                        allocations,
                    ),
                );
            }
        }

        scoredPlans.sort((a, b) => {
            if (b.aiScore !== a.aiScore) return b.aiScore - a.aiScore;
            if (a.etaMinutes !== b.etaMinutes) return a.etaMinutes - b.etaMinutes;
            return a.sortKey.localeCompare(b.sortKey);
        });

        const topPlans = scoredPlans.slice(0, MAX_PLANS_TO_RETURN);

        const proposedPlans: ProposedRescuePlan[] = topPlans.map((plan, index) => {
            const runnerUp = index === 0 && topPlans.length > 1 ? topPlans[1] : null;
            return {
                rank: index + 1,
                aiScore: plan.aiScore,
                etaMinutes: plan.etaMinutes,
                allocationsJson: plan.allocations,
                deterministicChecksJson: {
                    tempMatch: true,
                    capacityVerified: true,
                    withinSpoilageWindow: true,
                },
                rationale: this.buildRationale(
                    plan,
                    distressedTruck,
                    distressedPallets,
                    remainingSpoilageMinutes,
                    runnerUp,
                ),
            };
        });

        return {
            plans: proposedPlans,
            eligibleCandidateCount: eligible.length,
            rejectedCandidates,
        };
    }

    private scorePlan(
        distressedTruck: Truck,
        distressedPallets: number,
        remainingSpoilageMinutes: number,
        candidates: EligibleCandidate[],
        allocations: RescuePlanAllocationItem[],
    ): ScoredCandidatePlan {
        const maxEta = Math.max(...candidates.map((c) => c.etaMinutes));
        const safetyMarginMinutes = Math.max(0, remainingSpoilageMinutes - maxEta);

        // 1. Spoilage Safety Margin (45%)
        const spoilageMarginScore = Math.max(
            0,
            Math.min(1, (remainingSpoilageMinutes - maxEta) / remainingSpoilageMinutes),
        );

        // 2. Single-Truck Consolidation Bonus (25%)
        const isSingleTruck = candidates.length === 1;
        const consolidationScore = isSingleTruck ? 1.0 : 0.4;

        // 3. Route / Hub Alignment (20%)
        const hubScores = candidates.map((c) =>
            this.computeHubAlignmentScore(distressedTruck, c.truck),
        );
        const hubAlignmentScore =
            hubScores.reduce((sum, s) => sum + s, 0) / hubScores.length;
        const hubAligned = candidates.every(
            (c) =>
                Boolean(distressedTruck.destinationHubId) &&
                c.truck.destinationHubId === distressedTruck.destinationHubId,
        );

        // 4. Capacity Fit (10%) — minimizing fragmented leftover slots
        const totalSelectedAvailable = candidates.reduce(
            (sum, c) => sum + c.truck.availablePallets,
            0,
        );
        const capacityFitScore = Math.max(
            0,
            Math.min(1, distressedPallets / totalSelectedAvailable),
        );

        const weightedScore =
            0.45 * spoilageMarginScore +
            0.25 * consolidationScore +
            0.2 * hubAlignmentScore +
            0.1 * capacityFitScore;

        const aiScore = Math.round(weightedScore * 1000) / 10;

        return {
            aiScore,
            etaMinutes: maxEta,
            safetyMarginMinutes,
            isSingleTruck,
            hubAligned,
            allocations,
            sortKey: allocations.map((a) => a.truckCode).join('+'),
        };
    }

    private computeHubAlignmentScore(distressed: Truck, candidate: Truck): number {
        if (
            distressed.destinationHubId &&
            candidate.destinationHubId === distressed.destinationHubId
        ) {
            return 1.0;
        }

        if (distressed.destinationHub && candidate.destinationHub) {
            const hubDistanceKm = calculateHaversineKm(
                distressed.destinationHub.lat,
                distressed.destinationHub.lng,
                candidate.destinationHub.lat,
                candidate.destinationHub.lng,
            );
            return Math.max(0.15, Math.min(1, 1 - hubDistanceKm / 400));
        }

        return 0.5;
    }

    private buildRationale(
        plan: ScoredCandidatePlan,
        distressedTruck: Truck,
        distressedPallets: number,
        remainingSpoilageMinutes: number,
        runnerUp: ScoredCandidatePlan | null,
    ): string {
        const truckSummary = plan.allocations
            .map((a) => `${a.truckCode} (${a.pallets} pallets, ETA ${a.etaMinutes}m)`)
            .join(' + ');

        const consolidationNote = plan.isSingleTruck
            ? 'Single-truck transfer avoids split-cargo handling delay.'
            : '2-truck split transfer balances tight spare capacity safely.';

        const hubNote = plan.hubAligned
            ? `Destination hub aligns directly with ${distressedTruck.code}'s target corridor.`
            : 'Cross-corridor intercept prioritized for spoilage safety.';

        const comparisonNote = runnerUp
            ? ` Outranks ${runnerUp.allocations.map((a) => a.truckCode).join('+')} (Score ${runnerUp.aiScore}/100, ETA ${runnerUp.etaMinutes}m).`
            : '';

        const zoneLabel =
            distressedTruck.tempZone === TempZone.FROZEN_MINUS_20
                ? '-20°C Frozen'
                : '2–8°C Chilled';

        return `Selected ${truckSummary} for ${distressedPallets} ${zoneLabel} pallets (ETA ${plan.etaMinutes}m vs ${remainingSpoilageMinutes}m spoilage window; ${plan.safetyMarginMinutes}m safety buffer). ${consolidationNote} ${hubNote}${comparisonNote}`;
    }
}
