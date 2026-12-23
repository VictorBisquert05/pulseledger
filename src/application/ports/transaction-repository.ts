import { Transaction, CreateTransactionInput } from '../../domain/transaction.js';

export interface TransactionFilters {
  type?: Transaction['type'];
  category?: string;
  currency?: Transaction['currency'];
  fromDate?: string;
  toDate?: string;
  subscriptionId?: string;
}

export interface TransactionRepository {
  create(transaction: Transaction): Promise<Transaction>;
  findById(id: string): Promise<Transaction | null>;
  findAll(filters?: TransactionFilters): Promise<Transaction[]>;
  update(id: string, input: Partial<CreateTransactionInput>): Promise<Transaction | null>;
  delete(id: string): Promise<boolean>;
}
