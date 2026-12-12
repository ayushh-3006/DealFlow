-- CreateEnum
CREATE TYPE "ListingType" AS ENUM ('NEED', 'OFFER');

-- CreateEnum
CREATE TYPE "PriceBasis" AS ENUM ('PER_UNIT', 'PER_MONTH', 'PER_VEHICLE_PER_MONTH', 'TOTAL');

-- CreateEnum
CREATE TYPE "ConnectionStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "clerkUserId" TEXT,
    "name" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "employees" INTEGER NOT NULL,
    "yearsActive" INTEGER NOT NULL,
    "certifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "regionsServed" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Listing" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "type" "ListingType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "quantityValue" DOUBLE PRECISION,
    "quantityUnit" TEXT,
    "quantityPeriod" TEXT,
    "minOrderValue" DOUBLE PRECISION,
    "minOrderUnit" TEXT,
    "priceMinInr" DOUBLE PRECISION,
    "priceMaxInr" DOUBLE PRECISION,
    "priceBasis" "PriceBasis",
    "regions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "requiredCertifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConnectionRequest" (
    "id" TEXT NOT NULL,
    "senderCompanyId" TEXT NOT NULL,
    "receiverCompanyId" TEXT NOT NULL,
    "sourceListingId" TEXT NOT NULL,
    "targetListingId" TEXT NOT NULL,
    "matchScore" INTEGER NOT NULL,
    "matchSnapshot" JSONB NOT NULL,
    "introMessage" TEXT NOT NULL,
    "status" "ConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConnectionRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Company_clerkUserId_key" ON "Company"("clerkUserId");

-- CreateIndex
CREATE INDEX "Company_industry_idx" ON "Company"("industry");

-- CreateIndex
CREATE INDEX "Company_state_city_idx" ON "Company"("state", "city");

-- CreateIndex
CREATE INDEX "Listing_companyId_type_isActive_idx" ON "Listing"("companyId", "type", "isActive");

-- CreateIndex
CREATE INDEX "Listing_type_category_isActive_idx" ON "Listing"("type", "category", "isActive");

-- CreateIndex
CREATE INDEX "ConnectionRequest_receiverCompanyId_status_idx" ON "ConnectionRequest"("receiverCompanyId", "status");

-- CreateIndex
CREATE INDEX "ConnectionRequest_senderCompanyId_status_idx" ON "ConnectionRequest"("senderCompanyId", "status");

-- CreateIndex
CREATE INDEX "ConnectionRequest_sourceListingId_idx" ON "ConnectionRequest"("sourceListingId");

-- CreateIndex
CREATE INDEX "ConnectionRequest_targetListingId_idx" ON "ConnectionRequest"("targetListingId");

-- CreateIndex
CREATE UNIQUE INDEX "ConnectionRequest_senderCompanyId_receiverCompanyId_sourceL_key" ON "ConnectionRequest"("senderCompanyId", "receiverCompanyId", "sourceListingId", "targetListingId");

-- AddForeignKey
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectionRequest" ADD CONSTRAINT "ConnectionRequest_senderCompanyId_fkey" FOREIGN KEY ("senderCompanyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectionRequest" ADD CONSTRAINT "ConnectionRequest_receiverCompanyId_fkey" FOREIGN KEY ("receiverCompanyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectionRequest" ADD CONSTRAINT "ConnectionRequest_sourceListingId_fkey" FOREIGN KEY ("sourceListingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectionRequest" ADD CONSTRAINT "ConnectionRequest_targetListingId_fkey" FOREIGN KEY ("targetListingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
