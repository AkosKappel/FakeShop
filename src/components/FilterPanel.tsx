import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { LuStar } from 'react-icons/lu';

import type { ProductSummary } from '../lib/api';
import { brandsOf, categoryName, countBy, type Filters } from '../lib/catalog';

/** URL search param changes; `null` removes the param. */
export type Changes = Record<string, string | string[] | null>;

const BRANDS_SHOWN = 8;

interface FilterPanelProps {
  filters: Filters;
  /** Products matching the category and search, before the other filters. */
  pool: ProductSummary[];
  slug?: string;
  params: URLSearchParams;
  update: (changes: Changes) => void;
}

export default function FilterPanel({
  filters,
  pool,
  slug,
  params,
  update,
}: FilterPanelProps) {
  const [showAllBrands, setShowAllBrands] = useState(false);
  const ratingName = useId();
  const brands = brandsOf(pool);
  const brandCounts = countBy(pool, (p) => p.brand);
  const categoryCounts = countBy(pool, (p) => p.category);
  const visibleBrands = showAllBrands ? brands : brands.slice(0, BRANDS_SHOWN);
  // Another category is another list, so it starts at its first page.
  const kept = new URLSearchParams(params);
  kept.delete('page');
  const query = kept.size > 0 ? `?${kept}` : '';

  const applyPrice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    update({ min: String(data.get('min')), max: String(data.get('max')) });
  };

  const toggleBrand = (brand: string) =>
    update({
      brand: filters.brands.includes(brand)
        ? filters.brands.filter((b) => b !== brand)
        : [...filters.brands, brand],
    });

  const heading = 'mb-3 text-sm font-bold';
  const option =
    'flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800';
  const checkbox = 'size-4 accent-brand-600';

  return (
    <div className="space-y-7">
      <section>
        <h2 className={heading}>Category</h2>
        {slug ? (
          <Link to={`/products${query}`} className="link text-sm">
            ← All categories
          </Link>
        ) : (
          <ul className="max-h-64 space-y-0.5 overflow-y-auto">
            {[...categoryCounts]
              .sort((a, b) =>
                categoryName(a[0]).localeCompare(categoryName(b[0]))
              )
              .map(([category, count]) => (
                <li key={category}>
                  <Link to={`/category/${category}${query}`} className={option}>
                    <span className="flex-1">{categoryName(category)}</span>
                    <span className="text-xs text-zinc-500">{count}</span>
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className={heading}>Price</h2>
        <form
          key={`${filters.minPrice}-${filters.maxPrice}`}
          onSubmit={applyPrice}
          className="flex items-end gap-2"
        >
          <label className="flex-1 text-xs text-zinc-600 dark:text-zinc-400">
            Min ($)
            <input
              name="min"
              type="number"
              min={0}
              inputMode="decimal"
              defaultValue={filters.minPrice}
              className="field mt-1 h-10"
            />
          </label>
          <label className="flex-1 text-xs text-zinc-600 dark:text-zinc-400">
            Max ($)
            <input
              name="max"
              type="number"
              min={0}
              inputMode="decimal"
              defaultValue={filters.maxPrice}
              className="field mt-1 h-10"
            />
          </label>
          <button type="submit" className="btn-secondary h-10 px-4">
            Go
          </button>
        </form>
      </section>

      <section>
        <h2 className={heading}>Customer rating</h2>
        <div className="space-y-0.5">
          {[undefined, 4.5, 4, 3].map((rating) => (
            <label key={rating ?? 'any'} className={option}>
              <input
                type="radio"
                name={ratingName}
                className={checkbox}
                checked={filters.minRating === rating}
                onChange={() =>
                  update({ rating: rating ? String(rating) : null })
                }
              />
              {rating ? (
                <span className="flex items-center gap-1">
                  {rating}
                  <LuStar
                    className="size-3.5 fill-amber-400 text-amber-400"
                    aria-label="stars"
                  />
                  & up
                </span>
              ) : (
                'Any rating'
              )}
            </label>
          ))}
        </div>
      </section>

      <section>
        <h2 className={heading}>Availability</h2>
        <label className={option}>
          <input
            type="checkbox"
            className={checkbox}
            checked={filters.inStock}
            onChange={() => update({ stock: filters.inStock ? null : '1' })}
          />
          In stock only
        </label>
        <label className={option}>
          <input
            type="checkbox"
            className={checkbox}
            checked={filters.onSale}
            onChange={() => update({ sale: filters.onSale ? null : '1' })}
          />
          On sale
        </label>
      </section>

      {brands.length > 0 && (
        <section>
          <h2 className={heading}>Brand</h2>
          <div className="space-y-0.5">
            {visibleBrands.map((brand) => (
              <label key={brand} className={option}>
                <input
                  type="checkbox"
                  className={checkbox}
                  checked={filters.brands.includes(brand)}
                  onChange={() => toggleBrand(brand)}
                />
                <span className="flex-1">{brand}</span>
                <span className="text-xs text-zinc-500">
                  {brandCounts.get(brand)}
                </span>
              </label>
            ))}
          </div>
          {brands.length > BRANDS_SHOWN && (
            <button
              type="button"
              className="link mt-2 cursor-pointer px-2 text-sm"
              onClick={() => setShowAllBrands(!showAllBrands)}
            >
              {showAllBrands
                ? 'Show fewer'
                : `Show all ${brands.length} brands`}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
