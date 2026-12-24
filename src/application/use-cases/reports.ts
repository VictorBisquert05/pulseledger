import { calculateMonthlyBalance, MonthlyBalance, MonthlyBalanceInputSchema } from '../../domain/monthly-balance.js';
import { TransactionRepository } from '../ports/transaction-repository.js';

export async function getMonthlyBalanceUseCase(
  query: unknown,
  transactionRepo: TransactionRepository
): Promise<MonthlyBalance> {
  const input = MonthlyBalanceInputSchema.parse(query ?? {});
  const transactions = await transactionRepo.findAll({ currency: input.currency });
  return calculateMonthlyBalance(transactions, input);
}
