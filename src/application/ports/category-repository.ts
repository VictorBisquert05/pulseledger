import { Category, CreateCategoryInput, CategoryKind } from '../../domain/category.js';

export interface CategoryFilters {
  kind?: CategoryKind;
}

export interface CategoryRepository {
  create(category: Category): Promise<Category>;
  findById(id: string): Promise<Category | null>;
  findByNormalizedName(normalizedName: string): Promise<Category | null>;
  findAll(filters?: CategoryFilters): Promise<Category[]>;
  update(id: string, input: Partial<CreateCategoryInput>): Promise<Category | null>;
  delete(id: string): Promise<boolean>;
}
