import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ReadStream } from 'fs';
import { Bill } from './entities/bill.entity';
import { BillDocument } from './entities/bill-document.entity';
import { User } from '../users/entities/user.entity';
import { CreateBillDto } from './dto/create-bill.dto';
import { UpdateBillDto } from './dto/update-bill.dto';
import { IBillsService } from './interfaces/bills-service.interface';
import { FileStorageService } from './services/file-storage.service';

// Mirrors BillServiceImpl.java — full port of all methods
@Injectable()
export class BillsService implements IBillsService {
  constructor(
    @InjectRepository(Bill)
    private readonly billRepository: Repository<Bill>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(BillDocument)
    private readonly documentRepository: Repository<BillDocument>,

    private readonly fileStorageService: FileStorageService,
  ) {}

  // Mirrors BillServiceImpl.findAll()
  async findAll(): Promise<Bill[]> {
    return this.billRepository.find();
  }

  // Mirrors BillServiceImpl.findById()
  async findById(id: number): Promise<Bill> {
    const bill = await this.billRepository.findOne({ where: { id } });
    if (!bill) throw new NotFoundException(`Bill with id ${id} not found`);
    return bill;
  }

  /** Load a bill with its user relation — used for ownership checks. */
  async findByIdWithUser(id: number): Promise<Bill> {
    const bill = await this.billRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!bill) throw new NotFoundException(`Bill with id ${id} not found`);
    return bill;
  }

  /**
   * Throws ForbiddenException if the requesting user does not own the bill.
   * Admins can always access any resource.
   */
  async assertBillOwnership(billId: number, requestingUserId: number, isAdmin: boolean): Promise<Bill> {
    const bill = await this.findByIdWithUser(billId);
    if (!isAdmin && bill.user?.id !== requestingUserId) {
      throw new ForbiddenException('You do not have permission to access this bill.');
    }
    return bill;
  }

  /**
   * Throws ForbiddenException if the requesting user does not own the bill
   * that the document belongs to.
   */
  async assertDocumentOwnership(billId: number, requestingUserId: number, isAdmin: boolean): Promise<void> {
    await this.assertBillOwnership(billId, requestingUserId, isAdmin);
  }

  async create(dto: CreateBillDto): Promise<Bill> {
    const bill = this.billRepository.create({
      ...dto,
      billDate: dto.billDate ? new Date(dto.billDate) : undefined,
    });
    return this.billRepository.save(bill);
  }

  async createForUser(userId: number, dto: CreateBillDto): Promise<Bill> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User with id ${userId} not found`);

    const bill = this.billRepository.create({
      ...dto,
      billDate: dto.billDate ? new Date(dto.billDate) : undefined,
      user,
    });
    return this.billRepository.save(bill);
  }

  async update(id: number, dto: UpdateBillDto): Promise<Bill> {
    const bill = await this.findById(id);

    if (dto.billDate !== undefined) bill.billDate = new Date(dto.billDate);
    if (dto.name !== undefined) bill.name = dto.name;
    if (dto.amount !== undefined) bill.amount = dto.amount;
    if (dto.totalDebt !== undefined) bill.totalDebt = dto.totalDebt;
    if (dto.actualDebt !== undefined) bill.actualDebt = dto.actualDebt;
    if (dto.totalBalance !== undefined) bill.totalBalance = dto.totalBalance;
    if (dto.remainingAmount !== undefined) bill.remainingAmount = dto.remainingAmount;
    if (dto.isChecked !== undefined) bill.isChecked = dto.isChecked;

    return this.billRepository.save(bill);
  }

  async remove(id: number): Promise<void> {
    const bill = await this.findById(id);
    await this.billRepository.remove(bill);
  }

  async getBillsByUserId(userId: number): Promise<Bill[]> {
    const bills = await this.billRepository.find({
      where: { user: { id: userId } },
      relations: ['user'],
    });

    // Sort by position (nulls last), then by billDate 
    bills.sort((a, b) => {
      const posA = a.position ?? Number.MAX_SAFE_INTEGER;
      const posB = b.position ?? Number.MAX_SAFE_INTEGER;
      if (posA !== posB) return posA - posB;
      return new Date(a.billDate).getTime() - new Date(b.billDate).getTime();
    });

    // Compute actualDebt and remainingAmount cumulatively per month/year
    const cumulativePerMonth = new Map<string, number>();

    for (const bill of bills) {
      const d = new Date(bill.billDate);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;

      console.log('cumulativePerMonth before:', cumulativePerMonth.get(key) ?? 0);
      console.log(`Processing bill ${bill.id} (${bill.name}) with amount ${bill.amount} on ${bill.billDate}`);

      const cumulative = (cumulativePerMonth.get(key) ?? 0) + bill.amount;
      cumulativePerMonth.set(key, cumulative);

      bill.actualDebt = bill.totalDebt - bill.amount;
      bill.remainingAmount = bill.totalBalance - cumulative;
    }

    return bills;
  }

  /**
   * Persist a new ordering. Every id must belong to the requesting user
   * (unless admin); ownership is checked for all ids before anything is written.
   */
  async reorderBills(orderedIds: number[], requestingUserId: number, isAdmin: boolean): Promise<void> {
    if (orderedIds.length === 0) return;

    const bills = await this.billRepository.find({
      where: { id: In(orderedIds) },
      relations: ['user'],
    });

    if (!isAdmin && bills.some((b) => b.user?.id !== requestingUserId)) {
      throw new ForbiddenException('You do not have permission to reorder one or more of these bills.');
    }

    const byId = new Map(bills.map((b) => [b.id, b]));
    const toSave: Bill[] = [];
    orderedIds.forEach((billId, index) => {
      const bill = byId.get(billId);
      if (bill) {
        bill.position = index;
        toSave.push(bill);
      }
    });
    await this.billRepository.save(toSave);
  }

  // ── Document management ───────────────────────────────────────────────────────────────────────────

  /** Return all documents linked to a bill. */
  async getDocumentsByBillId(billId: number): Promise<BillDocument[]> {
    await this.findById(billId); // ensure bill exists
    return this.documentRepository.find({ where: { bill: { id: billId } } });
  }

  /**
   * Validate, store the file on disk, and persist metadata to bill_documents.
   * Call this AFTER the bill has been created so billId is available.
   */
  async attachDocument(
    billId: number,
    file: Express.Multer.File,
  ): Promise<BillDocument> {
    const bill = await this.findById(billId);
    const { storedName } = this.fileStorageService.store(file);

    const doc = this.documentRepository.create({
      bill,
      originalName: file.originalname,
      storedName,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    });
    return this.documentRepository.save(doc);
  }

  /**
   * Replace an existing document: delete the old file from disk, write the new
   * one, and update the DB row — keeping the same document ID.
   */
  async replaceDocument(
    billId: number,
    docId: number,
    file: Express.Multer.File,
  ): Promise<BillDocument> {
    const doc = await this.documentRepository.findOne({
      where: { id: docId, bill: { id: billId } },
    });
    if (!doc) throw new NotFoundException(`Document ${docId} not found on bill ${billId}`);

    // Remove old file before writing the new one
    this.fileStorageService.delete(doc.storedName);

    const { storedName } = this.fileStorageService.store(file);
    doc.originalName = file.originalname;
    doc.storedName   = storedName;
    doc.mimeType     = file.mimetype;
    doc.sizeBytes    = file.size;
    return this.documentRepository.save(doc);
  }

  /** Delete a document record and its file from disk. */
  async removeDocument(billId: number, docId: number): Promise<void> {
    const doc = await this.documentRepository.findOne({
      where: { id: docId, bill: { id: billId } },
    });
    if (!doc) throw new NotFoundException(`Document ${docId} not found on bill ${billId}`);
    this.fileStorageService.delete(doc.storedName);
    await this.documentRepository.remove(doc);
  }

  /**
   * Open a read-stream for a document file.
   * The controller pipes this straight into the HTTP response.
   */
  async streamDocument(
    billId: number,
    docId: number,
  ): Promise<{ stream: ReadStream; doc: BillDocument }> {
    const doc = await this.documentRepository.findOne({
      where: { id: docId, bill: { id: billId } },
    });
    if (!doc) throw new NotFoundException(`Document ${docId} not found on bill ${billId}`);
    const stream = this.fileStorageService.createStream(doc.storedName);
    return { stream, doc };
  }

  /**
   * getAnalytics — aggregates all dashboard metrics from the bills table.
   *
   * Returned shape:
   *  - spendingByCard        : totals per credit-card keyword group
   *  - spendingBySubscription: totals per subscription keyword group
   *  - remainingByMonth      : final remainingAmount per month/year bucket
   *  - yearlyBreakdown       : total spend + % contribution per year
   *  - recentBills           : 5 most-recent bills sorted by date desc
   *  - currentMonthTotal     : sum of amount for the running calendar month
   *  - previousMonthTotal    : sum of amount for the previous calendar month
   *  - monthOverMonthPct     : % change between the two months
   */
  async getAnalytics(userId: number) {
    // Reuse the enriched list (actualDebt + remainingAmount already computed)
    const bills = await this.getBillsByUserId(userId);

    // ── Keyword maps ────────────────────────────────────────────────────────
    const CARD_KEYWORDS: Record<string, string[]> = {
      Rappi:      ['rappi'],
      Falabella:  ['falabella'],
      Davivienda: ['davivienda'],
    };
    const SUB_KEYWORDS: Record<string, string[]> = {
      Spotify: ['spotify'],
      Amazon:  ['amazon'],
      Disney:  ['disney'],
      Netflix: ['netflix'],
      Tigo:    ['tigo'],
    };

    const matchKeywords = (name: string, keywords: string[]): boolean =>
      keywords.some((kw) => name.toLowerCase().includes(kw));

    // ── 1. Spending by card ──────────────────────────────────────────────────
    const spendingByCard = Object.entries(CARD_KEYWORDS).map(([label, kws]) => ({
      name: label,
      total: bills
        .filter((b) => matchKeywords(b.name, kws))
        .reduce((sum, b) => sum + (b.amount ?? 0), 0),
    }));

    // ── 2. Spending by subscription ──────────────────────────────────────────
    const spendingBySubscription = Object.entries(SUB_KEYWORDS).map(([label, kws]) => ({
      name: label,
      total: bills
        .filter((b) => matchKeywords(b.name, kws))
        .reduce((sum, b) => sum + (b.amount ?? 0), 0),
    }));

    // ── 3. Remaining amount per month/year ───────────────────────────────────
    // Bills are already sorted asc by date; iterate forward so the last write
    // per key is the final cumulative remainingAmount for that period.
    const remainingMap = new Map<string, { year: number; month: number; label: string; remainingAmount: number }>();
    for (const bill of bills) {
      const d   = new Date(bill.billDate);
      const yr  = d.getFullYear();
      const mo  = d.getMonth() + 1;
      const key = `${yr}-${mo}`;
      remainingMap.set(key, {
        year:            yr,
        month:           mo,
        label:           `${d.toLocaleString('en-US', { month: 'short' })} ${yr}`,
        remainingAmount: bill.remainingAmount ?? 0,
      });
    }
    const remainingByMonth = Array.from(remainingMap.values()).sort(
      (a, b) => a.year !== b.year ? a.year - b.year : a.month - b.month,
    );

    // ── 4. Yearly breakdown ──────────────────────────────────────────────────
    const yearTotals = new Map<number, number>();
    for (const bill of bills) {
      const yr = new Date(bill.billDate).getFullYear();
      yearTotals.set(yr, (yearTotals.get(yr) ?? 0) + (bill.amount ?? 0));
    }
    const grandTotal = Array.from(yearTotals.values()).reduce((s, v) => s + v, 0);
    const yearlyBreakdown = Array.from(yearTotals.entries())
      .sort(([a], [b]) => a - b)
      .map(([year, total]) => ({
        year,
        total,
        percentage: grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0,
      }));

    // ── 5. Recent bills ──────────────────────────────────────────────────────
    const recentBills = [...bills]
      .sort((a, b) => new Date(b.billDate).getTime() - new Date(a.billDate).getTime())
      .slice(0, 5)
      .map((b) => ({
        id:       b.id,
        name:     b.name,
        amount:   b.amount,
        billDate: b.billDate,
      }));

    // ── 6. Month-over-month ──────────────────────────────────────────────────
    const now  = new Date();
    const curY = now.getFullYear();
    const curM = now.getMonth() + 1;
    const prevY = curM === 1 ? curY - 1 : curY;
    const prevM = curM === 1 ? 12 : curM - 1;

    const sumMonth = (y: number, m: number) =>
      bills
        .filter((b) => {
          const d = new Date(b.billDate);
          return d.getFullYear() === y && d.getMonth() + 1 === m;
        })
        .reduce((s, b) => s + (b.amount ?? 0), 0);

    const currentMonthTotal  = sumMonth(curY, curM);
    const previousMonthTotal = sumMonth(prevY, prevM);
    const monthOverMonthPct  =
      previousMonthTotal > 0
        ? Math.round(((currentMonthTotal - previousMonthTotal) / previousMonthTotal) * 100)
        : 0;

    return {
      spendingByCard,
      spendingBySubscription,
      remainingByMonth,
      yearlyBreakdown,
      recentBills,
      currentMonthTotal,
      previousMonthTotal,
      monthOverMonthPct,
    };
  }
}
