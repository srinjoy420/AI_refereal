/*
  Warnings:

  - Added the required column `updatedAt` to the `GeneratedMessage` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "GeneratedMessage" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;
