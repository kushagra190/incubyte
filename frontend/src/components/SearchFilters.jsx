import { Button, Input, Select } from "./ui";
import { formatCategory } from "../utils/format";

const defaultCategories = [
  { category: "concert", label: "Music" },
  { category: "comedy", label: "Comedy" },
  { category: "theatre", label: "Theatre" },
  { category: "sports", label: "Sports" },
  { category: "workshop", label: "Workshops" },
  { category: "festival", label: "Festivals" },
  { category: "conference", label: "Conference" },
  { category: "other", label: "Other" },
];

function getValidationError(filters) {
  if (filters.dateFrom && filters.dateTo && filters.dateTo < filters.dateFrom) {
    return "The end date must be on or after the start date.";
  }
  if (filters.priceMin && Number(filters.priceMin) < 0) {
    return "Minimum price cannot be below zero.";
  }
  if (filters.priceMax && Number(filters.priceMax) < 0) {
    return "Maximum price cannot be below zero.";
  }
  if (
    filters.priceMin !== "" &&
    filters.priceMax !== "" &&
    Number(filters.priceMax) < Number(filters.priceMin)
  ) {
    return "Maximum price must be greater than or equal to minimum price.";
  }
  return null;
}

export default function SearchFilters({
  filters,
  categories = [],
  onChange,
  onApply,
  onClear,
}) {
  const options = categories.length ? categories : defaultCategories;
  const validationError = getValidationError(filters);
  const update = (field) => (event) =>
    onChange({ ...filters, [field]: event.target.value });

  const submit = (event) => {
    event.preventDefault();
    if (!validationError) onApply();
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Event name"
          value={filters.name}
          onChange={update("name")}
          placeholder="Search events"
        />
        <Input
          label="Performer"
          value={filters.performer}
          onChange={update("performer")}
          placeholder="Artist or performer"
        />
        <Input
          label="Venue"
          value={filters.venue}
          onChange={update("venue")}
          placeholder="City or venue"
        />
        <Select
          label="Category"
          value={filters.category}
          onChange={update("category")}
        >
          <option value="">All categories</option>
          {options.map((item) => {
            const value = item.category ?? item.value;
            return (
              <option key={value} value={value}>
                {item.label ?? formatCategory(value)}
              </option>
            );
          })}
        </Select>
        <Input
          label="From date"
          type="date"
          value={filters.dateFrom}
          onChange={update("dateFrom")}
        />
        <Input
          label="To date"
          type="date"
          value={filters.dateTo}
          onChange={update("dateTo")}
        />
        <Input
          label="Minimum price (₹)"
          type="number"
          min="0"
          step="1"
          value={filters.priceMin}
          onChange={update("priceMin")}
          placeholder="No minimum"
        />
        <Input
          label="Maximum price (₹)"
          type="number"
          min="0"
          step="1"
          value={filters.priceMax}
          onChange={update("priceMax")}
          placeholder="No maximum"
        />
        <Select label="Sort by" value={filters.sort} onChange={update("sort")}>
          <option value="soonest">Soonest first</option>
          <option value="price-low">Price: low to high</option>
          <option value="price-high">Price: high to low</option>
          <option value="name">Event name</option>
        </Select>
      </div>
      {validationError && (
        <p role="alert" className="text-sm text-danger">
          {validationError}
        </p>
      )}
      <div className="flex gap-3">
        <Button type="submit" disabled={Boolean(validationError)}>
          Apply filters
        </Button>
        <Button variant="secondary" onClick={onClear}>
          Clear
        </Button>
      </div>
    </form>
  );
}
