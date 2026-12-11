import { inputClass, primaryButtonClass, secondaryButtonClass } from "../utils/ui";

const categories = ["", "concert", "conference", "sports", "theatre", "other"];

export default function SearchFilters({ filters, onChange, onApply, onClear }) {
  const update = (field) => (event) => onChange({ ...filters, [field]: event.target.value });

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-soft sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input
          aria-label="Search by event name"
          value={filters.name}
          onChange={update("name")}
          placeholder="Search by name"
          className={inputClass}
        />
        <input
          aria-label="Search by venue"
          value={filters.venue}
          onChange={update("venue")}
          placeholder="Search by venue"
          className={inputClass}
        />
        <select value={filters.category} onChange={update("category")} className={inputClass}>
          {categories.map((category) => (
            <option key={category} value={category} className="bg-surface capitalize text-ink">
              {category === "" ? "All categories" : category}
            </option>
          ))}
        </select>
        <label className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted">
          From
          <input
            aria-label="Start date"
            type="date"
            value={filters.dateFrom}
            onChange={update("dateFrom")}
            className={inputClass}
          />
        </label>
        <label className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted">
          To
          <input
            aria-label="End date"
            type="date"
            value={filters.dateTo}
            onChange={update("dateTo")}
            className={inputClass}
          />
        </label>
        <div className="flex gap-2">
          <input
            aria-label="Minimum price in rupees"
            type="number"
            min="0"
            step="0.01"
            value={filters.priceMin}
            onChange={update("priceMin")}
            placeholder="Min price"
            className={inputClass}
          />
          <input
            aria-label="Maximum price in rupees"
            type="number"
            min="0"
            step="0.01"
            value={filters.priceMax}
            onChange={update("priceMax")}
            placeholder="Max price"
            className={inputClass}
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={onApply} className={primaryButtonClass}>
          Apply filters
        </button>
        <button onClick={onClear} className={secondaryButtonClass}>
          Clear
        </button>
      </div>
    </section>
  );
}
