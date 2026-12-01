import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  Inbox,
  IndianRupee,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Undo2,
  X,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Static seed — exactly 3 rows for now.                               */
/* Replace SEED_MATERIALS with the API response later; everything      */
/* below (filters, sort, CRUD, drawer) already works on this shape.    */
/* ------------------------------------------------------------------ */

interface Material {
  id: number;
  code: string;
  name: string;
  category: string;
  subCategory: string;
  unit: string;
  purchaseRate: number;
  available: number;
  reorderLevel: number;
  expiryRequired: boolean;
  addedOn: string;
}

type MaterialPayload = Omit<Material, "id" | "addedOn">;

const SEED_MATERIALS: Material[] = [
  {
    id: 1,
    code: "MED-0107",
    name: "Paracetamol 500 mg Tablet",
    category: "Medicine",
    subCategory: "Tablet",
    unit: "Tablet",
    purchaseRate: 1.25,
    available: 12400,
    reorderLevel: 2000,
    expiryRequired: true,
    addedOn: "2026-09-14",
  },
  {
    id: 2,
    code: "SRG-0231",
    name: "Kidney Tray (Stainless Steel)",
    category: "Surgical Items",
    subCategory: "Instrument",
    unit: "Piece",
    purchaseRate: 185,
    available: 18,
    reorderLevel: 25,
    expiryRequired: false,
    addedOn: "2026-10-02",
  },
  {
    id: 3,
    code: "DEN-0044",
    name: "Glass Ionomer Cement (GC Fuji II)",
    category: "Dental Items",
    subCategory: "Restorative",
    unit: "Box",
    purchaseRate: 1450,
    available: 0,
    reorderLevel: 10,
    expiryRequired: true,
    addedOn: "2026-11-05",
  },
];

const CATEGORY_TREE: Record<string, string[]> = {
  Medicine: ["Tablet", "Capsule", "Injection", "Syrup"],
  "Surgical Items": ["Instrument", "Consumable", "Dressing"],
  "Dental Items": ["Restorative", "Consumable", "Equipment"],
};
const CATEGORIES = Object.keys(CATEGORY_TREE);
const ALL_SUBS = [...new Set(Object.values(CATEGORY_TREE).flat())].sort();
const UNITS = ["Tablet", "Capsule", "Piece", "Box", "Bottle", "Vial", "Pair", "Set"];

const CATEGORY_STYLES: Record<string, string> = {
  Medicine: "bg-blue-50 text-blue-700 ring-blue-200",
  "Surgical Items": "bg-violet-50 text-violet-700 ring-violet-200",
  "Dental Items": "bg-cyan-50 text-cyan-700 ring-cyan-200",
};

/* ---------------- Helpers & small pieces ---------------- */

const inr = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const stockState = (m: Material) =>
  m.available === 0 ? "out" : m.available <= m.reorderLevel ? "low" : "in";

function StockBadge({ m }: { m: Material }) {
  const s = stockState(m);
  if (s === "in")
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-emerald-50 px-2 py-0.5 text-sm font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
        <Check size={12} /> In stock
      </span>
    );
  if (s === "low")
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-amber-50 px-2 py-0.5 text-sm font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
        <AlertTriangle size={12} /> Low stock
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-red-50 px-2 py-0.5 text-sm font-medium text-red-700 ring-1 ring-inset ring-red-200">
      <AlertTriangle size={12} /> Out of stock
    </span>
  );
}

function CategoryBadge({ name }: { name: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-medium ring-1 ring-inset ${
        CATEGORY_STYLES[name] ?? "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {name}
    </span>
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

const inputCls = (error?: string) =>
  `h-10 w-full rounded-lg border px-3 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 ${
    error
      ? "border-red-300 focus:border-red-400 focus:ring-red-100"
      : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
  }`;

type SortKey = "code" | "name" | "purchaseRate" | "available";
type Sort = { key: SortKey; dir: "asc" | "desc" } | null;

function SortTh({
  label,
  k,
  sort,
  onSort,
  right = false,
}: {
  label: string;
  k: SortKey;
  sort: Sort;
  onSort: (k: SortKey) => void;
  right?: boolean;
}) {
  const active = sort?.key === k;
  return (
    <th className={`px-5 py-3 text-sm font-semibold text-slate-500 ${right ? "text-right" : "text-left"}`}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={`inline-flex items-center gap-1 text-sm font-semibold ${
          active ? "text-blue-700" : "text-slate-500 hover:text-slate-700"
        }`}
      >
        {label} <ArrowUpDown size={13} />
        {active && <span className="font-normal">{sort!.dir === "asc" ? "↑" : "↓"}</span>}
      </button>
    </th>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ManageMaterial() {
  const [materials, setMaterials] = useState<Material[]>(SEED_MATERIALS);
  const nextId = useRef(100);

  /* Filters — selects apply instantly; text query applies on Search/Enter */
  const [category, setCategory] = useState("all");
  const [sub, setSub] = useState("all");
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Material | null>(null);
  const [drawerId, setDrawerId] = useState<number | null>(null);
  const [recent, setRecent] = useState<number[]>([]);
  const [notice, setNotice] = useState<{
    tone: "success" | "undo";
    text: string;
    undo?: { m: Material; index: number };
  } | null>(null);

  const subOptions = category === "all" ? ALL_SUBS : CATEGORY_TREE[category] ?? [];
  const drawerMaterial = materials.find((m) => m.id === drawerId) ?? null;
  const filtersActive = category !== "all" || sub !== "all" || query !== "";

  /* Notice auto-dismiss */
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  /* Fade the highlight on freshly added / edited rows */
  useEffect(() => {
    if (recent.length === 0) return;
    const t = setTimeout(() => setRecent([]), 2400);
    return () => clearTimeout(t);
  }, [recent]);

  /* Escape closes overlays; lock body scroll while one is open */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalOpen(false);
        setDrawerId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = modalOpen || drawerId !== null ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [modalOpen, drawerId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = materials.filter(
      (m) =>
        (category === "all" || m.category === category) &&
        (sub === "all" || m.subCategory === sub) &&
        (!q || m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q))
    );
    if (sort) {
      const dir = sort.dir === "asc" ? 1 : -1;
      list = [...list].sort((a, b) => {
        if (sort.key === "purchaseRate") return (a.purchaseRate - b.purchaseRate) * dir;
        if (sort.key === "available") return (a.available - b.available) * dir;
        return a[sort.key].localeCompare(b[sort.key]) * dir;
      });
    }
    return list;
  }, [materials, category, sub, query, sort]);

  const totals = useMemo(() => {
    const value = materials.reduce((s, m) => s + m.purchaseRate * m.available, 0);
    const alerts = materials.filter((m) => stockState(m) !== "in").length;
    const filteredValue = filtered.reduce((s, m) => s + m.purchaseRate * m.available, 0);
    return { value, alerts, filteredValue };
  }, [materials, filtered]);

  /* ---------------- Actions ---------------- */

  const cycleSort = (key: SortKey) =>
    setSort((s) =>
      !s || s.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null
    );

  const applySearch = (e: FormEvent) => {
    e.preventDefault();
    setQuery(draft);
  };

  const clearAll = () => {
    setCategory("all");
    setSub("all");
    setDraft("");
    setQuery("");
  };

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (m: Material) => {
    setDrawerId(null);
    setEditing(m);
    setModalOpen(true);
  };

  const handleSave = (payload: MaterialPayload) => {
    if (editing) {
      setMaterials((prev) => prev.map((m) => (m.id === editing.id ? { ...m, ...payload } : m)));
      setRecent([editing.id]);
      setNotice({ tone: "success", text: `“${payload.name}” updated.` });
    } else {
      const created: Material = {
        id: nextId.current++,
        addedOn: new Date().toISOString().slice(0, 10),
        ...payload,
      };
      setMaterials((prev) => [...prev, created]);
      setRecent([created.id]);
      clearAll();
      setSort(null);
      setNotice({ tone: "success", text: `“${created.name}” added to the register.` });
    }
    setModalOpen(false);
  };

  const handleDelete = (m: Material) => {
    const index = materials.findIndex((x) => x.id === m.id);
    setMaterials((prev) => prev.filter((x) => x.id !== m.id));
    if (drawerId === m.id) setDrawerId(null);
    setNotice({ tone: "undo", text: `Removed “${m.name}” from the register.`, undo: { m, index } });
  };

  const handleUndo = () => {
    if (!notice?.undo) return;
    const { m, index } = notice.undo;
    setMaterials((prev) => {
      const next = [...prev];
      next.splice(Math.min(index, next.length), 0, m);
      return next;
    });
    setRecent([m.id]);
    setNotice({ tone: "success", text: `“${m.name}” restored.` });
  };

  /* ---------------- Render ---------------- */

  return (
    <div className="space-y-6">
      <style>{`
        .mm-scroll{scrollbar-width:thin;scrollbar-color:#cbd5e1 #f1f5f9;}
        .mm-scroll::-webkit-scrollbar{width:10px;height:10px;}
        .mm-scroll::-webkit-scrollbar-track{background:#f1f5f9;border-radius:8px;}
        .mm-scroll::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:8px;border:2px solid #f1f5f9;}
        .mm-scroll::-webkit-scrollbar-thumb:hover{background:#94a3b8;}
        @keyframes mmFade{from{opacity:0}to{opacity:1}}
        .mm-fade{animation:mmFade .18s ease-out}
        @keyframes mmSlide{from{transform:translateX(28px);opacity:0}to{transform:none;opacity:1}}
        .mm-slide{animation:mmSlide .22s ease-out}
        @keyframes mmPop{from{transform:translateY(10px) scale(.98);opacity:0}to{transform:none;opacity:1}}
        .mm-pop{animation:mmPop .18s ease-out}
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Manage Material</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Track purchase rates and stock availability across categories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <Package size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{materials.length}</span> materials
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <IndianRupee size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{inr(totals.value)}</span> stock value
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <AlertTriangle size={15} className={totals.alerts > 0 ? "text-amber-600" : "text-slate-400"} />
            <span className="font-semibold text-slate-900">{totals.alerts}</span> need attention
          </span>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800"
          >
            <Plus size={16} /> Add Material
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Filters</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Category and sub-category apply instantly; search runs on the Search button or Enter.
          </p>
        </div>
        <form
          onSubmit={applySearch}
          className="grid items-end gap-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-[220px_220px_minmax(0,1fr)_auto]"
        >
          <SelectField
            id="mm-cat"
            label="Filter with category"
            value={category}
            onChange={(v) => {
              setCategory(v);
              setSub("all");
            }}
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </SelectField>

          <SelectField id="mm-sub" label="Sub-category" value={sub} onChange={setSub}>
            <option value="all">All sub-categories</option>
            {subOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </SelectField>

          <div>
            <label htmlFor="mm-query" className="mb-1.5 block text-base font-medium text-slate-700">
              Search register
            </label>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="mm-query"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Search by material name or code…"
                className={`${inputCls()} pl-9 pr-9`}
              />
              {draft && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft("");
                    setQuery("");
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-5 text-base font-medium text-white shadow-sm hover:bg-blue-800"
          >
            <Search size={16} /> Search
          </button>
        </form>

        {filtersActive && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-3">
            <span className="text-sm font-medium text-slate-500">Active:</span>
            {category !== "all" && (
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setSub("all");
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
              >
                {category} <X size={13} />
              </button>
            )}
            {sub !== "all" && (
              <button
                type="button"
                onClick={() => setSub("all")}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
              >
                {sub} <X size={13} />
              </button>
            )}
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setDraft("");
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
              >
                “{query}” <X size={13} />
              </button>
            )}
            <button
              type="button"
              onClick={clearAll}
              className="ml-1 text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Notice / undo */}
      {notice && (
        <div
          role="status"
          className={`mm-fade flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3 text-base ${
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

      {/* Register table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Material register</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {filtered.length} of {materials.length} materials · click a row for full details
            </p>
          </div>
        </div>

        <div className="mm-scroll overflow-x-auto">
          <table className="w-full min-w-[960px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="w-16 px-5 py-3 text-left text-sm font-semibold text-slate-500">SL.No.</th>
                <SortTh label="Material Code" k="code" sort={sort} onSort={cycleSort} />
                <th className="px-5 py-3 text-left text-sm font-semibold text-slate-500">Item Category</th>
                <th className="px-5 py-3 text-left text-sm font-semibold text-slate-500">Item Sub-Category</th>
                <SortTh label="Item Name" k="name" sort={sort} onSort={cycleSort} />
                <SortTh label="Purchase Rate (₹)" k="purchaseRate" sort={sort} onSort={cycleSort} right />
                <SortTh label="Available" k="available" sort={sort} onSort={cycleSort} right />
                <th className="w-36 px-5 py-3 text-right text-sm font-semibold text-slate-500">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center">
                    {materials.length === 0 ? (
                      <>
                        <Package size={28} className="mx-auto mb-2 text-slate-300" />
                        <p className="text-base text-slate-500">No materials yet. Add the first one.</p>
                      </>
                    ) : (
                      <>
                        <Inbox size={28} className="mx-auto mb-2 text-slate-300" />
                        <p className="text-base text-slate-500">No materials match your filters</p>
                        <button
                          type="button"
                          onClick={clearAll}
                          className="mt-3 inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          Clear filters
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((m, idx) => (
                  <tr
                    key={m.id}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("button")) return;
                      setDrawerId(m.id);
                    }}
                    className={`cursor-pointer transition-colors ${
                      recent.includes(m.id) ? "bg-emerald-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="px-5 py-3 text-base tabular-nums text-slate-400">{idx + 1}</td>
                    <td className="px-5 py-3">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-sm font-semibold tabular-nums text-slate-700">
                        {m.code}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <CategoryBadge name={m.category} />
                    </td>
                    <td className="px-5 py-3 text-base text-slate-600">{m.subCategory}</td>
                    <td className="px-5 py-3 text-base font-medium text-slate-900">{m.name}</td>
                    <td className="px-5 py-3 text-right text-base tabular-nums text-slate-900">
                      {inr(m.purchaseRate)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <p className="text-base font-medium tabular-nums text-slate-900">
                        {m.available.toLocaleString("en-IN")}
                        <span className="ml-1 text-sm font-normal text-slate-400">{m.unit}</span>
                      </p>
                      <div className="mt-1 flex justify-end">
                        <StockBadge m={m} />
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDrawerId(m.id)}
                          aria-label={`View ${m.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          aria-label={`Edit ${m.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(m)}
                          aria-label={`Delete ${m.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
          <p className="text-sm text-slate-500">
            Showing <span className="font-medium text-slate-700">{filtered.length}</span> of{" "}
            <span className="font-medium text-slate-700">{materials.length}</span> materials
          </p>
          <p className="text-sm text-slate-500">
            Stock value on view:{" "}
            <span className="font-semibold text-slate-700">{inr(totals.filteredValue)}</span>
          </p>
        </div>
      </div>

      {/* Detail drawer */}
      {drawerMaterial && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <div onClick={() => setDrawerId(null)} className="mm-fade absolute inset-0 bg-slate-900/40" />
          <aside className="mm-slide absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-sm font-semibold tabular-nums text-slate-700">
                {drawerMaterial.code}
              </span>
              <button
                type="button"
                onClick={() => setDrawerId(null)}
                aria-label="Close details"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mm-scroll flex-1 overflow-y-auto px-5 py-5">
              <h2 className="text-lg font-semibold text-slate-900">{drawerMaterial.name}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <CategoryBadge name={drawerMaterial.category} />
                <StockBadge m={drawerMaterial} />
              </div>

              <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
                {(
                  [
                    ["Item category", drawerMaterial.category],
                    ["Item sub-category", drawerMaterial.subCategory],
                    ["Unit", drawerMaterial.unit],
                    ["Purchase rate", inr(drawerMaterial.purchaseRate)],
                    [
                      "Available",
                      `${drawerMaterial.available.toLocaleString("en-IN")} ${drawerMaterial.unit}`,
                    ],
                    ["Reorder level", drawerMaterial.reorderLevel.toLocaleString("en-IN")],
                    ["Stock value", inr(drawerMaterial.purchaseRate * drawerMaterial.available)],
                  ] as [string, string][]
                ).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-sm text-slate-500">{k}</dt>
                    <dd className="text-base font-medium tabular-nums text-slate-900">{v}</dd>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-sm text-slate-500">Expiry date required</dt>
                  <dd>
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-sm font-medium ring-1 ring-inset ${
                        drawerMaterial.expiryRequired
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }`}
                    >
                      {drawerMaterial.expiryRequired ? "Yes" : "No"}
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-sm text-slate-500">Added on</dt>
                  <dd className="inline-flex items-center gap-1.5 text-base font-medium text-slate-900">
                    <CalendarDays size={15} className="text-slate-400" />
                    {fmtDate(drawerMaterial.addedOn)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex gap-2 border-t border-slate-100 px-5 py-4">
              <button
                type="button"
                onClick={() => openEdit(drawerMaterial)}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800"
              >
                <Pencil size={15} /> Edit material
              </button>
              <button
                type="button"
                onClick={() => handleDelete(drawerMaterial)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 px-4 text-base font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </aside>
        </div>
      )}

      <MaterialModal
        open={modalOpen}
        editing={editing}
        materials={materials}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Add / Edit modal                                                    */
/* ------------------------------------------------------------------ */

const emptyForm = {
  name: "",
  code: "",
  category: "",
  subCategory: "",
  unit: "Piece",
  purchaseRate: "",
  available: "0",
  reorderLevel: "0",
  expiryRequired: true,
};
type MaterialForm = typeof emptyForm;
type FormErrors = Partial<Record<keyof MaterialForm, string>>;

function MaterialModal({
  open,
  editing,
  materials,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Material | null;
  materials: Material[];
  onClose: () => void;
  onSave: (payload: MaterialPayload) => void;
}) {
  const [form, setForm] = useState<MaterialForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      editing
        ? {
            name: editing.name,
            code: editing.code,
            category: editing.category,
            subCategory: editing.subCategory,
            unit: editing.unit,
            purchaseRate: String(editing.purchaseRate),
            available: String(editing.available),
            reorderLevel: String(editing.reorderLevel),
            expiryRequired: editing.expiryRequired,
          }
        : emptyForm
    );
  }, [open, editing]);

  if (!open) return null;

  const set = (key: keyof MaterialForm, value: string | boolean) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const modalSubs = form.category ? CATEGORY_TREE[form.category] ?? [] : [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    const name = form.name.trim();
    const code = form.code.trim().toUpperCase();
    const rate = Number(form.purchaseRate);
    const available = Number(form.available);
    const reorder = Number(form.reorderLevel);

    if (!name) next.name = "Material name is required";
    if (!code) next.code = "Material code is required";
    else if (
      materials.some(
        (m) => m.code.toUpperCase() === code && m.id !== editing?.id
      )
    )
      next.code = "This material code already exists";
    if (!form.category) next.category = "Select a category";
    if (!form.subCategory) next.subCategory = "Select a sub-category";
    if (form.purchaseRate.trim() === "" || !isFinite(rate) || rate < 0)
      next.purchaseRate = "Enter a valid rate (0 or more)";
    if (form.available.trim() === "" || !isFinite(available) || available < 0)
      next.available = "Enter a valid quantity";
    if (form.reorderLevel.trim() === "" || !isFinite(reorder) || reorder < 0)
      next.reorderLevel = "Enter a valid level";

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    onSave({
      name,
      code,
      category: form.category,
      subCategory: form.subCategory,
      unit: form.unit,
      purchaseRate: rate,
      available,
      reorderLevel: reorder,
      expiryRequired: form.expiryRequired,
    });
  };

  return (
    <div
      onClick={onClose}
      className="mm-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mm-pop mm-scroll max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {editing ? "Edit material" : "Add material"}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">Fields marked * are required</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="mm-f-name" className="mb-1.5 block text-base font-medium text-slate-700">
              Item name <span className="text-red-500">*</span>
            </label>
            <input
              id="mm-f-name"
              autoFocus
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Paracetamol 500 mg Tablet"
              aria-invalid={!!errors.name}
              className={inputCls(errors.name)}
            />
            {errors.name && <p className="mt-1.5 text-sm text-red-600">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="mm-f-code" className="mb-1.5 block text-base font-medium text-slate-700">
              Material code <span className="text-red-500">*</span>
            </label>
            <input
              id="mm-f-code"
              value={form.code}
              onChange={(e) => set("code", e.target.value)}
              placeholder="e.g. MED-0108"
              aria-invalid={!!errors.code}
              className={inputCls(errors.code)}
            />
            {errors.code && <p className="mt-1.5 text-sm text-red-600">{errors.code}</p>}
          </div>

          <SelectField id="mm-f-unit" label="Unit" value={form.unit} onChange={(v) => set("unit", v)}>
            {UNITS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </SelectField>

          <SelectField
            id="mm-f-cat"
            label="Item category"
            required
            value={form.category}
            onChange={(v) => {
              set("category", v);
              set("subCategory", "");
            }}
            error={errors.category}
          >
            <option value="">Select category…</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </SelectField>

          <SelectField
            id="mm-f-sub"
            label="Item sub-category"
            required
            value={form.subCategory}
            onChange={(v) => set("subCategory", v)}
            error={errors.subCategory}
          >
            <option value="">{form.category ? "Select sub-category…" : "Choose a category first"}</option>
            {modalSubs.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </SelectField>

          <div>
            <label htmlFor="mm-f-rate" className="mb-1.5 block text-base font-medium text-slate-700">
              Purchase rate (₹)
            </label>
            <input
              id="mm-f-rate"
              type="number"
              min={0}
              step="0.01"
              value={form.purchaseRate}
              onChange={(e) => set("purchaseRate", e.target.value)}
              placeholder="0.00"
              aria-invalid={!!errors.purchaseRate}
              className={inputCls(errors.purchaseRate)}
            />
            {errors.purchaseRate && <p className="mt-1.5 text-sm text-red-600">{errors.purchaseRate}</p>}
          </div>

          <div>
            <label htmlFor="mm-f-avail" className="mb-1.5 block text-base font-medium text-slate-700">
              Available quantity
            </label>
            <input
              id="mm-f-avail"
              type="number"
              min={0}
              step={1}
              value={form.available}
              onChange={(e) => set("available", e.target.value)}
              aria-invalid={!!errors.available}
              className={inputCls(errors.available)}
            />
            {errors.available && <p className="mt-1.5 text-sm text-red-600">{errors.available}</p>}
          </div>

          <div>
            <label htmlFor="mm-f-reorder" className="mb-1.5 block text-base font-medium text-slate-700">
              Reorder level
            </label>
            <input
              id="mm-f-reorder"
              type="number"
              min={0}
              step={1}
              value={form.reorderLevel}
              onChange={(e) => set("reorderLevel", e.target.value)}
              aria-invalid={!!errors.reorderLevel}
              className={inputCls(errors.reorderLevel)}
            />
            {errors.reorderLevel && <p className="mt-1.5 text-sm text-red-600">{errors.reorderLevel}</p>}
          </div>

          <div>
            <span className="mb-1.5 block text-base font-medium text-slate-700">Expiry date required</span>
            <div className="flex h-10 rounded-lg border border-slate-200 p-1">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  onClick={() => set("expiryRequired", v)}
                  className={`flex-1 rounded-md text-sm font-medium transition-colors ${
                    form.expiryRequired === v
                      ? "bg-blue-700 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {v ? "Yes" : "No"}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-sm text-slate-500">Asked when stock is received</p>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 px-4 text-base font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800"
            >
              {editing ? <Check size={16} /> : <Plus size={16} />}
              {editing ? "Update material" : "Save material"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}