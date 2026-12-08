import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/entities/role.entity';
import { Bill } from '../bills/entities/bill.entity';
import { Goal } from '../goals/entities/goal.entity';
import { Move } from '../goals/entities/move.entity';

/**
 * DatabaseSeeder — runs once after the app boots and TypeORM has synced the schema.
 * Mirrors the behaviour of Spring Boot's import.sql with INSERT IGNORE:
 * every upsert is idempotent — safe to run on every startup.
 */
@Injectable()
export class DatabaseSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseSeeder.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,

    @InjectRepository(Bill)
    private readonly billRepository: Repository<Bill>,

    @InjectRepository(Goal)
    private readonly goalRepository: Repository<Goal>,

    @InjectRepository(Move)
    private readonly moveRepository: Repository<Move>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Skip seeding in test environment
    if (process.env.NODE_ENV === 'test') return;

    this.logger.log('Running database seed...');
    await this.seedRoles();
    await this.seedUsers();
    await this.seedBills();
    // Demo goals are for local development only.
    if (process.env.NODE_ENV !== 'production') await this.seedGoals();
    this.logger.log('Database seed complete.');
  }

  // ── Roles ───────────────────────────────────────────────────────────────────
  // Mirrors: INSERT IGNORE INTO roles (name) VALUES ('ROLE_ADMIN'), ('ROLE_USER')
  private async seedRoles(): Promise<void> {
    const roleNames = ['ROLE_ADMIN', 'ROLE_USER'];

    for (const name of roleNames) {
      const exists = await this.roleRepository.findOne({ where: { name } });
      if (!exists) {
        await this.roleRepository.save(this.roleRepository.create({ name }));
        this.logger.log(`Created role: ${name}`);
      }
    }
  }

  // ── Users ───────────────────────────────────────────────────────────────────
  // Mirrors: INSERT IGNORE INTO users + users_roles for the default admin user
  private async seedUsers(): Promise<void> {
    const existing = await this.userRepository.findOne({
      where: { username: 'vega178' },
    });
    if (existing) return;

    const adminRole = await this.roleRepository.findOne({ where: { name: 'ROLE_ADMIN' } });
    const userRole  = await this.roleRepository.findOne({ where: { name: 'ROLE_USER' } });

    // Password hash from import.sql — already BCrypt-hashed, used as-is
    const user = this.userRepository.create({
      email: 'estebanvegapatio@gmail.com',
      username: 'vega178',
      password: '$2a$10$84M.u0./Kdo.2Eq2idjhCeE21.6bYBdpQ7tRkpMMc2UI8qbMYtVpm',
      roles: [adminRole, userRole].filter(Boolean),
    });

    await this.userRepository.save(user);
    this.logger.log('Created default user: vega178');
  }

  // ── Bills ───────────────────────────────────────────────────────────────────
  // Mirrors: INSERT IGNORE INTO bills for the default user
  private async seedBills(): Promise<void> {
    const user = await this.userRepository.findOne({ where: { username: 'vega178' } });
    if (!user) return;

    const existingCount = await this.billRepository.count({ where: { user: { id: user.id } } });
    if (existingCount > 0) return; // already seeded

    const billDate = new Date('2024-01-30');
    const totalBalance = 5503591;

    const seedBills = [
      { name: 'Servicios Publicos',    amount: 276293,  totalDebt: 276293  },
      { name: 'Comida',                amount: 800000,  totalDebt: 800000  },
      { name: 'Tigo Home',             amount: 78802,   totalDebt: 78802   },
      { name: 'Tigo Phone',            amount: 78802,   totalDebt: 78802   },
      { name: 'Chamo Spotify',         amount: 78802,   totalDebt: 78802   },
      { name: 'Funeraria San Vicente', amount: 78802,   totalDebt: 78802   },
      { name: 'Credito avevillas',     amount: 1179000, totalDebt: 31000000 },
      { name: 'Couta harold',          amount: 1000000, totalDebt: 12000000 },
      { name: 'Intereses Harold',      amount: 1000000, totalDebt: 12000000 },
      { name: 'Tarjetas de credito',   amount: 1000000, totalDebt: 12000000 },
    ];

    for (let i = 0; i < seedBills.length; i++) {
      const { name, amount, totalDebt } = seedBills[i];
      await this.billRepository.save(
        this.billRepository.create({
          user,
          billDate,
          name,
          amount,
          totalDebt,
          actualDebt: 0,
          totalBalance,
          remainingAmount: 0,
          gap: 0,
          isChecked: false,
          position: i,
        }),
      );
    }

    this.logger.log(`Seeded ${seedBills.length} bills for user vega178`);
  }

  // ── Goals ───────────────────────────────────────────────────────────────────
  // Local development data: three goals at different ranks, with weekly moves.
  private async seedGoals(): Promise<void> {
    const user = await this.userRepository.findOne({ where: { username: 'vega178' } });
    if (!user) return;

    const existingCount = await this.goalRepository.count({ where: { userId: user.id } });
    if (existingCount > 0) return; // already seeded

    const weeksAgo = (n: number) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - n * 7);
      return d.toISOString().slice(0, 10);
    };

    const seedGoals = [
      { name: 'Emergency fund', targetAmount: 6000000, weekly: 150000, weeks: 14, status: 'active' as const, kind: 'castle' as const },
      { name: 'New laptop',     targetAmount: 4500000, weekly: 250000, weeks: 10, status: 'active' as const, kind: 'standard' as const },
      { name: 'Trip to Cartagena', targetAmount: 1200000, weekly: 200000, weeks: 6, status: 'promoted' as const, kind: 'standard' as const },
    ];

    for (const g of seedGoals) {
      const goal = await this.goalRepository.save(
        this.goalRepository.create({
          userId: user.id,
          name: g.name,
          targetAmount: g.targetAmount,
          currency: 'COP',
          targetDate: null,
          status: g.status,
          kind: g.kind,
        }),
      );
      for (let w = g.weeks; w >= 1; w--) {
        await this.moveRepository.save(
          this.moveRepository.create({ goalId: goal.id, amount: g.weekly, source: 'manual', date: weeksAgo(w) }),
        );
      }
    }

    this.logger.log(`Seeded ${seedGoals.length} goals for user vega178`);
  }
}
