-- CreateEnum
CREATE TYPE "MethodKind" AS ENUM ('TIME', 'EMOM', 'SUPERSET');

-- AlterTable
ALTER TABLE "Exercise" ADD COLUMN     "methodId" TEXT;

-- AlterTable
ALTER TABLE "SetLog" ADD COLUMN     "methodId" TEXT,
ADD COLUMN     "methodLabel" TEXT,
ADD COLUMN     "seconds" INTEGER;

-- CreateTable
CREATE TABLE "WorkMethod" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "partId" TEXT NOT NULL,
    "kind" "MethodKind" NOT NULL,
    "rounds" INTEGER NOT NULL,
    "workSeconds" INTEGER,
    "restSeconds" INTEGER,
    "intervalSeconds" INTEGER,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkMethod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WorkMethod_programId_idx" ON "WorkMethod"("programId");

-- CreateIndex
CREATE INDEX "WorkMethod_partId_idx" ON "WorkMethod"("partId");

-- CreateIndex
CREATE INDEX "Exercise_methodId_idx" ON "Exercise"("methodId");

-- AddForeignKey
ALTER TABLE "WorkMethod" ADD CONSTRAINT "WorkMethod_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkMethod" ADD CONSTRAINT "WorkMethod_partId_fkey" FOREIGN KEY ("partId") REFERENCES "ProgramPart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_methodId_fkey" FOREIGN KEY ("methodId") REFERENCES "WorkMethod"("id") ON DELETE CASCADE ON UPDATE CASCADE;
