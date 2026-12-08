import { User } from '../users/entities/user.entity';
import { Role } from '../users/entities/role.entity';
import { Bill } from '../bills/entities/bill.entity';
import { BillDocument } from '../bills/entities/bill-document.entity';
import { Birthday } from '../birthdays/entities/birthday.entity';
import { Goal } from '../goals/entities/goal.entity';
import { Move } from '../goals/entities/move.entity';
import { AutoMoveRule } from '../goals/entities/auto-move-rule.entity';

/** Every TypeORM entity, shared by the app module and the migrations CLI data source. */
export const ENTITIES = [User, Role, Bill, BillDocument, Birthday, Goal, Move, AutoMoveRule];

/**
 * Migrations in the same form as the running code: .js from dist/, .ts through ts-node or jest.
 * (A *.{js,ts} pattern would also pick up the .d.ts files the build emits next to dist/ migrations.)
 */
const EXT = __filename.endsWith('.ts') ? 'ts' : 'js';
export const MIGRATIONS = [`${__dirname}/migrations/*.${EXT}`];
