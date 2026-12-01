import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  getCategoriesApi,
  getSubCategoriesApi,
  addSubCategoryApi,
} from "../../../services/apis";
import { ApiError } from "../../../services/genericService";

/* Hardcoded for now — make dynamic later */
const TRAN_ID = 1;
const ORG_ID = 4;
const ENTRY_BY = 46508;                 // TODO: logged-in user's id
const ENTRY_USERNAME = "admin";         // TODO: logged-in username
const ENTRY_EMPNAME = "Administrator";  // TODO: logged-in employee name

/* ---------------- Types (match the APIs) ---------------- */

interface CategoryRow {
  code: number;
  description: string | null;
}

interface CategoriesResponse {
  status: boolean;
  statusCode: number;
  response: string;
  data: CategoryRow[];
}

interface SubCategoryRow {
  mcode: number;
  code: number;
  hospId: number;
  description: string;
  entryBy: number | null;
  entryFrom: string | null;
  entryUsername: string | null;
  entryEmpname: string | null;
  entryDate: string | null;
}

interface SubCategoriesResponse {
  status: boolean;
  statusCode: number;
  response: string;
  data: SubCategoryRow[];
}

interface SaveSubCategoryResponse {
  status: boolean;
  statusCode: number;
  response: string;
  data: unknown;
}

interface CategoryOption {
  code: number;
  name: string;
}

interface SubCategory {
  id: number; // mcode
  name: string; // description
  addedOn: string | null;
}

const toSubCategory = (r: SubCategoryRow): SubCategory => ({
  id: r.code, // unique sub-category id — mcode is the same (13) on every row
  name: (r.description ?? "").trim(),
  addedOn: r.entryDate,
});

const NAME_PATTERN = /^[A-Za-z0-9 ]+$/;
const PAGE_SIZES = [10, 25, 50, 100];

const fmtDate = (v: string | null | undefined) => {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime())
    ? v
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

/* ---------------- Add sub-category modal ---------------- */

function AddSubCategoryModal({
  categories,
  defaultCategoryId,
  onClose,
  onSaved,
}: {
  categories: CategoryOption[];
  defaultCategoryId: number | null;
  onClose: () => void;
  onSaved: (name: string, categoryCode: number) => void;
}) {
  const [categoryId, setCategoryId] = useState<number>(
    defaultCategoryId ?? categories[0]?.code ?? 0
  );
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [sugLoading, setSugLoading] = useState(false);
  const [sugLoaded, setSugLoaded] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [confirmPending, setConfirmPending] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const categoryName =
    categories.find((c) => c.code === categoryId)?.name ?? "this category";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  /* Load reference sub-categories whenever the modal's category changes */
  useEffect(() => {
    if (!categoryId) {
      setSuggestions([]);
      setSugLoaded(false);
      return;
    }
    const ac = new AbortController();
    (async () => {
      try {
        setSugLoading(true);
        setSugLoaded(false);
        const res = (await getSubCategoriesApi(
          TRAN_ID,
          { orgId: ORG_ID, code: categoryId },
          ac.signal
        )) as SubCategoriesResponse;
        if (!res.status) throw new Error(res.response || "Failed to load suggestions");
        const seen = new Set<string>();
        const names = (res.data ?? [])
          .map((r) => (r.description ?? "").trim())
          .filter((n) => {
            if (!n) return false;
            const k = n.toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });
        setSuggestions(names);
        setSugLoaded(true);
      } catch {
        if (ac.signal.aborted) return;
        setSuggestions([]);
        setSugLoaded(false);
      } finally {
        if (!ac.signal.aborted) setSugLoading(false);
      }
    })();
    return () => ac.abort();
  }, [categoryId]);

  const visibleSuggestions = useMemo(() => {
    const q = name.trim().toLowerCase();
    return q
      ? suggestions.filter((s) => s.toLowerCase().includes(q))
      : suggestions;
  }, [suggestions, name]);

  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current
      ?.querySelector(`[data-idx="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const isKnown = (v: string) =>
    suggestions.some((s) => s.toLowerCase() === v.toLowerCase());

  const pick = (s: string) => {
    setName(s);
    setError("");
    setConfirmPending(false);
    setListOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const doSave = async (value: string) => {
    setSubmitError("");
    const payload = {
      orgId: ORG_ID,
      categoryCode: categoryId,
      description: value,
      entryBy: ENTRY_BY,
      entryUsername: ENTRY_USERNAME,
      entryEmpname: ENTRY_EMPNAME,
    };
    try {
      setSaving(true);
      const res = (await addSubCategoryApi(TRAN_ID, payload)) as SaveSubCategoryResponse;
      if (!res.status) throw new Error(res.response || "Failed to save sub-category");
      onSaved(value, categoryId);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Something went wrong"
      );
      setConfirmPending(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = name.trim();
    if (!value) return setError("Sub-category name is required");
    setError("");

    if (isKnown(value)) {
      void doSave(value);
      return;
    }
    if (!NAME_PATTERN.test(value))
      return setError("Use only letters, numbers and spaces");
    if (sugLoaded && suggestions.length > 0) {
      setConfirmPending(true);
      return;
    }
    void doSave(value);
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && listOpen) {
      e.stopPropagation();
      setListOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!listOpen) setListOpen(true);
      setActiveIndex((i) =>
        visibleSuggestions.length === 0
          ? -1
          : (i + 1) % visibleSuggestions.length
      );
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) =>
        visibleSuggestions.length === 0
          ? -1
          : (i - 1 + visibleSuggestions.length) % visibleSuggestions.length
      );
      return;
    }
    if (
      e.key === "Enter" &&
      listOpen &&
      activeIndex >= 0 &&
      visibleSuggestions[activeIndex]
    ) {
      e.preventDefault();
      pick(visibleSuggestions[activeIndex]);
    }
  };

  const highlight = (text: string) => {
    const q = name.trim();
    if (!q) return text;
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i === -1) return text;
    return (
      <>
        {text.slice(0, i)}
        <span className="font-semibold text-blue-700">
          {text.slice(i, i + q.length)}
        </span>
        {text.slice(i + q.length)}
      </>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add sub-category"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Add sub-category</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5 px-5 py-5">
          <div>
            <label
              htmlFor="sub-category-parent"
              className="mb-1.5 block text-base font-medium text-slate-700"
            >
              Category
            </label>
            <div className="relative">
              <select
                id="sub-category-parent"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(Number(e.target.value));
                  setError("");
                  setConfirmPending(false);
                  setListOpen(false);
                  setActiveIndex(-1);
                }}
                className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-9 text-base text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {categories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="sub-category-name"
              className="mb-1.5 block text-base font-medium text-slate-700"
            >
              Sub-category name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="sub-category-name"
                ref={inputRef}
                autoFocus
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                  setConfirmPending(false);
                  setActiveIndex(-1);
                  setListOpen(true);
                }}
                onFocus={() => setListOpen(true)}
                onBlur={() => {
                  setListOpen(false);
                  setActiveIndex(-1);
                }}
                onKeyDown={onInputKeyDown}
                placeholder="e.g. Surgical gloves"
                aria-invalid={!!error}
                aria-autocomplete="list"
                aria-expanded={listOpen}
                role="combobox"
                className={`h-10 w-full rounded-lg border px-3 pr-9 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 ${error
                  ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                  : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                  }`}
              />
              {sugLoading && (
                <Loader2
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400"
                />
              )}

              {/* Suggestions dropdown */}
              {listOpen && (
                <div
                  ref={listRef}
                  onMouseDown={(e) => e.preventDefault()} // keep input focus on click
                  className="absolute left-0 right-0 top-full z-10 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"
                >
                  <p className="border-b border-slate-100 px-3 py-1.5 text-sm text-slate-400">
                    {sugLoading ? "Loading suggestions…" : `Under ${categoryName}`}
                  </p>
                  {!sugLoading && visibleSuggestions.length === 0 ? (
                    <p className="px-3 py-2.5 text-sm text-slate-500">
                      {name.trim()
                        ? "No matches under this category"
                        : "No sub-categories under this category yet"}
                    </p>
                  ) : (
                    visibleSuggestions.map((s, i) => (
                      <button
                        key={s}
                        type="button"
                        data-idx={i}
                        onClick={() => pick(s)}
                        className={`block w-full px-3 py-2 text-left text-base transition-colors ${i === activeIndex
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-700 hover:bg-slate-50"
                          }`}
                      >
                        {highlight(s)}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            {error ? (
              <p className="mt-1.5 text-sm text-red-600">{error}</p>
            ) : (
              <p className="mt-1.5 text-sm text-slate-400">
                Pick a suggestion, or type a new name - new names need confirmation.
              </p>
            )}
          </div>

          {/* Not-under-this-category confirmation */}
          {confirmPending && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3">
              <p className="flex items-start gap-2 text-sm text-amber-800">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>
                  “{name.trim()}” is not listed under “{categoryName}”. Do you
                  still want to store it?
                </span>
              </p>
              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmPending(false);
                    inputRef.current?.focus();
                  }}
                  className="h-9 rounded-lg border border-amber-300 bg-white px-3 text-sm font-medium text-amber-800 hover:bg-amber-100"
                >
                  Keep editing
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void doSave(name.trim())}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-3 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Yes, store
                </button>
              </div>
            </div>
          )}

          {submitError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {submitError}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-4 text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || confirmPending}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800 disabled:opacity-60"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {saving ? "Saving…" : "Confirm"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- Page ---------------- */

export function ConfigureOtherParameters() {
  /* Categories (dropdown) */
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);
  const [catReloadKey, setCatReloadKey] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  /* Sub-categories (list) */
  const [rows, setRows] = useState<SubCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const busy = catLoading || loading;
  const selectedName = categories.find((c) => c.code === selectedCategory)?.name;

  /* Load categories once → populate dropdown, auto-select the first */
  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        setCatLoading(true);
        setCatError(null);
        const res = (await getCategoriesApi(
          TRAN_ID,
          { orgId: ORG_ID },
          ac.signal
        )) as CategoriesResponse;
        if (!res.status) throw new Error(res.response || "Failed to load categories");
        const opts = (res.data ?? []).map((r) => ({
          code: r.code,
          name: (r.description ?? "").trim(),
        }));
        setCategories(opts);
        setSelectedCategory((prev) => prev ?? (opts.length > 0 ? opts[0].code : null));
      } catch (err) {
        if (ac.signal.aborted) return;
        setCatError(
          err instanceof ApiError || err instanceof Error
            ? err.message
            : "Something went wrong"
        );
      } finally {
        if (!ac.signal.aborted) setCatLoading(false);
      }
    })();
    return () => ac.abort();
  }, [catReloadKey]);

  /* Load sub-categories for the selected category */
  useEffect(() => {
    if (selectedCategory === null) {
      setRows([]);
      setLoading(false);
      setLoadError(null);
      return;
    }
    const ac = new AbortController();
    (async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const res = (await getSubCategoriesApi(
          TRAN_ID,
          { orgId: ORG_ID, code: selectedCategory },
          ac.signal
        )) as SubCategoriesResponse;
        if (!res.status) throw new Error(res.response || "Failed to load sub-categories");
        setRows((res.data ?? []).map(toSubCategory));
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
  }, [selectedCategory, reloadKey]);

  /* Auto-dismiss the success notice */
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const from = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, filtered.length);

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Sub-categories</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {catLoading
                ? "Loading…"
                : `${rows.length} ${rows.length === 1 ? "sub-category" : "sub-categories"}`}
              {selectedName ? ` · ${selectedName}` : ""}
            </p>
          </div>
          <button
            type="button"
            disabled={catLoading || categories.length === 0}
            onClick={() => {
              setNotice("");
              setOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} />
            Add sub-category
          </button>
        </div>

        {/* Notice */}
        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50 px-5 py-2.5 text-base text-emerald-800"
          >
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

        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3 sm:flex-row sm:items-center">
          <div className="relative sm:w-72">
            <select
              value={selectedCategory ?? ""}
              disabled={catLoading || categories.length === 0}
              onChange={(e) => {
                setSelectedCategory(Number(e.target.value));
                setSearch("");
                setPage(1);
              }}
              aria-label="Category"
              className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-9 text-base text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
            >
              {catLoading ? (
                <option value="">Loading categories…</option>
              ) : categories.length === 0 ? (
                <option value="">No categories</option>
              ) : (
                categories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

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
              placeholder="Search sub-categories…"
              aria-label="Search sub-categories"
              className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-base outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
            />
          </div>

          <label className="flex items-center gap-2 text-base text-slate-500 sm:ml-auto">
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

        {catError ? (
          <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
            <AlertCircle size={28} className="text-red-500" />
            <p className="text-base text-slate-700">{catError}</p>
            <button
              type="button"
              onClick={() => setCatReloadKey((k) => k + 1)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-4 text-base font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        ) : loadError ? (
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
                      Sub-category name
                    </th>
                    <th className="w-40 px-5 py-3 text-left text-sm font-semibold text-slate-500">
                      Added
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {busy ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        {[10, 56, 24].map((w, j) => (
                          <td key={j} className="px-5 py-3">
                            <div
                              className="h-3 animate-pulse rounded bg-slate-100"
                              style={{ width: `${w * 4}px` }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : pageItems.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-5 py-14 text-center">
                        <Inbox size={28} className="mx-auto mb-2 text-slate-300" />
                        <p className="text-base text-slate-500">
                          {selectedCategory === null
                            ? "No categories found. Add a material category first."
                            : search
                              ? "No sub-categories match your search"
                              : "No sub-categories yet. Add the first one."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((item, idx) => (
                      <tr key={item.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-5 py-3 text-base tabular-nums text-slate-400">
                          {(safePage - 1) * pageSize + idx + 1}
                        </td>
                        <td className="px-5 py-3 text-base font-medium text-slate-900">
                          {item.name}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-sm text-slate-500">
                          {fmtDate(item.addedOn)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer / pagination */}
            {!busy && selectedCategory !== null && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
                <p className="text-base text-slate-500">
                  Showing <span className="font-medium text-slate-700">{from}–{to}</span> of{" "}
                  <span className="font-medium text-slate-700">{filtered.length}</span>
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

      {open && (
        <AddSubCategoryModal
          categories={categories}
          defaultCategoryId={selectedCategory}
          onClose={() => setOpen(false)}
          onSaved={(name, categoryCode) => {
            setOpen(false);
            setNotice(`“${name}” added`);
            setSearch("");
            setPage(1);
            if (categoryCode !== selectedCategory) setSelectedCategory(categoryCode);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}

