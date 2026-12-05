-- CreateTable
CREATE TABLE "DefconControl" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "overrideLevel" INTEGER,
    "countSince" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DefconControl_pkey" PRIMARY KEY ("id")
);

