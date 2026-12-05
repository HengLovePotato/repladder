import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796504025936 implements MigrationInterface {
  name = 'InitialSchema1796504025936';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "email" character varying(254) NOT NULL, "password_hash" character varying(100) NOT NULL, "display_name" character varying(60) NOT NULL, "weekly_goal" smallint NOT NULL DEFAULT '3', "timezone" character varying(64) NOT NULL DEFAULT 'UTC', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "CHK_users_weekly_goal" CHECK ("weekly_goal" BETWEEN 1 AND 14), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."muscle_group" AS ENUM('CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'CORE', 'FULL_BODY')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."equipment" AS ENUM('BARBELL', 'DUMBBELL', 'MACHINE', 'CABLE', 'BODYWEIGHT', 'KETTLEBELL', 'OTHER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "exercises" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "name" character varying(80) NOT NULL, "muscle_group" "public"."muscle_group" NOT NULL, "equipment" "public"."equipment" NOT NULL, "owner_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c4c46f5fa89a58ba7c2d894e3c3" PRIMARY KEY ("id"))`,
    );
    // Case-insensitive uniqueness per owner; built-in exercises (owner_id NULL) share one namespace.
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_exercises_owner_lower_name" ON "exercises" (COALESCE("owner_id", '00000000-0000-0000-0000-000000000000'::uuid), lower("name"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "routine_exercises" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "routine_id" uuid NOT NULL, "exercise_id" uuid NOT NULL, "position" smallint NOT NULL, "target_sets" smallint NOT NULL, "rep_min" smallint NOT NULL, "rep_max" smallint NOT NULL, "increment_kg" numeric(5,2) NOT NULL, "start_weight_kg" numeric(6,2) NOT NULL, "rest_seconds" smallint NOT NULL DEFAULT '90', CONSTRAINT "CHK_routine_exercises_rest" CHECK ("rest_seconds" BETWEEN 0 AND 900), CONSTRAINT "CHK_routine_exercises_start" CHECK ("start_weight_kg" >= 0 AND "start_weight_kg" <= 1000), CONSTRAINT "CHK_routine_exercises_increment" CHECK ("increment_kg" > 0 AND "increment_kg" <= 50), CONSTRAINT "CHK_routine_exercises_reps" CHECK ("rep_min" >= 1 AND "rep_max" >= "rep_min" AND "rep_max" <= 50), CONSTRAINT "CHK_routine_exercises_sets" CHECK ("target_sets" BETWEEN 1 AND 10), CONSTRAINT "PK_1e557a3e724e3497b89112bfd6b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_routine_exercises_position" ON "routine_exercises" ("routine_id", "position") `,
    );
    await queryRunner.query(
      `CREATE TABLE "routines" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "owner_id" uuid NOT NULL, "name" character varying(80) NOT NULL, "notes" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6847e8f0f74e65a6f10409dee9f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_routines_owner_name" ON "routines" ("owner_id", lower("name"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "workout_sets" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "workout_exercise_id" uuid NOT NULL, "set_number" smallint NOT NULL, "target_reps" smallint, "target_weight_kg" numeric(6,2), "weight_kg" numeric(6,2), "reps" smallint, "rpe" numeric(3,1), "completed" boolean NOT NULL DEFAULT false, "completed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "CHK_workout_sets_completed_has_values" CHECK (NOT "completed" OR ("weight_kg" IS NOT NULL AND "reps" IS NOT NULL)), CONSTRAINT "CHK_workout_sets_rpe" CHECK ("rpe" IS NULL OR ("rpe" >= 1 AND "rpe" <= 10)), CONSTRAINT "CHK_workout_sets_reps" CHECK ("reps" IS NULL OR ("reps" >= 0 AND "reps" <= 100)), CONSTRAINT "CHK_workout_sets_weight" CHECK ("weight_kg" IS NULL OR ("weight_kg" >= 0 AND "weight_kg" <= 1000)), CONSTRAINT "PK_5ad75c97e58e8c660a48926d438" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_workout_sets_number" ON "workout_sets" ("workout_exercise_id", "set_number") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."suggestion_reason" AS ENUM('FIRST_SESSION', 'INCREASE', 'ADD_REPS', 'HOLD', 'DELOAD')`,
    );
    await queryRunner.query(
      `CREATE TABLE "workout_exercises" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "workout_id" uuid NOT NULL, "exercise_id" uuid NOT NULL, "position" smallint NOT NULL, "rep_min" smallint, "rep_max" smallint, "increment_kg" numeric(5,2), "rest_seconds" smallint NOT NULL DEFAULT '90', "suggestion_reason" "public"."suggestion_reason", "suggestion_note" character varying(200), CONSTRAINT "PK_377f9ead6fd69b29f0d0feb1028" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_workout_exercises_exercise" ON "workout_exercises" ("exercise_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_workout_exercises_position" ON "workout_exercises" ("workout_id", "position") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workout_status" AS ENUM('IN_PROGRESS', 'COMPLETED', 'DISCARDED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "workouts" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "owner_id" uuid NOT NULL, "routine_id" uuid, "name" character varying(80) NOT NULL, "status" "public"."workout_status" NOT NULL DEFAULT 'IN_PROGRESS', "started_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "finished_at" TIMESTAMP WITH TIME ZONE, "notes" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_workouts_finished_matches_status" CHECK (("status" = 'IN_PROGRESS') = ("finished_at" IS NULL)), CONSTRAINT "PK_5b2319bf64a674d40237dbb1697" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_workouts_one_active_per_user" ON "workouts" ("owner_id") WHERE "status" = 'IN_PROGRESS'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_workouts_owner_started" ON "workouts" ("owner_id", "started_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."record_type" AS ENUM('MAX_WEIGHT', 'EST_1RM', 'SESSION_VOLUME')`,
    );
    await queryRunner.query(
      `CREATE TABLE "personal_records" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "owner_id" uuid NOT NULL, "exercise_id" uuid NOT NULL, "workout_id" uuid NOT NULL, "type" "public"."record_type" NOT NULL, "value" numeric(9,2) NOT NULL, "previous_value" numeric(9,2) NOT NULL, "weight_kg" numeric(6,2), "reps" smallint, "achieved_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_ba9cfbd0af0e7e81265ea1b72a4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_personal_records_owner_achieved" ON "personal_records" ("owner_id", "achieved_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_personal_records_owner_exercise" ON "personal_records" ("owner_id", "exercise_id", "type") `,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" ADD CONSTRAINT "FK_6517cc1e7dbb2a4fe347047f08b" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routine_exercises" ADD CONSTRAINT "FK_1e3257412b3f18b7db29584aaa6" FOREIGN KEY ("routine_id") REFERENCES "routines"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routine_exercises" ADD CONSTRAINT "FK_a53b55c6c91fdff79bb92f6dbec" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routines" ADD CONSTRAINT "FK_7a630198133275a97fd6ac9f469" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_sets" ADD CONSTRAINT "FK_1f6afffea13fac2595347de1dd1" FOREIGN KEY ("workout_exercise_id") REFERENCES "workout_exercises"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" ADD CONSTRAINT "FK_7e6040e931b008308aaddbb7d32" FOREIGN KEY ("workout_id") REFERENCES "workouts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" ADD CONSTRAINT "FK_9a0656f321d9a96de2eb685e85a" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workouts" ADD CONSTRAINT "FK_fdf30290197c14bf28e2f85d434" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workouts" ADD CONSTRAINT "FK_c751056a33b907a90de1275b07c" FOREIGN KEY ("routine_id") REFERENCES "routines"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "personal_records" ADD CONSTRAINT "FK_6cc9e8e24736411fae4181a87c7" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "personal_records" ADD CONSTRAINT "FK_2ebd827bd20fb60161f3a97f5cb" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "personal_records" ADD CONSTRAINT "FK_5b0b1388c114c22f5b542d6fcd2" FOREIGN KEY ("workout_id") REFERENCES "workouts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "personal_records" DROP CONSTRAINT "FK_5b0b1388c114c22f5b542d6fcd2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "personal_records" DROP CONSTRAINT "FK_2ebd827bd20fb60161f3a97f5cb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "personal_records" DROP CONSTRAINT "FK_6cc9e8e24736411fae4181a87c7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workouts" DROP CONSTRAINT "FK_c751056a33b907a90de1275b07c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workouts" DROP CONSTRAINT "FK_fdf30290197c14bf28e2f85d434"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" DROP CONSTRAINT "FK_9a0656f321d9a96de2eb685e85a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" DROP CONSTRAINT "FK_7e6040e931b008308aaddbb7d32"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_sets" DROP CONSTRAINT "FK_1f6afffea13fac2595347de1dd1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "routines" DROP CONSTRAINT "FK_7a630198133275a97fd6ac9f469"`,
    );
    await queryRunner.query(
      `ALTER TABLE "routine_exercises" DROP CONSTRAINT "FK_a53b55c6c91fdff79bb92f6dbec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "routine_exercises" DROP CONSTRAINT "FK_1e3257412b3f18b7db29584aaa6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" DROP CONSTRAINT "FK_6517cc1e7dbb2a4fe347047f08b"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_personal_records_owner_exercise"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_personal_records_owner_achieved"`);
    await queryRunner.query(`DROP TABLE "personal_records"`);
    await queryRunner.query(`DROP TYPE "public"."record_type"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_workouts_owner_started"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_workouts_one_active_per_user"`);
    await queryRunner.query(`DROP TABLE "workouts"`);
    await queryRunner.query(`DROP TYPE "public"."workout_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_workout_exercises_position"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_workout_exercises_exercise"`);
    await queryRunner.query(`DROP TABLE "workout_exercises"`);
    await queryRunner.query(`DROP TYPE "public"."suggestion_reason"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_workout_sets_number"`);
    await queryRunner.query(`DROP TABLE "workout_sets"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_routines_owner_name"`);
    await queryRunner.query(`DROP TABLE "routines"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_routine_exercises_position"`);
    await queryRunner.query(`DROP TABLE "routine_exercises"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_exercises_owner_lower_name"`);
    await queryRunner.query(`DROP TABLE "exercises"`);
    await queryRunner.query(`DROP TYPE "public"."equipment"`);
    await queryRunner.query(`DROP TYPE "public"."muscle_group"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
