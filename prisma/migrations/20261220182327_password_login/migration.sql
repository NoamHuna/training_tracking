/*
  Warnings:

  - You are about to drop the `LoginCode` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "LoginCode" DROP CONSTRAINT "LoginCode_userId_fkey";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "failedLogins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lockedUntil" TIMESTAMP(3),
ADD COLUMN     "passwordHash" TEXT;

-- DropTable
DROP TABLE "LoginCode";
