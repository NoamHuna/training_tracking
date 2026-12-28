-- CreateTable: how a coach counts an exercise, in all their programs.
CREATE TABLE "ExerciseCounting" (
    "id" TEXT NOT NULL,
    "coachId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "count" "CountKind",
    "pairWeight" BOOLEAN,
    "pairReps" BOOLEAN,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExerciseCounting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExerciseCounting_coachId_name_key" ON "ExerciseCounting"("coachId", "name");

-- AddForeignKey
ALTER TABLE "ExerciseCounting" ADD CONSTRAINT "ExerciseCounting_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- What was already changed in a program moves to the exercise itself. When it
-- was changed in a few programs, the newest one counts.
INSERT INTO "ExerciseCounting" ("id", "coachId", "name", "count", "pairWeight", "pairReps", "updatedAt")
SELECT DISTINCT ON (t."coachId", btrim(e."name"))
  e."id", t."coachId", btrim(e."name"), e."count", e."pairWeight", e."pairReps", e."createdAt"
FROM "Exercise" e
JOIN "Program" p ON p."id" = e."programId"
JOIN "Trainee" t ON t."id" = p."traineeId"
WHERE e."count" IS NOT NULL OR e."pairWeight" IS NOT NULL OR e."pairReps" IS NOT NULL
ORDER BY t."coachId", btrim(e."name"), e."createdAt" DESC;

-- AlterTable
ALTER TABLE "Exercise" DROP COLUMN "count",
DROP COLUMN "pairReps",
DROP COLUMN "pairWeight";

-- AlterTable
ALTER TABLE "CustomExercise" DROP COLUMN "count",
DROP COLUMN "pairReps",
DROP COLUMN "pairWeight";
