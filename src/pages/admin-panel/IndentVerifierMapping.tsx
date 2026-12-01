import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Inbox,
  Link2,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Undo2,
  UserRound,
  Users,
  X,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Static seed data (API wiring comes later)                           */
/* ------------------------------------------------------------------ */

type Designation = "CHO" | "Medical Officer" | "Pharmacist" | "Store Keeper";
type DesigFilter = "ALL" | Designation;
type SortDir = "none" | "asc" | "desc";

interface Generator {
  id: string;
  name: string;
  designation: Designation;
  district: string;
}

interface Verifier {
  id: string;
  name: string;
  designation: string;
  district: string;
}

interface Mapping {
  id: number;
  verifierId: string;
  generatorId: string;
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

const VERIFIERS: Verifier[] = [
  { id: "EMP-1042", name: "Dr. Ayesha Debbarma", designation: "CHO", district: "Dhalai" },
  { id: "EMP-1103", name: "Dr. Priya Jamatia", designation: "Medical Officer", district: "South Tripura" },
  { id: "EMP-2015", name: "Mr. Jiban Kanti Majumder", designation: "Senior Pharmacist", district: "West Tripura" },
  { id: "EMP-2088", name: "Mr. Soumen Paul", designation: "District Store In-charge", district: "Sipahijala" },
  { id: "EMP-2102", name: "Dr. Joydeep Paul", designation: "Medical Officer", district: "West Tripura" },
];

const GENERATORS: Generator[] = [
  { id: "GEN-101", name: "Dr. Ayesha Debbarma", designation: "CHO", district: "Dhalai" },
  { id: "GEN-102", name: "Mr. Biraj Debbarma", designation: "Store Keeper", district: "West Tripura" },
  { id: "GEN-103", name: "Mr. Jiban Kanti Majumder", designation: "Pharmacist", district: "West Tripura" },
  { id: "GEN-104", name: "Robel Alam", designation: "CHO", district: "Gomati" },
  { id: "GEN-105", name: "Mr. Suman Saha", designation: "Store Keeper", district: "South Tripura" },
  { id: "GEN-106", name: "Ankan Bhowmik", designation: "CHO", district: "Khowai" },
  { id: "GEN-107", name: "Mr. Pradip Bhowmik", designation: "Pharmacist", district: "North Tripura" },
  { id: "GEN-108", name: "Mr. Sudip Das", designation: "Store Keeper", district: "Unakoti" },
  { id: "GEN-109", name: "Dr. Joydeep Paul", designation: "Medical Officer", district: "West Tripura" },
  { id: "GEN-110", name: "Mr. Soumen Paul", designation: "Pharmacist", district: "Sipahijala" },
  { id: "GEN-111", name: "Lainui Debbarma", designation: "CHO", district: "Dhalai" },
  { id: "GEN-112", name: "Binasree Saha", designation: "CHO", district: "Gomati" },
  { id: "GEN-113", name: "Krishna Ram Tripura", designation: "CHO", district: "North Tripura" },
  { id: "GEN-114", name: "Ms. Chitra Prasad Debbarma", designation: "Store Keeper", district: "West Tripura" },
];

const SEED_MAPPINGS: Mapping[] = [
  { id: 1, verifierId: "EMP-1042", generatorId: "GEN-111", addedOn: "2026-10-06" },
  { id: 2, verifierId: "EMP-1042", generatorId: "GEN-104", addedOn: "2026-10-06" },
  { id: 3, verifierId: "EMP-1103", generatorId: "GEN-105", addedOn: "2026-09-18" },
  { id: 4, verifierId: "EMP-1103", generatorId: "GEN-112", addedOn: "2026-11-03" },
  { id: 5, verifierId: "EMP-2015", generatorId: "GEN-102", addedOn: "2026-08-25" },
  { id: 6, verifierId: "EMP-2015", generatorId: "GEN-114", addedOn: "2026-08-25" },
  { id: 7, verifierId: "EMP-2088", generatorId: "GEN-107", addedOn: "2026-11-12" },
];

const DESIG_FILTERS: DesigFilter[] = ["ALL", "CHO", "Medical Officer", "Pharmacist", "Store Keeper"];

const DESIG_STYLES: Record<Designation, string> = {
  CHO: "bg-blue-50 text-blue-700 ring-blue-200",
  "Medical Officer": "bg-cyan-50 text-cyan-700 ring-cyan-200",
  Pharmacist: "bg-violet-50 text-violet-700 ring-violet-200",
  "Store Keeper": "bg-amber-50 text-amber-700 ring-amber-200",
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
    .replace(/^(?:Dr\.|Mr\.|Ms\.|Mrs\.|Sri|Smt\.)\s+/, "")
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

function DesignationBadge({ value }: { value: Designation }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-medium ring-1 ring-inset ${DESIG_STYLES[value]}`}
    >
      {value}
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

export default function IndentVerifierMapping() {
  const [verifierId, setVerifierId] = useState("");
  const [verifierError, setVerifierError] = useState("");
  const [district, setDistrict] = useState("all");

  const [search, setSearch] = useState("");
  const [desigFilter, setDesigFilter] = useState<DesigFilter>("ALL");
  const [sortDir, setSortDir] = useState<SortDir>("none");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [mappings, setMappings] = useState<Mapping[]>(SEED_MAPPINGS);
  const [recent, setRecent] = useState<number[]>([]);
  const [notice, setNotice] = useState<{
    tone: "success" | "undo";
    text: string;
    undo?: Mapping[];
  } | null>(null);

  const nextId = useRef(100);
  const generatorById = useMemo(() => new Map(GENERATORS.map((g) => [g.id, g])), []);
  const verifier = VERIFIERS.find((v) => v.id === verifierId) ?? null;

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
        mappings.filter((m) => m.verifierId === verifierId).map((m) => m.generatorId)
      ),
    [mappings, verifierId]
  );

  const isSelf = (g: Generator) => !!verifier && g.name === verifier.name;

  const visibleGenerators = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = GENERATORS.filter(
      (g) =>
        (district === "all" || g.district === district) &&
        (desigFilter === "ALL" || g.designation === desigFilter) &&
        (!q ||
          g.name.toLowerCase().includes(q) ||
          g.designation.toLowerCase().includes(q) ||
          g.district.toLowerCase().includes(q))
    );
    if (sortDir !== "none") {
      list = [...list].sort((a, b) =>
        sortDir === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      );
    }
    return list;
  }, [district, desigFilter, search, sortDir]);

  const selectableVisible = visibleGenerators.filter(
    (g) => !mappedIds.has(g.id) && !isSelf(g)
  );
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((g) => selected.has(g.id));
  const someVisibleSelected =
    !allVisibleSelected && selectableVisible.some((g) => selected.has(g.id));
  const selectedCount = selected.size;

  const verifierMappings = useMemo(
    () =>
      mappings
        .filter((m) => m.verifierId === verifierId)
        .map((m) => ({ m, generator: generatorById.get(m.generatorId)! }))
        .sort((a, b) => b.m.addedOn.localeCompare(a.m.addedOn) || b.m.id - a.m.id),
    [mappings, verifierId, generatorById]
  );

  /* ---------------- Actions ---------------- */

  const toggleGenerator = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAllVisible = () => {
    const ids = selectableVisible.map((g) => g.id);
    setSelected((prev) => {
      const next = new Set(prev);
      if (ids.every((id) => next.has(id))) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });
  };

  const handleAdd = () => {
    if (!verifierId) {
      setVerifierError("Select an indent verifier before adding mappings.");
      return;
    }
    const ids = [...selected].filter((id) => {
      const g = generatorById.get(id);
      return g && !mappedIds.has(id) && !isSelf(g);
    });
    if (ids.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    const created = ids.map((generatorId) => ({
      id: nextId.current++,
      verifierId,
      generatorId,
      addedOn: today,
    }));
    setMappings((prev) => [...prev, ...created]);
    setSelected(new Set());
    setRecent(created.map((c) => c.id));
    setNotice({
      tone: "success",
      text: `${created.length} ${created.length === 1 ? "generator" : "generators"} mapped to ${verifier?.name}.`,
    });
  };

  const handleRemove = (m: Mapping) => {
    const g = generatorById.get(m.generatorId);
    setMappings((prev) => prev.filter((x) => x.id !== m.id));
    setNotice({
      tone: "undo",
      text: `Removed “${g?.name ?? "generator"}” from ${verifier?.name ?? "verifier"}.`,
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
        .ivm-scroll{scrollbar-width:thin;scrollbar-color:#cbd5e1 #f1f5f9;}
        .ivm-scroll::-webkit-scrollbar{width:10px;height:10px;}
        .ivm-scroll::-webkit-scrollbar-track{background:#f1f5f9;border-radius:8px;}
        .ivm-scroll::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:8px;border:2px solid #f1f5f9;}
        .ivm-scroll::-webkit-scrollbar-thumb:hover{background:#94a3b8;}
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Indent Verifier Mapping</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Assign indent generators to the officer who verifies their indents.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <Users size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{GENERATORS.length}</span> generators
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <ShieldCheck size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{VERIFIERS.length}</span> verifiers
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
            Choose the verifier, then pick the generators whose indents they will verify. Location narrows the generator list.
          </p>
        </div>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <SelectField
            id="ivm-verifier"
            label="Select indent verifier"
            required
            value={verifierId}
            onChange={(v) => {
              setVerifierId(v);
              setVerifierError("");
              setSelected(new Set());
            }}
            error={verifierError}
          >
            <option value="">Select verifier…</option>
            {VERIFIERS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} — {v.designation}
              </option>
            ))}
          </SelectField>
          <SelectField id="ivm-district" label="Location" value={district} onChange={setDistrict}>
            <option value="all">All locations</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>{d}</option>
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
        {/* Generator selection table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Select indent generator</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {visibleGenerators.length} of {GENERATORS.length} generators
                {verifier ? ` · verifying for ${verifier.name}` : ""}
              </p>
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee name…"
                aria-label="Search generators"
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-base outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-72"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
            <div className="flex flex-wrap gap-1.5">
              {DESIG_FILTERS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDesigFilter(d)}
                  className={`h-9 rounded-lg border px-3 text-sm font-medium transition-colors ${
                    desigFilter === d
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {d === "ALL" ? "All roles" : d}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-base font-medium text-slate-700">
              <Checkbox
                checked={allVisibleSelected}
                indeterminate={someVisibleSelected}
                onChange={toggleAllVisible}
                label="Select all visible generators"
              />
              Select all
            </label>
          </div>

          <div className="ivm-scroll max-h-[540px] overflow-auto">
            <table className="w-full min-w-[720px]">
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
                        setSortDir((s) => (s === "none" ? "asc" : s === "asc" ? "desc" : "none"))
                      }
                      className={`inline-flex items-center gap-1 text-sm font-semibold ${
                        sortDir !== "none" ? "text-blue-700" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Employee name <ArrowUpDown size={13} />
                      {sortDir !== "none" && (
                        <span className="font-normal">({sortDir === "asc" ? "A–Z" : "Z–A"})</span>
                      )}
                    </button>
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    Designation
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    Location
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleGenerators.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-14 text-center">
                      <Inbox size={28} className="mx-auto mb-2 text-slate-300" />
                      <p className="text-base text-slate-500">No generators match your filters</p>
                    </td>
                  </tr>
                ) : (
                  visibleGenerators.map((g, idx) => {
                    const mapped = mappedIds.has(g.id);
                    const self = isSelf(g);
                    const locked = mapped || self;
                    const isSelected = selected.has(g.id);
                    return (
                      <tr
                        key={g.id}
                        onClick={(e) => {
                          if (locked) return;
                          if ((e.target as HTMLElement).closest("input")) return;
                          toggleGenerator(g.id);
                        }}
                        className={`transition-colors ${
                          locked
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
                          ) : self ? (
                            <span
                              aria-label="Same officer as verifier"
                              title="A verifier cannot verify their own indents"
                              className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-slate-200 text-slate-500"
                            >
                              <ShieldCheck size={12} />
                            </span>
                          ) : (
                            <Checkbox
                              checked={isSelected}
                              onChange={() => toggleGenerator(g.id)}
                              label={`Select ${g.name}`}
                            />
                          )}
                        </td>
                        <td className="px-4 py-3 text-base tabular-nums text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-medium text-slate-900">{g.name}</span>
                            {mapped && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-sm font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                <Check size={12} /> Mapped
                              </span>
                            )}
                            {self && !mapped && (
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-sm font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                                Self
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <DesignationBadge value={g.designation} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-base text-slate-600">{g.district}</td>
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
                ? `${selectedCount} ${selectedCount === 1 ? "generator" : "generators"} selected`
                : verifier
                  ? `Select generators for ${verifier.name}`
                  : "Select generators to map"}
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

        {/* Mapped generators panel */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-4">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Mapped generators</h2>
              <p className="mt-0.5 text-sm text-slate-500">Indents this officer can verify</p>
            </div>
            {verifier && (
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
                {verifierMappings.length}
              </span>
            )}
          </div>

          {verifier && (
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
              <Avatar name={verifier.name} />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-slate-900">{verifier.name}</p>
                <p className="truncate text-sm text-slate-500">
                  {verifier.designation} · {verifier.district}
                </p>
              </div>
              <span className="ml-auto shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-sm font-medium text-slate-600">
                {verifier.id}
              </span>
            </div>
          )}

          {!verifier ? (
            <div className="px-5 py-14 text-center">
              <UserRound size={28} className="mx-auto mb-2 text-slate-300" />
              <p className="text-base text-slate-500">
                Select a verifier to view and manage the generators assigned to them.
              </p>
            </div>
          ) : verifierMappings.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <ClipboardCheck size={28} className="mx-auto mb-2 text-slate-300" />
              <p className="text-base text-slate-500">
                No generators mapped yet. Select generators on the left and add the first mapping.
              </p>
            </div>
          ) : (
            <ul className="ivm-scroll max-h-[520px] divide-y divide-slate-100 overflow-y-auto">
              {verifierMappings.map(({ m, generator }) => (
                <li
                  key={m.id}
                  className={`flex items-start gap-3 px-5 py-3.5 transition-colors ${
                    recent.includes(m.id) ? "bg-emerald-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-medium text-slate-900">{generator.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} /> {generator.district}
                      </span>
                      <span className="text-slate-300">•</span>
                      <DesignationBadge value={generator.designation} />
                      <span className="text-slate-300">•</span>
                      <span>Added {fmtDate(m.addedOn)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(m)}
                    aria-label={`Remove ${generator.name}`}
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