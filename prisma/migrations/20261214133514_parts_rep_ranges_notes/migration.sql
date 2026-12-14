-- Program parts, rep ranges, a note on each exercise of a logged workout,
-- and exercises a coach added to the bank.

-- AlterTable
ALTER TABLE "Exercise" ADD COLUMN     "partId" TEXT,
ADD COLUMN     "targetRepsMax" INTEGER;

-- AlterTable
ALTER TABLE "SetLog" ADD COLUMN     "partName" TEXT;

-- CreateTable
CREATE TABLE "ProgramPart" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "name" TEXT,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgramPart_pkey" PRIMARY KEY ("id")
);

-- Every existing program gets one part, which holds all its exercises.
INSERT INTO "ProgramPart" ("id", "programId", "position")
SELECT 'part_' || "id", "id", 0 FROM "Program";

UPDATE "Exercise" SET "partId" = 'part_' || "programId";

ALTER TABLE "Exercise" ALTER COLUMN "partId" SET NOT NULL;

-- CreateTable
CREATE TABLE "ExerciseNote" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "exerciseIndex" INTEGER NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "ExerciseNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomExercise" (
    "id" TEXT NOT NULL,
    "coachId" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomExercise_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProgramPart_programId_idx" ON "ProgramPart"("programId");

-- CreateIndex
CREATE UNIQUE INDEX "ExerciseNote_sessionId_exerciseIndex_key" ON "ExerciseNote"("sessionId", "exerciseIndex");

-- CreateIndex
CREATE UNIQUE INDEX "CustomExercise_coachId_name_key" ON "CustomExercise"("coachId", "name");

-- CreateIndex
CREATE INDEX "Exercise_partId_idx" ON "Exercise"("partId");

-- AddForeignKey
ALTER TABLE "ProgramPart" ADD CONSTRAINT "ProgramPart_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_partId_fkey" FOREIGN KEY ("partId") REFERENCES "ProgramPart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExerciseNote" ADD CONSTRAINT "ExerciseNote_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "WorkoutSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomExercise" ADD CONSTRAINT "CustomExercise_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
