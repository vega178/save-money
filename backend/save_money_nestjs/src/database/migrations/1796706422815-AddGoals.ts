import { MigrationInterface, QueryRunner } from 'typeorm';

/** Pawnwise goals: goal boards, their moves (including Castle withdrawals) and auto-move rules. */
export class AddGoals1796706422815 implements MigrationInterface {
  name = 'AddGoals1796706422815';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE \`moves\` (\`id\` int NOT NULL AUTO_INCREMENT, \`goalId\` int NOT NULL, \`amount\` double NOT NULL, \`source\` varchar(16) NOT NULL DEFAULT 'manual', \`date\` date NOT NULL, \`ruleId\` int NULL, \`note\` varchar(200) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_8ec22a8b90e51a68edb7ad3bf2\` (\`ruleId\`, \`date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE \`goals\` (\`id\` int NOT NULL AUTO_INCREMENT, \`userId\` int NOT NULL, \`name\` varchar(120) NOT NULL, \`targetAmount\` double NOT NULL, \`currency\` varchar(3) NOT NULL DEFAULT 'COP', \`targetDate\` date NULL, \`status\` varchar(16) NOT NULL DEFAULT 'active', \`kind\` varchar(16) NOT NULL DEFAULT 'standard', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE \`auto_move_rules\` (\`id\` int NOT NULL AUTO_INCREMENT, \`goalId\` int NOT NULL, \`amount\` double NOT NULL, \`frequency\` varchar(16) NOT NULL, \`weekday\` tinyint NULL, \`daysOfMonth\` text NULL, \`paused\` tinyint NOT NULL DEFAULT 0, \`pausedReason\` varchar(32) NULL, \`nextRunDate\` date NOT NULL, \`lastRunDate\` date NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_b0c2f0c05ccfa4ed5559564f2c\` (\`goalId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    await queryRunner.query(`ALTER TABLE \`moves\` ADD CONSTRAINT \`FK_b25b3a7cd29dacc8099c80596fb\` FOREIGN KEY (\`goalId\`) REFERENCES \`goals\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE \`goals\` ADD CONSTRAINT \`FK_57dd8a3fc26eb760d076bf8840e\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE \`auto_move_rules\` ADD CONSTRAINT \`FK_b0c2f0c05ccfa4ed5559564f2c7\` FOREIGN KEY (\`goalId\`) REFERENCES \`goals\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`auto_move_rules\` DROP FOREIGN KEY \`FK_b0c2f0c05ccfa4ed5559564f2c7\``);
    await queryRunner.query(`ALTER TABLE \`goals\` DROP FOREIGN KEY \`FK_57dd8a3fc26eb760d076bf8840e\``);
    await queryRunner.query(`ALTER TABLE \`moves\` DROP FOREIGN KEY \`FK_b25b3a7cd29dacc8099c80596fb\``);
    await queryRunner.query(`DROP INDEX \`IDX_b0c2f0c05ccfa4ed5559564f2c\` ON \`auto_move_rules\``);
    await queryRunner.query(`DROP TABLE \`auto_move_rules\``);
    await queryRunner.query(`DROP TABLE \`goals\``);
    await queryRunner.query(`DROP INDEX \`IDX_8ec22a8b90e51a68edb7ad3bf2\` ON \`moves\``);
    await queryRunner.query(`DROP TABLE \`moves\``);
  }
}
