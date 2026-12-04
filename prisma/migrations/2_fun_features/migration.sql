-- CreateEnum
CREATE TYPE "CouponKind" AS ENUM ('PERCENT', 'FIXED', 'FREE_ITEM');

-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "classified" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "couponCode" TEXT,
ADD COLUMN     "discount" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Coupon" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "kind" "CouponKind" NOT NULL,
    "value" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "freeItemCode" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "maxUses" INTEGER,
    "uses" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" SERIAL NOT NULL,
    "itemId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "blastRadius" INTEGER NOT NULL,
    "subtlety" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_code_key" ON "Coupon"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Review_itemId_userId_key" ON "Review"("itemId", "userId");

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Seed data: the classified product (unlocked with the Konami code) and two starter coupons.
-- ON CONFLICT keeps this safe if an admin already created rows with these codes.
INSERT INTO "Item" ("itemCode", "itemName", "price", "imageLocation", "flairText", "flairColorClass", "flairTextColorClass", "flairLink", "highYield", "classified")
VALUES ('BigRedButton', 'The Big Red Button', 999999999, '/img/index/nuke.gif', 'CLASSIFIED', 'bg-red-500', 'text-white', '#', true, true)
ON CONFLICT ("itemCode") DO NOTHING;

INSERT INTO "Coupon" ("code", "description", "kind", "value", "freeItemCode")
VALUES
  ('FALLOUT10', '10% off your entire arsenal', 'PERCENT', 10, NULL),
  ('NICK', 'A free Nick with any order', 'FREE_ITEM', 0, 'Nick')
ON CONFLICT ("code") DO NOTHING;
