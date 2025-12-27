/*
  Warnings:

  - The primary key for the `sessions` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `data` on the `sessions` table. All the data in the column will be lost.
  - You are about to drop the column `expiresAt` on the `sessions` table. All the data in the column will be lost.
  - You are about to drop the column `id` on the `sessions` table. All the data in the column will be lost.
  - You are about to alter the column `sid` on the `sessions` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - Added the required column `expire` to the `sessions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sess` to the `sessions` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "sessions_sid_key";

-- AlterTable
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_pkey",
DROP COLUMN "data",
DROP COLUMN "expiresAt",
DROP COLUMN "id",
ADD COLUMN     "expire" TIMESTAMPTZ(6) NOT NULL,
ADD COLUMN     "sess" JSONB NOT NULL,
ALTER COLUMN "sid" SET DATA TYPE VARCHAR(255),
ADD CONSTRAINT "sessions_pkey" PRIMARY KEY ("sid");
