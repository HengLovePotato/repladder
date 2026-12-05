import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Deleting a user cascades to their custom exercises and to their routines and
 * workouts. With ON DELETE RESTRICT the exercise delete was checked immediately,
 * before the routine/workout cascades had removed the rows pointing at it, so
 * account deletion failed. Deferring the check to commit keeps the protection
 * (an exercise that is still in use cannot be deleted) without blocking cascades.
 */
export class DeferExerciseFks1796504643687 implements MigrationInterface {
  name = 'DeferExerciseFks1796504643687';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "routine_exercises" DROP CONSTRAINT "FK_a53b55c6c91fdff79bb92f6dbec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" DROP CONSTRAINT "FK_9a0656f321d9a96de2eb685e85a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "routine_exercises" ADD CONSTRAINT "FK_a53b55c6c91fdff79bb92f6dbec" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE NO ACTION ON UPDATE NO ACTION DEFERRABLE INITIALLY DEFERRED`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" ADD CONSTRAINT "FK_9a0656f321d9a96de2eb685e85a" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE NO ACTION ON UPDATE NO ACTION DEFERRABLE INITIALLY DEFERRED`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" DROP CONSTRAINT "FK_9a0656f321d9a96de2eb685e85a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "routine_exercises" DROP CONSTRAINT "FK_a53b55c6c91fdff79bb92f6dbec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" ADD CONSTRAINT "FK_9a0656f321d9a96de2eb685e85a" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "routine_exercises" ADD CONSTRAINT "FK_a53b55c6c91fdff79bb92f6dbec" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}
