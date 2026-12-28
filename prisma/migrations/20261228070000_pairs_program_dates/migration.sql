-- AlterTable: x+x in the weight and the reps. Workouts already logged stay as they were typed.
ALTER TABLE "Exercise" ADD COLUMN     "pairReps" BOOLEAN,
ADD COLUMN     "pairWeight" BOOLEAN;

-- AlterTable
ALTER TABLE "SetLog" ADD COLUMN     "pairReps" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pairWeight" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable: the dates of a program. Existing programs get their whole month.
ALTER TABLE "Program" ADD COLUMN     "endDate" DATE,
ADD COLUMN     "startDate" DATE;

UPDATE "Program" SET
  "startDate" = ("month" || '-01')::date,
  "endDate" = (("month" || '-01')::date + INTERVAL '1 month' - INTERVAL '1 day')::date;

ALTER TABLE "Program" ALTER COLUMN "endDate" SET NOT NULL,
ALTER COLUMN "startDate" SET NOT NULL;
