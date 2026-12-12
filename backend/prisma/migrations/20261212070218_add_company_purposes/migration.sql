-- CreateEnum
CREATE TYPE "BusinessPurpose" AS ENUM ('BUYER', 'SELLER', 'COLLABORATOR');

-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "purposes" "BusinessPurpose"[] DEFAULT ARRAY[]::"BusinessPurpose"[];
