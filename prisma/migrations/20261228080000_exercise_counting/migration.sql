-- CreateEnum
CREATE TYPE "CountKind" AS ENUM ('WEIGHT_REPS', 'REPS', 'SECONDS', 'WEIGHT_SECONDS');

-- AlterTable
ALTER TABLE "CustomExercise" ADD COLUMN     "count" "CountKind",
ADD COLUMN     "pairReps" BOOLEAN,
ADD COLUMN     "pairWeight" BOOLEAN;

-- AlterTable
ALTER TABLE "Exercise" ADD COLUMN     "count" "CountKind";

