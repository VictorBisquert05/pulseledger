import { Subscription, CreateSubscriptionInput } from '../../domain/subscription.js';

export interface SubscriptionFilters {
  status?: Subscription['status'];
  billingCycle?: Subscription['billingCycle'];
  category?: string;
}

export interface SubscriptionRepository {
  create(subscription: Subscription): Promise<Subscription>;
  findById(id: string): Promise<Subscription | null>;
  findAll(filters?: SubscriptionFilters): Promise<Subscription[]>;
  update(id: string, input: Partial<CreateSubscriptionInput>): Promise<Subscription | null>;
  delete(id: string): Promise<boolean>;
}
