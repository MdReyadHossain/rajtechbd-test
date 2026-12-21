import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialColdchainSchema1766320000000 implements MigrationInterface {
    name = 'InitialColdchainSchema1766320000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "temp_zone_enum" AS ENUM ('FROZEN_MINUS_20', 'CHILLED_2_TO_8')
        `);
        await queryRunner.query(`
            CREATE TYPE "truck_status_enum" AS ENUM ('ACTIVE', 'COOLING_FAILURE', 'RESCUE_IN_PROGRESS', 'OFFLINE')
        `);
        await queryRunner.query(`
            CREATE TYPE "shipment_status_enum" AS ENUM ('CONFIRMED', 'IN_RESCUE', 'RESCUED', 'CANCELLED')
        `);
        await queryRunner.query(`
            CREATE TYPE "incident_status_enum" AS ENUM ('OPEN', 'RESCUE_DISPATCHED', 'RESOLVED')
        `);
        await queryRunner.query(`
            CREATE TYPE "rescue_plan_status_enum" AS ENUM ('PROPOSED', 'APPROVED', 'SUPERSEDED', 'FAILED')
        `);
        await queryRunner.query(`
            CREATE TYPE "idempotency_status_enum" AS ENUM ('IN_PROGRESS', 'COMPLETED')
        `);

        await queryRunner.query(`
            CREATE TABLE "hubs" (
                "id" UUID NOT NULL DEFAULT gen_random_uuid(),
                "code" VARCHAR(20) NOT NULL,
                "name" VARCHAR(100) NOT NULL,
                "lat" DOUBLE PRECISION NOT NULL,
                "lng" DOUBLE PRECISION NOT NULL,
                CONSTRAINT "pk_hubs" PRIMARY KEY ("id"),
                CONSTRAINT "uq_hubs_code" UNIQUE ("code")
            )
        `);

        await queryRunner.query(`
            CREATE TABLE "trucks" (
                "id" UUID NOT NULL DEFAULT gen_random_uuid(),
                "code" VARCHAR(30) NOT NULL,
                "temp_zone" "temp_zone_enum" NOT NULL,
                "current_temp_c" DOUBLE PRECISION NOT NULL,
                "total_capacity" INTEGER NOT NULL,
                "available_pallets" INTEGER NOT NULL,
                "status" "truck_status_enum" NOT NULL DEFAULT 'ACTIVE',
                "origin_hub_id" UUID,
                "destination_hub_id" UUID,
                "current_lat" DOUBLE PRECISION NOT NULL,
                "current_lng" DOUBLE PRECISION NOT NULL,
                "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT "pk_trucks" PRIMARY KEY ("id"),
                CONSTRAINT "uq_trucks_code" UNIQUE ("code"),
                CONSTRAINT "chk_trucks_total_capacity_positive" CHECK ("total_capacity" > 0),
                CONSTRAINT "chk_trucks_available_pallets_bounds" CHECK ("available_pallets" >= 0 AND "available_pallets" <= "total_capacity"),
                CONSTRAINT "fk_trucks_origin_hub" FOREIGN KEY ("origin_hub_id") REFERENCES "hubs"("id"),
                CONSTRAINT "fk_trucks_destination_hub" FOREIGN KEY ("destination_hub_id") REFERENCES "hubs"("id")
            )
        `);

        await queryRunner.query(`
            CREATE TABLE "shipments" (
                "id" UUID NOT NULL DEFAULT gen_random_uuid(),
                "reference_code" VARCHAR(50) NOT NULL,
                "cargo_type" VARCHAR(100) NOT NULL,
                "temp_zone" "temp_zone_enum" NOT NULL,
                "total_pallets" INTEGER NOT NULL,
                "spoilage_window_minutes" INTEGER NOT NULL DEFAULT 60,
                "status" "shipment_status_enum" NOT NULL DEFAULT 'CONFIRMED',
                "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT "pk_shipments" PRIMARY KEY ("id"),
                CONSTRAINT "uq_shipments_reference_code" UNIQUE ("reference_code"),
                CONSTRAINT "chk_shipments_total_pallets_positive" CHECK ("total_pallets" > 0)
            )
        `);

        await queryRunner.query(`
            CREATE TABLE "shipment_allocations" (
                "id" UUID NOT NULL DEFAULT gen_random_uuid(),
                "shipment_id" UUID NOT NULL,
                "truck_id" UUID NOT NULL,
                "pallets" INTEGER NOT NULL,
                "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
                "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT "pk_shipment_allocations" PRIMARY KEY ("id"),
                CONSTRAINT "chk_shipment_allocations_pallets_positive" CHECK ("pallets" > 0),
                CONSTRAINT "fk_shipment_allocations_shipment" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE,
                CONSTRAINT "fk_shipment_allocations_truck" FOREIGN KEY ("truck_id") REFERENCES "trucks"("id")
            )
        `);

        await queryRunner.query(`
            CREATE TABLE "idempotency_keys" (
                "key" VARCHAR(128) NOT NULL,
                "endpoint" VARCHAR(100) NOT NULL,
                "status" "idempotency_status_enum" NOT NULL DEFAULT 'IN_PROGRESS',
                "response_status" INTEGER,
                "response_body" JSONB,
                "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT "pk_idempotency_keys" PRIMARY KEY ("key")
            )
        `);

        await queryRunner.query(`
            CREATE TABLE "cooling_incidents" (
                "id" UUID NOT NULL DEFAULT gen_random_uuid(),
                "truck_id" UUID NOT NULL,
                "reported_temp_c" DOUBLE PRECISION NOT NULL,
                "remaining_spoilage_minutes" INTEGER NOT NULL,
                "distressed_pallets" INTEGER NOT NULL,
                "status" "incident_status_enum" NOT NULL DEFAULT 'OPEN',
                "approved_plan_id" UUID,
                "approved_by" VARCHAR(80),
                "version" INTEGER NOT NULL DEFAULT 1,
                "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT "pk_cooling_incidents" PRIMARY KEY ("id"),
                CONSTRAINT "fk_cooling_incidents_truck" FOREIGN KEY ("truck_id") REFERENCES "trucks"("id")
            )
        `);

        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_one_open_incident_per_truck"
            ON "cooling_incidents" ("truck_id")
            WHERE "status" = 'OPEN'
        `);

        await queryRunner.query(`
            CREATE TABLE "rescue_plans" (
                "id" UUID NOT NULL DEFAULT gen_random_uuid(),
                "incident_id" UUID NOT NULL,
                "rank" INTEGER NOT NULL,
                "ai_score" DOUBLE PRECISION NOT NULL,
                "eta_minutes" INTEGER NOT NULL,
                "allocations_json" JSONB NOT NULL,
                "deterministic_checks_json" JSONB NOT NULL,
                "rationale" TEXT NOT NULL,
                "status" "rescue_plan_status_enum" NOT NULL DEFAULT 'PROPOSED',
                "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT "pk_rescue_plans" PRIMARY KEY ("id"),
                CONSTRAINT "fk_rescue_plans_incident" FOREIGN KEY ("incident_id") REFERENCES "cooling_incidents"("id") ON DELETE CASCADE
            )
        `);

        await queryRunner.query(`
            CREATE TABLE "audit_logs" (
                "id" UUID NOT NULL DEFAULT gen_random_uuid(),
                "event_type" VARCHAR(60) NOT NULL,
                "actor" VARCHAR(80) NOT NULL,
                "entity_type" VARCHAR(50) NOT NULL,
                "entity_id" VARCHAR(100) NOT NULL,
                "version" INTEGER,
                "details" JSONB NOT NULL,
                "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT "pk_audit_logs" PRIMARY KEY ("id")
            )
        `);

        await queryRunner.query(`
            CREATE INDEX "idx_trucks_temp_zone_status" ON "trucks" ("temp_zone", "status")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_shipment_allocations_truck_active" ON "shipment_allocations" ("truck_id", "is_active")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_audit_logs_created_at" ON "audit_logs" ("created_at" DESC)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_audit_logs_created_at"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_shipment_allocations_truck_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_trucks_temp_zone_status"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "rescue_plans"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_one_open_incident_per_truck"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "cooling_incidents"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "idempotency_keys"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "shipment_allocations"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "shipments"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "trucks"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "hubs"`);

        await queryRunner.query(`DROP TYPE IF EXISTS "idempotency_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "rescue_plan_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "incident_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "shipment_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "truck_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "temp_zone_enum"`);
    }
}
