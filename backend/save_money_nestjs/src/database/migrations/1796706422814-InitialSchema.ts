import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The schema the app had before Pawnwise: users, roles, bills, bill documents and birthdays.
 *
 * A database that was created earlier by TypeORM `synchronize` already has these tables.
 * Mark this migration as applied there instead of running it (see DOCKER.md, "Database migrations").
 */
export class InitialSchema1796706422814 implements MigrationInterface {
  name = 'InitialSchema1796706422814';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE \`roles\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, UNIQUE INDEX \`IDX_648e3f5447f725579d7d4ffdfb\` (\`name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE \`bill_documents\` (\`id\` int NOT NULL AUTO_INCREMENT, \`originalName\` varchar(512) NOT NULL, \`storedName\` varchar(512) NOT NULL, \`mimeType\` varchar(128) NOT NULL, \`sizeBytes\` int NOT NULL, \`uploadedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`billId\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE \`bills\` (\`id\` int NOT NULL AUTO_INCREMENT, \`billDate\` datetime NULL, \`name\` varchar(255) NOT NULL, \`amount\` double NULL, \`totalDebt\` double NULL, \`actualDebt\` double NULL, \`totalBalance\` double NULL, \`remainingAmount\` double NULL, \`gap\` double NULL, \`isChecked\` tinyint NOT NULL DEFAULT 0, \`position\` int NULL, \`userId\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE \`birthdays\` (\`id\` int NOT NULL AUTO_INCREMENT, \`full_name\` varchar(120) NOT NULL, \`birth_date\` date NOT NULL, \`notes\` text NULL, \`photo_url\` varchar(500) NULL, \`stored_photo\` varchar(260) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`userId\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE \`users\` (\`id\` int NOT NULL AUTO_INCREMENT, \`username\` varchar(255) NOT NULL, \`password\` varchar(255) NOT NULL, \`email\` varchar(255) NOT NULL, UNIQUE INDEX \`IDX_fe0bb3f6520ee0469504521e71\` (\`username\`), UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE \`users_roles\` (\`ID\` int NOT NULL, \`role_id\` int NOT NULL, INDEX \`IDX_f071e1ca721a9838805ddbaf84\` (\`ID\`), INDEX \`IDX_1cf664021f00b9cc1ff95e17de\` (\`role_id\`), PRIMARY KEY (\`ID\`, \`role_id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`ALTER TABLE \`bill_documents\` ADD CONSTRAINT \`FK_58a91e54ff03d3ee75ab38ccb84\` FOREIGN KEY (\`billId\`) REFERENCES \`bills\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE \`bills\` ADD CONSTRAINT \`FK_dd941796f5112bc83a7bf499f86\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE \`birthdays\` ADD CONSTRAINT \`FK_b6a36bb8d38c85e187ffe774cb8\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE \`users_roles\` ADD CONSTRAINT \`FK_f071e1ca721a9838805ddbaf847\` FOREIGN KEY (\`ID\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE`);
    await queryRunner.query(`ALTER TABLE \`users_roles\` ADD CONSTRAINT \`FK_1cf664021f00b9cc1ff95e17de4\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`users_roles\` DROP FOREIGN KEY \`FK_1cf664021f00b9cc1ff95e17de4\``);
    await queryRunner.query(`ALTER TABLE \`users_roles\` DROP FOREIGN KEY \`FK_f071e1ca721a9838805ddbaf847\``);
    await queryRunner.query(`ALTER TABLE \`birthdays\` DROP FOREIGN KEY \`FK_b6a36bb8d38c85e187ffe774cb8\``);
    await queryRunner.query(`ALTER TABLE \`bills\` DROP FOREIGN KEY \`FK_dd941796f5112bc83a7bf499f86\``);
    await queryRunner.query(`ALTER TABLE \`bill_documents\` DROP FOREIGN KEY \`FK_58a91e54ff03d3ee75ab38ccb84\``);
    await queryRunner.query(`DROP INDEX \`IDX_1cf664021f00b9cc1ff95e17de\` ON \`users_roles\``);
    await queryRunner.query(`DROP INDEX \`IDX_f071e1ca721a9838805ddbaf84\` ON \`users_roles\``);
    await queryRunner.query(`DROP TABLE \`users_roles\``);
    await queryRunner.query(`DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``);
    await queryRunner.query(`DROP INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\``);
    await queryRunner.query(`DROP TABLE \`users\``);
    await queryRunner.query(`DROP TABLE \`birthdays\``);
    await queryRunner.query(`DROP TABLE \`bills\``);
    await queryRunner.query(`DROP TABLE \`bill_documents\``);
    await queryRunner.query(`DROP INDEX \`IDX_648e3f5447f725579d7d4ffdfb\` ON \`roles\``);
    await queryRunner.query(`DROP TABLE \`roles\``);
  }
}
