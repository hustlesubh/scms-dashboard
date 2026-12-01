import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { getCategoriesApi, saveCategoryApi } from "../../../services/apis";
import { ApiError } from "../../../services/genericService";

/* Hardcoded for now — make dynamic later */
const TRAN_ID = 1;
const ORG_ID = 4;
const ENTRY_BY = 46508;                 // TODO: logged-in user's id
const ENTRY_USERNAME = "admin";         // TODO: logged-in username
const ENTRY_EMPNAME = "Administrator";  // TODO: logged-in employee name

/* ---------------- Types (match the API) ---------------- */

interface CategoryRow {
  code: number;
  description: string;
  hospId: number;
  isDrug: string | null;
  isExpire: string | null;
  isLaundry: string | null;
  testId: number | null;
  subTestId: number | null;
  entryBy: number | null;
  entryDate: string | null;
  entryFrom: string | null;
  entryUsername: string | null;
  entryEmpname: string | null;
  transactionCnt: number | null;
}

interface CategoriesResponse {
  status: boolean;
  statusCode: number;
  response: string;
  data: CategoryRow[];
}

interface SaveCategoryResponse {
  status: boolean;
  statusCode: number;
  response: string;
  data: unknown;
}

/* View model used by the table/form */
interface MaterialCategory {
  id: number; // code
  name: string; // description
  isDrug: boolean;
  expiryRequired: boolean;
  isLaundry: boolean;
  testId: number;
  subTestId: number;
}

interface CategoryForm {
  name: string;
  isDrug: boolean;
  expiryRequired: boolean;
  isLaundry: boolean;
}

const EMPTY_FORM: CategoryForm = {
  name: "",
  isDrug: false,
  expiryRequired: false,
  isLaundry: false,
};

const NAME_PATTERN = /^[A-Za-z0-9 ()-]+$/;
const PAGE_SIZES = [10, 25, 50, 100];
const isYes = (v: string | null | undefined) =>
  (v ?? "").trim().toUpperCase() === "Y";

const toCategory = (r: CategoryRow): MaterialCategory => ({
  id: r.code,
  name: (r.description ?? "").trim(),
  isDrug: isYes(r.isDrug),
  expiryRequired: isYes(r.isExpire),
  isLaundry: isYes(r.isLaundry),
  testId: r.testId ?? 0,
  subTestId: r.subTestId ?? 0,
});

/* ---------------- Small UI pieces ---------------- */

function YesNoToggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const options = [
    { text: "Yes", val: true },
    { text: "No", val: false },
  ];
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-base font-medium text-slate-700">{label}</span>
        <span className="text-sm text-slate-400">{hint}</span>
      </div>
      <div
        role="radiogroup"
        aria-label={label}
        className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
      >
        {options.map((o) => {
          const active = value === o.val;
          return (
            <button
              key={o.text}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.val)}
              className={`h-9 min-w-[72px] rounded-md px-4 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200 ${active
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
                }`}
            >
              {o.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function YesNoBadge({ value }: { value: boolean }) {
  return (
    <span
      className={`inline-flex min-w-[48px] justify-center rounded-full px-2.5 py-0.5 text-sm font-medium ${value ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-500"
        }`}
    >
      {value ? "Yes" : "No"}
    </span>
  );
}

/* ---------------- Component ---------------- */

export function ConfigureMaterialCategory() {
  const [items, setItems] = useState<MaterialCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const isEditing = editingId !== null;
  const editingRow = items.find((i) => i.id === editingId) ?? null;

  /* Fetch list */
  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const res = (await getCategoriesApi(
          TRAN_ID,
          { orgId: ORG_ID },
          ac.signal
        )) as CategoriesResponse;
        if (!res.status) throw new Error(res.response || "Failed to load categories");
        setItems((res.data ?? []).map(toCategory));
      } catch (err) {
        if (ac.signal.aborted) return;
        setLoadError(
          err instanceof ApiError || err instanceof Error
            ? err.message
            : "Something went wrong"
        );
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    })();
    return () => ac.abort();
  }, [reloadKey]);

  /* Auto-dismiss the success notice */
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = visibleItems.slice((safePage - 1) * pageSize, safePage * pageSize);
  const from = visibleItems.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, visibleItems.length);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setError("");
    setSubmitError("");
  };

  const startEdit = (item: MaterialCategory) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      isDrug: item.isDrug,
      expiryRequired: item.expiryRequired,
      isLaundry: item.isLaundry,
    });
    setError("");
    setSubmitError("");
    setNotice("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();

    if (!name) return setError("Material category name is required");
    if (!NAME_PATTERN.test(name))
      return setError("Use only letters, numbers, spaces, ( ) and -");
    const duplicate = items.some(
      (i) => i.id !== editingId && i.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) return setError("This category already exists");

    const payload = {
      orgId: ORG_ID,
      description: name,
      isDrug: form.isDrug ? "Y" : "N",
      isExpire: form.expiryRequired ? "Y" : "N",
      isLaundry: form.isLaundry ? "Y" : "N",
      // carried over from the row when editing; 0 for a new category.
      // The spec has no `code` field — if the backend needs it to update, add:
      // code: editingRow?.id ?? 0,
      testId: editingRow?.testId ?? 0,
      subTestId: editingRow?.subTestId ?? 0,
      entryBy: ENTRY_BY,
      entryUsername: ENTRY_USERNAME,
      entryEmpname: ENTRY_EMPNAME,
    };

    try {
      setSaving(true);
      setSubmitError("");
      const res = (await saveCategoryApi(TRAN_ID, payload)) as SaveCategoryResponse;
      if (!res.status) throw new Error(res.response || "Failed to save category");
      setNotice(`“${name}” ${isEditing ? "updated" : "added"}`);
      resetForm();
      setReloadKey((k) => k + 1); // refetch the list
    } catch (err) {
      setSubmitError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
      {/* Form card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {isEditing ? "Edit material category" : "Add material category"}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Categories group inventory items and decide how they are tracked.
          </p>
        </div>

        <div className="space-y-5 px-5 py-5">
          <div>
            <label
              htmlFor="material-category-name"
              className="mb-1.5 block text-base font-medium text-slate-700"
            >
              Material category name <span className="text-red-500">*</span>
            </label>
            <input
              id="material-category-name"
              value={form.name}
              onChange={(e) => {
                setForm((f) => ({ ...f, name: e.target.value }));
                setError("");
              }}
              placeholder="e.g. Surgical Items (NCI)"
              aria-invalid={!!error}
              className={`h-10 w-full rounded-lg border px-3 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 ${error
                ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                }`}
            />
            {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
          </div>

          <YesNoToggle
            label="Is drug"
            hint="Treated as a medicine"
            value={form.isDrug}
            onChange={(v) => setForm((f) => ({ ...f, isDrug: v }))}
          />

          <YesNoToggle
            label="Expiry date required"
            hint="Asked when stock is received"
            value={form.expiryRequired}
            onChange={(v) => setForm((f) => ({ ...f, expiryRequired: v }))}
          />

          <YesNoToggle
            label="Is laundry"
            hint="Linen / laundry items"
            value={form.isLaundry}
            onChange={(v) => setForm((f) => ({ ...f, isLaundry: v }))}
          />

          {submitError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {submitError}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={resetForm}
            className="h-10 rounded-lg border border-slate-200 px-4 text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            {isEditing ? "Cancel edit" : "Clear"}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : isEditing ? (
              <Check size={16} />
            ) : (
              <Plus size={16} />
            )}
            {saving ? "Saving…" : isEditing ? "Update category" : "Save category"}
          </button>
        </div>
      </form>

      {/* List card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Material categories
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {loading
                ? "Loading…"
                : `${items.length} ${items.length === 1 ? "category" : "categories"}`}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search categories…"
                aria-label="Search categories"
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-base outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
              />
            </div>
            <label className="flex items-center gap-2 text-base text-slate-500">
              Rows
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-slate-200 px-2 text-base outline-none focus:border-blue-500"
              >
                {PAGE_SIZES.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {notice && (
          <div className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50 px-5 py-2.5 text-base text-emerald-800">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss"
              className="rounded p-0.5 hover:bg-emerald-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {loadError ? (
          <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
            <AlertCircle size={28} className="text-red-500" />
            <p className="text-base text-slate-700">{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 text-base font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="w-16 px-5 py-3 text-left text-sm font-semibold text-slate-500">
                      Sl no
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-semibold text-slate-500">
                      Item group name
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-semibold text-slate-500">
                      Drug
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-semibold text-slate-500">
                      Expiry required
                    </th>
                    <th className="px-5 py-3 text-left text-sm font-semibold text-slate-500">
                      Laundry
                    </th>
                    <th className="w-24 px-5 py-3 text-right text-sm font-semibold text-slate-500">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        {[10, 52, 12, 12, 12, 16].map((w, j) => (
                          <td key={j} className="px-5 py-3">
                            <div
                              className="h-3 animate-pulse rounded bg-slate-100"
                              style={{ width: `${w * 4}px` }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-14 text-center">
                        <Inbox size={28} className="mx-auto mb-2 text-slate-300" />
                        <p className="text-base text-slate-500">
                          {search
                            ? "No categories match your search"
                            : "No categories yet. Add the first one."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((item, idx) => {
                      const active = item.id === editingId;
                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors ${active ? "bg-blue-50/60" : "hover:bg-slate-50"
                            }`}
                        >
                          <td className="px-5 py-3 text-base tabular-nums text-slate-400">
                            {(safePage - 1) * pageSize + idx + 1}
                          </td>
                          <td className="px-5 py-3 text-base font-medium text-slate-900">
                            {item.name}
                          </td>
                          <td className="px-5 py-3">
                            <YesNoBadge value={item.isDrug} />
                          </td>
                          <td className="px-5 py-3">
                            <YesNoBadge value={item.expiryRequired} />
                          </td>
                          <td className="px-5 py-3">
                            <YesNoBadge value={item.isLaundry} />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              aria-label={`Edit ${item.name}`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Pencil size={14} />
                              Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
             {!loading && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
              <p className="text-base text-slate-500">
                Showing <span className="font-medium text-slate-700">{from}–{to}</span> of{" "}
                <span className="font-medium text-slate-700">{visibleItems.length}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage(safePage - 1)}
                  disabled={safePage <= 1}
                  aria-label="Previous page"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-base text-slate-600">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage(safePage + 1)}
                  disabled={safePage >= totalPages}
                  aria-label="Next page"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  );
}