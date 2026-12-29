-- Add email verification timestamp to existing users.
ALTER TABLE `User`
ADD COLUMN `emailVerifiedAt` DATETIME(3) NULL;

-- Preserve access for users registered before email verification.
UPDATE `User`
SET `emailVerifiedAt` = `createdAt`
WHERE `emailVerifiedAt` IS NULL;

-- Store hashed, single-use email verification tokens.
CREATE TABLE `EmailVerificationToken` (
    `id` VARCHAR(30) NOT NULL,
    `userId` VARCHAR(30) NOT NULL,
    `tokenHash` VARCHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `EmailVerificationToken_tokenHash_key` (`tokenHash`),
    INDEX `EmailVerificationToken_userId_idx` (`userId`),
    INDEX `EmailVerificationToken_expiresAt_idx` (`expiresAt`),

    PRIMARY KEY (`id`),

    CONSTRAINT `EmailVerificationToken_userId_fkey`
    FOREIGN KEY (`userId`) REFERENCES `User` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Persistent rate limit counters.
CREATE TABLE `RateLimit` (
    `id` VARCHAR(30) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 0,
    `windowStart` DATETIME(3) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `RateLimit_key_key` (`key`),
    INDEX `RateLimit_expiresAt_idx` (`expiresAt`),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
