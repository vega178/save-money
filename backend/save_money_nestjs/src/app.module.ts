import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { databaseConfig, jwtConfig } from './config/env.config';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { BillsModule } from './bills/bills.module';
import { BirthdaysModule } from './birthdays/birthdays.module';
import { GoalsModule } from './goals/goals.module';
import { InsightsModule } from './insights/insights.module';
import { Goal } from './goals/entities/goal.entity';
import { Move } from './goals/entities/move.entity';
import { DatabaseSeeder } from './database/database.seeder';
import { ENTITIES, MIGRATIONS } from './database/entities';
import { User } from './users/entities/user.entity';
import { Role } from './users/entities/role.entity';
import { Bill } from './bills/entities/bill.entity';
import { Birthday } from './birthdays/entities/birthday.entity';

@Module({
  imports: [
    // Rate limiting — 100 requests per minute globally (protects login/register brute-force)
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),

    // Cron jobs (daily auto-moves)
    ScheduleModule.forRoot(),

    // Load .env file — mirrors @Value("${...}") and application.properties
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig],
      envFilePath: '.env',
    }),

    // TypeORM setup — mirrors Spring Data JPA / application.properties
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get('database.host'),
        port: config.get<number>('database.port'),
        username: config.get('database.username'),
        password: config.get('database.password'),
        database: config.get('database.database'),
        entities: ENTITIES,
        migrations: MIGRATIONS,
        // Development and tests sync the schema from the entities. Production never syncs:
        // it applies pending migrations from src/database/migrations on startup instead.
        synchronize: process.env.NODE_ENV !== 'production',
        migrationsRun: process.env.NODE_ENV === 'production',
        logging: process.env.NODE_ENV !== 'production',
      }),
    }),

    UsersModule,
    AuthModule,
    BillsModule,
    BirthdaysModule,
    GoalsModule,
    InsightsModule,
    // Register entity repos needed by seeder
    TypeOrmModule.forFeature([User, Role, Bill, Birthday, Goal, Move]),
  ],
  providers: [
    DatabaseSeeder,
    // Apply ThrottlerGuard globally
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
