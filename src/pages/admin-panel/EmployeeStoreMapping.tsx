import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronDown,
  Inbox,
  Link2,
  MapPin,
  Plus,
  Search,
  Store,
  Trash2,
  Undo2,
  UserRound,
  Users,
  X,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Static seed data (API wiring comes later)                           */
/* ------------------------------------------------------------------ */

type StoreType = "MAIN" | "SUB" | "COLD CHAIN";
type TypeFilter = "ALL" | StoreType;
type SortDir = "none" | "asc" | "desc";

interface StoreRow {
  id: number;
  name: string;
  district: string;
  type: StoreType;
}

interface Employee {
  id: string;
  name: string;
  designation: string;
  district: string;
}

interface Mapping {
  id: number;
  employeeId: string;
  storeId: number;
  addedOn: string;
}

const DISTRICTS = [
  "West Tripura",
  "Dhalai",
  "Gomati",
  "Khowai",
  "North Tripura",
  "Sipahijala",
  "South Tripura",
  "Unakoti",
];

const STORES: StoreRow[] = [
  { id: 1, name: "State Health And Family Welfare Society/CMS", district: "West Tripura", type: "MAIN" },
  { id: 2, name: "District Health And Family Welfare Society, Dhalai", district: "Dhalai", type: "MAIN" },
  { id: 3, name: "District Health And Family Welfare Society, Gomati", district: "Gomati", type: "MAIN" },
  { id: 4, name: "District Health And Family Welfare Society, Khowai", district: "Khowai", type: "MAIN" },
  { id: 5, name: "District Health And Family Welfare Society, North", district: "North Tripura", type: "MAIN" },
  { id: 6, name: "District Health And Family Welfare Society, Sipahijala", district: "Sipahijala", type: "MAIN" },
  { id: 7, name: "District Health And Family Welfare Society, South", district: "South Tripura", type: "MAIN" },
  { id: 8, name: "District Health And Family Welfare Society, Unakoti", district: "Unakoti", type: "MAIN" },
  { id: 9, name: "District Health And Family Welfare Society, West", district: "West Tripura", type: "MAIN" },
  { id: 10, name: "District Medical Store, North Tripura", district: "North Tripura", type: "MAIN" },
  { id: 11, name: "District Medicine Store, Gomati", district: "Gomati", type: "MAIN" },
  { id: 12, name: "District Medicine Store, South Tripura", district: "South Tripura", type: "MAIN" },
  { id: 13, name: "District Medical Store, West Tripura", district: "West Tripura", type: "MAIN" },
  { id: 14, name: "AGMC & GBP Hospital Store", district: "West Tripura", type: "SUB" },
  { id: 15, name: "CHC Store, Ambassa", district: "Dhalai", type: "SUB" },
  { id: 16, name: "SDH Store, Udaipur", district: "Gomati", type: "SUB" },
  { id: 17, name: "CHC Store, Kailashahar", district: "Unakoti", type: "SUB" },
  { id: 18, name: "District Vaccine Store, Khowai", district: "Khowai", type: "COLD CHAIN" },
  { id: 19, name: "State Vaccine Store, Agartala", district: "West Tripura", type: "COLD CHAIN" },
];

const EMPLOYEES: Employee[] = [
  { id: "EMP-1042", name: "Dr. Ayesha Debbarma", designation: "CHO", district: "Dhalai" },
  { id: "EMP-1017", name: "Dr. Rahul Tripura", designation: "Medical Officer", district: "West Tripura" },
  { id: "EMP-0871", name: "Sri Biplab Debbarma", designation: "Store Keeper", district: "West Tripura" },
  { id: "EMP-0934", name: "Smt. Moushumi Reang", designation: "Pharmacist", district: "Gomati" },
  { id: "EMP-0768", name: "Sri Animesh Chakma", designation: "District Store In-charge", district: "North Tripura" },
  { id: "EMP-1103", name: "Dr. Priya Jamatia", designation: "Medical Officer", district: "South Tripura" },
];

const SEED_MAPPINGS: Mapping[] = [
  { id: 1, employeeId: "EMP-1042", storeId: 2, addedOn: "2026-10-12" },
  { id: 2, employeeId: "EMP-1042", storeId: 15, addedOn: "2026-10-12" },
  { id: 3, employeeId: "EMP-1017", storeId: 1, addedOn: "2026-09-03" },
  { id: 4, employeeId: "EMP-1017", storeId: 14, addedOn: "2026-11-02" },
  { id: 5, employeeId: "EMP-0871", storeId: 1, addedOn: "2026-08-21" },
  { id: 6, employeeId: "EMP-0871", storeId: 9, addedOn: "2026-08-21" },
  { id: 7, employeeId: "EMP-0871", storeId: 19, addedOn: "2026-11-10" },
  { id: 8, employeeId: "EMP-0934", storeId: 11, addedOn: "2026-07-15" },
  { id: 9, employeeId: "EMP-0934", storeId: 16, addedOn: "2026-07-15" },
  { id: 10, employeeId: "EMP-0768", storeId: 5, addedOn: "2026-06-30" },
  { id: 11, employeeId: "EMP-0768", storeId: 10, addedOn: "2026-06-30" },
];

const TYPE_FILTERS: TypeFilter[] = ["ALL", "MAIN", "SUB", "COLD CHAIN"];

const TYPE_STYLES: Record<StoreType, string> = {
  MAIN: "bg-blue-50 text-blue-700 ring-blue-200",
  SUB: "bg-violet-50 text-violet-700 ring-violet-200",
  "COLD CHAIN": "bg-cyan-50 text-cyan-700 ring-cyan-200",
};

/* ------------------------------------------------------------------ */
/* Helpers & small pieces                                              */
/* ------------------------------------------------------------------ */

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const initials = (name: string) =>
  name
    .replace(/^(?:Dr\.|Sri|Smt\.)\s+/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();

function Avatar({ name }: { name: string }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-base font-semibold text-white shadow-sm">
      {initials(name)}
    </div>
  );
}

function TypeBadge({ type }: { type: StoreType }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-medium ring-1 ring-inset ${TYPE_STYLES[type]}`}
    >
      {type}
    </span>
  );
}

function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked;
  }, [indeterminate, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className="h-[18px] w-[18px] cursor-pointer rounded border-slate-300 accent-blue-700"
    />
  );
}

function SelectField({
  id,
  label,
  required = false,
  value,
  onChange,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-base font-medium text-slate-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          className={`h-10 w-full appearance-none rounded-lg border bg-white pl-3 pr-9 text-base text-slate-900 outline-none focus:ring-2 ${
            error
              ? "border-red-300 focus:border-red-400 focus:ring-red-100"
              : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
          }`}
        >
          {children}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function EmployeeStoreMapping() {
  const [stateVal, setStateVal] = useState("TRIPURA");
  const [district, setDistrict] = useState("all");
  const [employeeId, setEmployeeId] = useState("");
  const [empError, setEmpError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [sortDir, setSortDir] = useState<SortDir>("none");
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const [mappings, setMappings] = useState<Mapping[]>(SEED_MAPPINGS);
  const [recent, setRecent] = useState<number[]>([]);
  const [notice, setNotice] = useState<{
    tone: "success" | "undo";
    text: string;
    undo?: Mapping[];
  } | null>(null);

  const nextId = useRef(100);
  const storeById = useMemo(() => new Map(STORES.map((s) => [s.id, s])), []);
  const employee = EMPLOYEES.find((e) => e.id === employeeId) ?? null;

  /* Auto-dismiss notices */
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  /* Fade the highlight on freshly added rows */
  useEffect(() => {
    if (recent.length === 0) return;
    const t = setTimeout(() => setRecent([]), 2400);
    return () => clearTimeout(t);
  }, [recent]);

  const mappedIds = useMemo(
    () =>
      new Set(
        mappings.filter((m) => m.employeeId === employeeId).map((m) => m.storeId)
      ),
    [mappings, employeeId]
  );

  const visibleStores = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = STORES.filter(
      (s) =>
        (district === "all" || s.district === district) &&
        (typeFilter === "ALL" || s.type === typeFilter) &&
        (!q ||
          s.name.toLowerCase().includes(q) ||
          s.district.toLowerCase().includes(q))
    );
    if (sortDir !== "none") {
      list = [...list].sort((a, b) =>
        sortDir === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      );
    }
    return list;
  }, [district, typeFilter, search, sortDir]);

  const selectableVisible = visibleStores.filter((s) => !mappedIds.has(s.id));
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((s) => selected.has(s.id));
  const someVisibleSelected =
    !allVisibleSelected && selectableVisible.some((s) => selected.has(s.id));
  const selectedCount = selected.size;

  const employeeMappings = useMemo(
    () =>
      mappings
        .filter((m) => m.employeeId === employeeId)
        .map((m) => ({ m, store: storeById.get(m.storeId)! }))
        .sort(
          (a, b) =>
            b.m.addedOn.localeCompare(a.m.addedOn) || b.m.id - a.m.id
        ),
    [mappings, employeeId, storeById]
  );

  /* ---------------- Actions ---------------- */

  const toggleStore = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAllVisible = () => {
    const ids = selectableVisible.map((s) => s.id);
    setSelected((prev) => {
      const next = new Set(prev);
      if (ids.every((id) => next.has(id))) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });
  };

  const handleAdd = () => {
    if (!employeeId) {
      setEmpError("Select an employee before adding mappings.");
      return;
    }
    const ids = [...selected].filter((id) => !mappedIds.has(id));
    if (ids.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    const created = ids.map((storeId) => ({
      id: nextId.current++,
      employeeId,
      storeId,
      addedOn: today,
    }));
    setMappings((prev) => [...prev, ...created]);
    setSelected(new Set());
    setRecent(created.map((c) => c.id));
    setNotice({
      tone: "success",
      text: `${created.length} ${created.length === 1 ? "store" : "stores"} mapped to ${employee?.name}.`,
    });
  };

  const handleRemove = (m: Mapping) => {
    const store = storeById.get(m.storeId);
    setMappings((prev) => prev.filter((x) => x.id !== m.id));
    setNotice({
      tone: "undo",
      text: `Removed “${store?.name ?? "store"}” from ${employee?.name ?? "employee"}.`,
      undo: [m],
    });
  };

  const handleUndo = () => {
    if (!notice?.undo) return;
    const restore = notice.undo;
    setMappings((prev) => [...prev, ...restore]);
    setRecent(restore.map((r) => r.id));
    setNotice({ tone: "success", text: "Mapping restored." });
  };

  /* ---------------- Render ---------------- */

  return (
    <div className="space-y-6">
      <style>{`
        .esm-scroll{scrollbar-width:thin;scrollbar-color:#cbd5e1 #f1f5f9;}
        .esm-scroll::-webkit-scrollbar{width:10px;height:10px;}
        .esm-scroll::-webkit-scrollbar-track{background:#f1f5f9;border-radius:8px;}
        .esm-scroll::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:8px;border:2px solid #f1f5f9;}
        .esm-scroll::-webkit-scrollbar-thumb:hover{background:#94a3b8;}
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Employee Store Mapping</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Assign stores to employees so they can transact on those stores.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <Store size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{STORES.length}</span> stores
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <Users size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{EMPLOYEES.length}</span> employees
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <Link2 size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{mappings.length}</span> mappings
          </span>
        </div>
      </div>

      {/* Context filters */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Mapping context</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Choose the employee, then pick the stores to assign. District narrows the store list.
          </p>
        </div>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-3">
          <SelectField id="esm-state" label="State" required value={stateVal} onChange={setStateVal}>
            <option value="TRIPURA">TRIPURA</option>
          </SelectField>
          <SelectField id="esm-district" label="District" value={district} onChange={setDistrict}>
            <option value="all">All districts</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </SelectField>
          <SelectField
            id="esm-employee"
            label="Employee"
            required
            value={employeeId}
            onChange={(v) => {
              setEmployeeId(v);
              setEmpError("");
              setSelected(new Set());
            }}
            error={empError}
          >
            <option value="">Select employee…</option>
            {EMPLOYEES.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} — {e.designation}
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      {/* Notice / undo */}
      {notice && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3 text-base ${
            notice.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.tone === "success" ? <CheckCircle2 size={18} /> : <Trash2 size={18} />}
            {notice.text}
          </span>
          <span className="flex items-center gap-2">
            {notice.undo && (
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 text-sm font-semibold text-amber-800 hover:bg-amber-100"
              >
                <Undo2 size={15} /> Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notification"
              className="rounded p-1 hover:bg-white/60"
            >
              <X size={16} />
            </button>
          </span>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Store selection table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Mapping store</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {visibleStores.length} of {STORES.length} stores
                {employee ? ` · mapping for ${employee.name}` : ""}
              </p>
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search store or district…"
                aria-label="Search stores"
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-base outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-72"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
            <div className="flex flex-wrap gap-1.5">
              {TYPE_FILTERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`h-9 rounded-lg border px-3 text-sm font-medium transition-colors ${
                    typeFilter === t
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {t === "ALL" ? "All types" : t}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-base font-medium text-slate-700">
              <Checkbox
                checked={allVisibleSelected}
                indeterminate={someVisibleSelected}
                onChange={toggleAllVisible}
                label="Select all visible stores"
              />
              Select all
            </label>
          </div>

          <div className="esm-scroll max-h-[540px] overflow-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr>
                  <th className="sticky top-0 z-10 w-12 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    <span className="sr-only">Select</span>
                  </th>
                  <th className="sticky top-0 z-10 w-16 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    Sl no
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    <button
                      type="button"
                      onClick={() =>
                        setSortDir((d) => (d === "none" ? "asc" : d === "asc" ? "desc" : "none"))
                      }
                      className={`inline-flex items-center gap-1 text-sm font-semibold ${
                        sortDir !== "none" ? "text-blue-700" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Store name <ArrowUpDown size={13} />
                      {sortDir !== "none" && (
                        <span className="font-normal">({sortDir === "asc" ? "A–Z" : "Z–A"})</span>
                      )}
                    </button>
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    District
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    Store type
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleStores.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-14 text-center">
                      <Inbox size={28} className="mx-auto mb-2 text-slate-300" />
                      <p className="text-base text-slate-500">No stores match your filters</p>
                    </td>
                  </tr>
                ) : (
                  visibleStores.map((s, idx) => {
                    const mapped = mappedIds.has(s.id);
                    const isSelected = selected.has(s.id);
                    return (
                      <tr
                        key={s.id}
                        onClick={(e) => {
                          if (mapped) return;
                          if ((e.target as HTMLElement).closest("input")) return;
                          toggleStore(s.id);
                        }}
                        className={`transition-colors ${
                          mapped
                            ? "bg-slate-50/60"
                            : isSelected
                              ? "cursor-pointer bg-blue-50/60"
                              : "cursor-pointer hover:bg-slate-50"
                        }`}
                      >
                        <td className="px-4 py-3">
                          {mapped ? (
                            <span
                              aria-label="Already mapped"
                              className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
                            >
                              <Check size={12} />
                            </span>
                          ) : (
                            <Checkbox
                              checked={isSelected}
                              onChange={() => toggleStore(s.id)}
                              label={`Select ${s.name}`}
                            />
                          )}
                        </td>
                        <td className="px-4 py-3 text-base tabular-nums text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-medium text-slate-900">{s.name}</span>
                            {mapped && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-sm font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                <Check size={12} /> Mapped
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-base text-slate-600">{s.district}</td>
                        <td className="px-4 py-3">
                          <TypeBadge type={s.type} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-base text-slate-500">
              {selectedCount > 0
                ? `${selectedCount} ${selectedCount === 1 ? "store" : "stores"} selected`
                : employee
                  ? `Select stores for ${employee.name}`
                  : "Select stores to map"}
            </p>
            <div className="flex gap-2">
              {selectedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  className="h-10 rounded-lg border border-slate-200 px-4 text-base font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={handleAdd}
                disabled={selectedCount === 0}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={16} />
                Add mapping{selectedCount > 0 ? ` (${selectedCount})` : ""}
              </button>
            </div>
          </div>
        </div>

        {/* Mapped stores panel */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-4">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Mapped stores</h2>
              <p className="mt-0.5 text-sm text-slate-500">Stores this employee can access</p>
            </div>
            {employee && (
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
                {employeeMappings.length}
              </span>
            )}
          </div>

          {employee && (
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
              <Avatar name={employee.name} />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-slate-900">{employee.name}</p>
                <p className="truncate text-sm text-slate-500">
                  {employee.designation} · {employee.district}
                </p>
              </div>
              <span className="ml-auto shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-sm font-medium text-slate-600">
                {employee.id}
              </span>
            </div>
          )}

          {!employee ? (
            <div className="px-5 py-14 text-center">
              <UserRound size={28} className="mx-auto mb-2 text-slate-300" />
              <p className="text-base text-slate-500">
                Select an employee to view and manage their store mappings.
              </p>
            </div>
          ) : employeeMappings.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <Store size={28} className="mx-auto mb-2 text-slate-300" />
              <p className="text-base text-slate-500">
                No stores mapped yet. Select stores on the left and add the first mapping.
              </p>
            </div>
          ) : (
            <ul className="esm-scroll max-h-[520px] divide-y divide-slate-100 overflow-y-auto">
              {employeeMappings.map(({ m, store }) => (
                <li
                  key={m.id}
                  className={`flex items-start gap-3 px-5 py-3.5 transition-colors ${
                    recent.includes(m.id) ? "bg-emerald-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-medium text-slate-900">{store.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} /> {store.district}
                      </span>
                      <span className="text-slate-300">•</span>
                      <TypeBadge type={store.type} />
                      <span className="text-slate-300">•</span>
                      <span>Added {fmtDate(m.addedOn)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(m)}
                    aria-label={`Remove ${store.name}`}
                    className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-slate-100 px-5 py-3 text-sm text-slate-400">
            Changes apply immediately. Removals can be undone.
          </div>
        </div>
      </div>
    </div>
  );
}