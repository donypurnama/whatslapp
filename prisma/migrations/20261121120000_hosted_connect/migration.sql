ALTER TABLE `ApiKey` ADD COLUMN `instanceId` VARCHAR(30) NULL;
ALTER TABLE `GatewayInstance` ADD COLUMN `connectedAt` DATETIME(3) NULL, ADD COLUMN `lastSeenAt` DATETIME(3) NULL;
CREATE INDEX `ApiKey_instanceId_idx` ON `ApiKey`(`instanceId`);
ALTER TABLE `ApiKey` ADD CONSTRAINT `ApiKey_instanceId_fkey` FOREIGN KEY (`instanceId`) REFERENCES `GatewayInstance`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE `ClientApp` (
  `id` VARCHAR(30) NOT NULL,
  `ownerAccountId` VARCHAR(30) NOT NULL,
  `ownerUserId` VARCHAR(30) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `logoUrl` VARCHAR(1000) NULL,
  `clientId` VARCHAR(80) NOT NULL,
  `clientSecretHash` VARCHAR(64) NOT NULL,
  `redirectUris` JSON NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `ClientApp_clientId_key`(`clientId`),
  INDEX `ClientApp_ownerAccountId_idx`(`ownerAccountId`),
  INDEX `ClientApp_ownerUserId_idx`(`ownerUserId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `ClientApp_ownerAccountId_fkey` FOREIGN KEY (`ownerAccountId`) REFERENCES `Account`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ClientAppGrant` (
  `id` VARCHAR(30) NOT NULL,
  `clientAppId` VARCHAR(30) NOT NULL,
  `instanceId` VARCHAR(30) NOT NULL,
  `userId` VARCHAR(30) NOT NULL,
  `apiKeyId` VARCHAR(30) NOT NULL,
  `revokedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `ClientAppGrant_apiKeyId_key`(`apiKeyId`),
  UNIQUE INDEX `ClientAppGrant_clientAppId_instanceId_key`(`clientAppId`, `instanceId`),
  INDEX `ClientAppGrant_userId_idx`(`userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `ClientAppGrant_clientAppId_fkey` FOREIGN KEY (`clientAppId`) REFERENCES `ClientApp`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `ClientAppGrant_instanceId_fkey` FOREIGN KEY (`instanceId`) REFERENCES `GatewayInstance`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ConnectAuthorizationCode` (
  `id` VARCHAR(30) NOT NULL,
  `codeHash` VARCHAR(64) NOT NULL,
  `clientAppId` VARCHAR(30) NOT NULL,
  `redirectUri` VARCHAR(1000) NOT NULL,
  `userId` VARCHAR(30) NOT NULL,
  `instanceId` VARCHAR(30) NOT NULL,
  `codeChallenge` VARCHAR(128) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `usedAt` DATETIME(3) NULL,
  `invalidatedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `ConnectAuthorizationCode_codeHash_key`(`codeHash`),
  INDEX `ConnectAuthorizationCode_expiresAt_idx`(`expiresAt`),
  INDEX `ConnectAuthorizationCode_clientAppId_userId_idx`(`clientAppId`, `userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `ConnectAuthorizationCode_clientAppId_fkey` FOREIGN KEY (`clientAppId`) REFERENCES `ClientApp`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `ConnectAuthorizationCode_instanceId_fkey` FOREIGN KEY (`instanceId`) REFERENCES `GatewayInstance`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `MessageIdempotency` (
  `id` VARCHAR(30) NOT NULL,
  `apiKeyId` VARCHAR(30) NOT NULL,
  `instanceId` VARCHAR(30) NOT NULL,
  `keyHash` VARCHAR(64) NOT NULL,
  `requestHash` VARCHAR(64) NOT NULL,
  `status` VARCHAR(20) NOT NULL,
  `response` JSON NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `MessageIdempotency_apiKeyId_instanceId_keyHash_key`(`apiKeyId`, `instanceId`, `keyHash`),
  INDEX `MessageIdempotency_expiresAt_idx`(`expiresAt`),
  PRIMARY KEY (`id`),
  CONSTRAINT `MessageIdempotency_instanceId_fkey` FOREIGN KEY (`instanceId`) REFERENCES `GatewayInstance`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
