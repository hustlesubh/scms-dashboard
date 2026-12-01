import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowUpDown,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  Inbox,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Smartphone,
  Trash2,
  Undo2,
  UserCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Static seed data (API wiring comes later)                           */
/* ------------------------------------------------------------------ */

interface Employee {
  id: number;
  code: string;
  salutation: string;
  firstName: string;
  middleName: string;
  lastName: string;
  postscript: string;
  designation: string;
  organization: string;
  landline: string;
  mobile: string;
  email: string;
  state: string;
  district: string;
  active: boolean;
  addedOn: string;
}

type EmployeePayload = Omit<Employee, "id" | "code" | "addedOn">;

const ORGANIZATIONS = [
  "National Health Mission",
  "State Health & Family Welfare Society",
  "District Health & Family Welfare Society",
  "State Programme Management Unit",
];

const SALUTATIONS = ["Mr.", "Ms.", "Mrs.", "Dr.", "Sri", "Smt.", "Prof."];

const DESIGNATIONS = [
  "CHO",
  "Medical Officer",
  "Pharmacist",
  "Senior Pharmacist",
  "Store Keeper",
  "District Store In-charge",
  "ANM",
  "Staff Nurse",
  "Lab Technician",
  "Data Entry Operator",
];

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

const DESIGNATION_STYLES: Record<string, string> = {
  CHO: "bg-blue-50 text-blue-700 ring-blue-200",
  "Medical Officer": "bg-cyan-50 text-cyan-700 ring-cyan-200",
  Pharmacist: "bg-violet-50 text-violet-700 ring-violet-200",
  "Senior Pharmacist": "bg-violet-50 text-violet-700 ring-violet-200",
  "Store Keeper": "bg-amber-50 text-amber-700 ring-amber-200",
  "District Store In-charge": "bg-rose-50 text-rose-700 ring-rose-200",
};

const SEED_EMPLOYEES: Employee[] = [
  { id: 1, code: "EMP-1042", salutation: "Dr.", firstName: "Ayesha", middleName: "", lastName: "Debbarma", postscript: "", designation: "CHO", organization: "National Health Mission", landline: "", mobile: "91-9865732145", email: "ayesha.d@tripura.gov.in", state: "TRIPURA", district: "Dhalai", active: true, addedOn: "2025-11-04" },
  { id: 2, code: "EMP-1017", salutation: "Dr.", firstName: "Rahul", middleName: "", lastName: "Tripura", postscript: "MD", designation: "Medical Officer", organization: "National Health Mission", landline: "0381-2324640", mobile: "91-9436120871", email: "", state: "TRIPURA", district: "West Tripura", active: true, addedOn: "2025-12-19" },
  { id: 3, code: "EMP-0871", salutation: "Sri", firstName: "Biplab", middleName: "", lastName: "Debbarma", postscript: "", designation: "Store Keeper", organization: "State Health & Family Welfare Society", landline: "", mobile: "91-8787654321", email: "", state: "TRIPURA", district: "West Tripura", active: true, addedOn: "2026-01-12" },
  { id: 4, code: "EMP-0934", salutation: "Smt.", firstName: "Moushumi", middleName: "", lastName: "Reang", postscript: "", designation: "Pharmacist", organization: "District Health & Family Welfare Society", landline: "03823-220456", mobile: "", email: "moushumi.r@tripura.gov.in", state: "TRIPURA", district: "Gomati", active: true, addedOn: "2026-02-03" },
  { id: 5, code: "EMP-0768", salutation: "Sri", firstName: "Animesh", middleName: "", lastName: "Chakma", postscript: "", designation: "District Store In-charge", organization: "District Health & Family Welfare Society", landline: "", mobile: "91-9612340987", email: "", state: "TRIPURA", district: "North Tripura", active: true, addedOn: "2026-02-27" },
  { id: 6, code: "EMP-1103", salutation: "Dr.", firstName: "Priya", middleName: "", lastName: "Jamatia", postscript: "MD", designation: "Medical Officer", organization: "National Health Mission", landline: "", mobile: "91-9862014455", email: "priya.j@tripura.gov.in", state: "TRIPURA", district: "South Tripura", active: true, addedOn: "2026-03-15" },
  { id: 7, code: "EMP-2015", salutation: "Mr.", firstName: "Jiban", middleName: "Kanti", lastName: "Majumder", postscript: "", designation: "Senior Pharmacist", organization: "State Health & Family Welfare Society", landline: "0381-2411890", mobile: "", email: "", state: "TRIPURA", district: "West Tripura", active: true, addedOn: "2026-05-08" },
  { id: 8, code: "EMP-2088", salutation: "Mr.", firstName: "Soumen", middleName: "", lastName: "Paul", postscript: "", designation: "Pharmacist", organization: "State Programme Management Unit", landline: "", mobile: "91-7005112233", email: "", state: "TRIPURA", district: "Sipahijala", active: false, addedOn: "2026-06-21" },
  { id: 9, code: "EMP-2102", salutation: "Dr.", firstName: "Joydeep", middleName: "", lastName: "Paul", postscript: "", designation: "Medical Officer", organization: "National Health Mission", landline: "", mobile: "91-9485007712", email: "joydeep.p@tripura.gov.in", state: "TRIPURA", district: "West Tripura", active: true, addedOn: "2026-08-30" },
  { id: 10, code: "EMP-1110", salutation: "Ms.", firstName: "Lainui", middleName: "", lastName: "Debbarma", postscript: "", designation: "CHO", organization: "National Health Mission", landline: "", mobile: "91-8415906642", email: "", state: "TRIPURA", district: "Dhalai", active: true, addedOn: "2026-10-11" },
];

/* ------------------------------------------------------------------ */
/* Helpers & small pieces                                              */
/* ------------------------------------------------------------------ */

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const composeName = (e: {
  salutation: string;
  firstName: string;
  middleName: string;
  lastName: string;
  postscript: string;
}) => {
  const base = [e.salutation, e.firstName, e.middleName, e.lastName]
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" ");
  return e.postscript.trim() ? `${base}, ${e.postscript.trim()}` : base;
};

const initialsOf = (first: string, last: string) =>
  `${first.trim()[0] ?? ""}${last.trim()[0] ?? ""}`.toUpperCase();

function Avatar({ first, last, size = "md" }: { first: string; last: string; size?: "sm" | "md" }) {
  const txt = initialsOf(first, last);
  const cls = size === "sm" ? "h-9 w-9 text-sm" : "h-11 w-11 text-base";
  return (
    <div
      className={`flex ${cls} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 font-semibold text-white shadow-sm`}
    >
      {txt || <UserRound size={size === "sm" ? 16 : 20} />}
    </div>
  );
}

function DesignationBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-medium ring-1 ring-inset ${
        DESIGNATION_STYLES[value] ?? "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {value}
    </span>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-emerald-50 px-2 py-0.5 text-sm font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
      <Check size={12} /> Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-sm font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
      <X size={12} /> Inactive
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

const emptyForm = {
  organization: ORGANIZATIONS[0],
  salutation: "Mr.",
  firstName: "",
  middleName: "",
  lastName: "",
  postscript: "",
  designation: "",
  landline: "",
  mobile: "",
  email: "",
  state: "TRIPURA",
  district: "",
  active: true,
};
type EmployeeForm = typeof emptyForm;
type FormErrors = Partial<Record<keyof EmployeeForm | "contactGroup", string>>;
type SortDir = "none" | "asc" | "desc";
type StatusFilter = "all" | "active" | "inactive";

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function EmployeeAdministration() {
  const [employees, setEmployees] = useState<Employee[]>(SEED_EMPLOYEES);
  const nextId = useRef(100);
  const nextCode = useRef(2103);

  const [form, setForm] = useState<EmployeeForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const [search, setSearch] = useState("");
  const [desigFilter, setDesigFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortDir, setSortDir] = useState<SortDir>("none");

  const [drawerId, setDrawerId] = useState<number | null>(null);
  const [recent, setRecent] = useState<number[]>([]);
  const [notice, setNotice] = useState<{
    tone: "success" | "undo";
    text: string;
    undo?: { emp: Employee; index: number };
  } | null>(null);

  const drawerEmployee = employees.find((e) => e.id === drawerId) ?? null;
  const filtersActive =
    search !== "" || desigFilter !== "all" || districtFilter !== "all" || statusFilter !== "all";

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

  /* Drawer: Escape closes, body scroll locks */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerId !== null ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = employees.filter(
      (e) =>
        (desigFilter === "all" || e.designation === desigFilter) &&
        (districtFilter === "all" || e.district === districtFilter) &&
        (statusFilter === "all" || (statusFilter === "active" ? e.active : !e.active)) &&
        (!q ||
          composeName(e).toLowerCase().includes(q) ||
          e.code.toLowerCase().includes(q) ||
          e.mobile.toLowerCase().includes(q) ||
          e.landline.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          e.designation.toLowerCase().includes(q) ||
          e.district.toLowerCase().includes(q))
    );
    if (sortDir !== "none") {
      list = [...list].sort((a, b) =>
        sortDir === "asc"
          ? composeName(a).localeCompare(composeName(b))
          : composeName(b).localeCompare(composeName(a))
      );
    }
    return list;
  }, [employees, search, desigFilter, districtFilter, statusFilter, sortDir]);

  const stats = useMemo(() => {
    const active = employees.filter((e) => e.active).length;
    const districts = new Set(employees.map((e) => e.district)).size;
    return { total: employees.length, active, districts };
  }, [employees]);

  /* ---------------- Form actions ---------------- */

  const setField = (key: keyof EmployeeForm, value: string | boolean) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({
      ...e,
      [key]: undefined,
      ...(key === "landline" || key === "mobile" || key === "email"
        ? { contactGroup: undefined }
        : {}),
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setErrors({});
    setEditingId(null);
  };

  const clearFilters = () => {
    setSearch("");
    setDesigFilter("all");
    setDistrictFilter("all");
    setStatusFilter("all");
    setSortDir("none");
  };

  const startEdit = (emp: Employee) => {
    setDrawerId(null);
    setEditingId(emp.id);
    setErrors({});
    setForm({
      organization: emp.organization,
      salutation: emp.salutation,
      firstName: emp.firstName,
      middleName: emp.middleName,
      lastName: emp.lastName,
      postscript: emp.postscript,
      designation: emp.designation,
      landline: emp.landline,
      mobile: emp.mobile,
      email: emp.email,
      state: emp.state,
      district: emp.district,
      active: emp.active,
    });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const startNew = () => {
    resetForm();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    const first = form.firstName.trim();
    const last = form.lastName.trim();
    const land = form.landline.trim();
    const mob = form.mobile.trim();
    const mail = form.email.trim();
    const digits = (s: string) => s.replace(/\D/g, "");

    if (!form.organization) next.organization = "Select an organization";
    if (!first) next.firstName = "First name is required";
    if (!last) next.lastName = "Last name is required";
    if (!form.designation) next.designation = "Select a designation";
    if (!form.district) next.district = "Select a district";
    if (!land && !mob && !mail)
      next.contactGroup = "Provide at least one contact — landline, mobile or email.";
    if (land && (digits(land).length < 6 || digits(land).length > 13))
      next.landline = "Enter a valid landline number";
    if (mob && (digits(mob).length < 10 || digits(mob).length > 13))
      next.mobile = "Enter a valid mobile number";
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail))
      next.email = "Enter a valid email address";

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const payload: EmployeePayload = {
      organization: form.organization,
      salutation: form.salutation,
      firstName: first,
      middleName: form.middleName.trim(),
      lastName: last,
      postscript: form.postscript.trim(),
      designation: form.designation,
      landline: land,
      mobile: mob,
      email: mail,
      state: form.state,
      district: form.district,
      active: form.active,
    };

    if (editingId !== null) {
      setEmployees((prev) =>
        prev.map((emp) => (emp.id === editingId ? { ...emp, ...payload } : emp))
      );
      setRecent([editingId]);
      setNotice({ tone: "success", text: `“${composeName(payload)}” updated.` });
    } else {
      const id = nextId.current++;
      const created: Employee = {
        id,
        code: `EMP-${String(nextCode.current++).padStart(4, "0")}`,
        addedOn: new Date().toISOString().slice(0, 10),
        ...payload,
      };
      setEmployees((prev) => [...prev, created]);
      setRecent([id]);
      clearFilters();
      setNotice({ tone: "success", text: `“${composeName(created)}” added as ${created.code}.` });
    }
    setForm(emptyForm);
    setErrors({});
    setEditingId(null);
  };

  /* ---------------- Register actions ---------------- */

  const handleDelete = (emp: Employee) => {
    const index = employees.findIndex((x) => x.id === emp.id);
    setEmployees((prev) => prev.filter((x) => x.id !== emp.id));
    if (drawerId === emp.id) setDrawerId(null);
    if (editingId === emp.id) resetForm();
    setNotice({
      tone: "undo",
      text: `Removed “${composeName(emp)}” from the register.`,
      undo: { emp, index },
    });
  };

  const handleUndo = () => {
    if (!notice?.undo) return;
    const { emp, index } = notice.undo;
    setEmployees((prev) => {
      const next = [...prev];
      next.splice(Math.min(index, next.length), 0, emp);
      return next;
    });
    setRecent([emp.id]);
    setNotice({ tone: "success", text: `“${composeName(emp)}” restored.` });
  };

  const previewName = composeName(form);
  const hasName = form.firstName.trim() !== "" || form.lastName.trim() !== "";

  /* ---------------- Render ---------------- */

  return (
    <div className="space-y-6">
      <style>{`
        .ea-scroll{scrollbar-width:thin;scrollbar-color:#cbd5e1 #f1f5f9;}
        .ea-scroll::-webkit-scrollbar{width:10px;height:10px;}
        .ea-scroll::-webkit-scrollbar-track{background:#f1f5f9;border-radius:8px;}
        .ea-scroll::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:8px;border:2px solid #f1f5f9;}
        .ea-scroll::-webkit-scrollbar-thumb:hover{background:#94a3b8;}
        @keyframes eaFade{from{opacity:0}to{opacity:1}}
        .ea-fade{animation:eaFade .18s ease-out}
        @keyframes eaSlide{from{transform:translateX(28px);opacity:0}to{transform:none;opacity:1}}
        .ea-slide{animation:eaSlide .22s ease-out}
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Employee Administration</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Create, update and manage employee records for store and indent mappings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <Users size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{stats.total}</span> employees
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <UserCheck size={15} className="text-emerald-600" />
            <span className="font-semibold text-slate-900">{stats.active}</span> active
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <MapPin size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{stats.districts}</span> districts
          </span>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800"
          >
            <Plus size={16} /> New employee
          </button>
        </div>
      </div>

      {/* Notice / undo */}
      {notice && (
        <div
          role="status"
          className={`ea-fade flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3 text-base ${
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

      <div className="grid items-start gap-6 xl:grid-cols-[440px_minmax(0,1fr)]">
        {/* Add / Edit form */}
        <div
          ref={formRef}
          className="ea-scroll overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto"
        >
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId !== null ? "Edit employee" : "Add employee"}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              <span className="text-red-500">*</span> mandatory ·{" "}
              <span className="text-emerald-600">#</span> optional contact — at least one required
            </p>
          </div>

          {/* Live identity preview */}
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <Avatar first={form.firstName} last={form.lastName} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold text-slate-900">
                {hasName ? previewName : "New employee"}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {form.designation ? (
                  <DesignationBadge value={form.designation} />
                ) : (
                  <span className="text-sm text-slate-400">Designation not selected</span>
                )}
                {form.district && (
                  <span className="inline-flex items-center gap-1 text-sm text-slate-500">
                    <MapPin size={13} /> {form.district}
                  </span>
                )}
              </div>
            </div>
            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-sm font-semibold tabular-nums text-slate-600">
              {editingId !== null
                ? employees.find((e) => e.id === editingId)?.code
                : `EMP-${String(nextCode.current).padStart(4, "0")}`}
            </span>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5 px-5 py-5">
            <SelectField
              id="ea-org"
              label="Select organization"
              required
              value={form.organization}
              onChange={(v) => setField("organization", v)}
              error={errors.organization}
            >
              {ORGANIZATIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </SelectField>

            {/* Name */}
            <div className="space-y-4">
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
                <SelectField
                  id="ea-salutation"
                  label="Title"
                  value={form.salutation}
                  onChange={(v) => setField("salutation", v)}
                >
                  {SALUTATIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </SelectField>
                <div>
                  <label htmlFor="ea-first" className="mb-1.5 block text-base font-medium text-slate-700">
                    First name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ea-first"
                    value={form.firstName}
                    onChange={(e) => setField("firstName", e.target.value)}
                    placeholder="e.g. Ayesha"
                    aria-invalid={!!errors.firstName}
                    className={inputCls(errors.firstName)}
                  />
                  {errors.firstName && <p className="mt-1.5 text-sm text-red-600">{errors.firstName}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ea-middle" className="mb-1.5 block text-base font-medium text-slate-700">
                    Middle name
                  </label>
                  <input
                    id="ea-middle"
                    value={form.middleName}
                    onChange={(e) => setField("middleName", e.target.value)}
                    placeholder="Optional"
                    className={inputCls()}
                  />
                </div>
                <div>
                  <label htmlFor="ea-last" className="mb-1.5 block text-base font-medium text-slate-700">
                    Last name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ea-last"
                    value={form.lastName}
                    onChange={(e) => setField("lastName", e.target.value)}
                    placeholder="e.g. Debbarma"
                    aria-invalid={!!errors.lastName}
                    className={inputCls(errors.lastName)}
                  />
                  {errors.lastName && <p className="mt-1.5 text-sm text-red-600">{errors.lastName}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="ea-postscript" className="mb-1.5 block text-base font-medium text-slate-700">
                  Postscript
                </label>
                <input
                  id="ea-postscript"
                  value={form.postscript}
                  onChange={(e) => setField("postscript", e.target.value)}
                  placeholder="e.g. MD, PROF"
                  className={inputCls()}
                />
              </div>
            </div>

            <SelectField
              id="ea-designation"
              label="Designation"
              required
              value={form.designation}
              onChange={(v) => setField("designation", v)}
              error={errors.designation}
            >
              <option value="">Select designation…</option>
              {DESIGNATIONS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </SelectField>

            {/* Contact */}
            <div className="space-y-4 rounded-lg border border-slate-200 p-4">
              <div>
                <p className="text-base font-medium text-slate-700">
                  Contact details <span className="text-emerald-600">#</span>
                </p>
                <p className="mt-0.5 text-sm text-slate-500">
                  At least one of landline, mobile or email is required.
                </p>
              </div>
              {errors.contactGroup && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {errors.contactGroup}
                </p>
              )}
              <div>
                <label htmlFor="ea-landline" className="mb-1.5 block text-base font-medium text-slate-700">
                  Land line <span className="text-emerald-600">#</span>
                </label>
                <input
                  id="ea-landline"
                  value={form.landline}
                  onChange={(e) => setField("landline", e.target.value)}
                  inputMode="tel"
                  placeholder="e.g. 91-0381-2324640"
                  aria-invalid={!!errors.landline}
                  className={inputCls(errors.landline)}
                />
                {errors.landline && <p className="mt-1.5 text-sm text-red-600">{errors.landline}</p>}
              </div>
              <div>
                <label htmlFor="ea-mobile" className="mb-1.5 block text-base font-medium text-slate-700">
                  Mobile <span className="text-emerald-600">#</span>
                </label>
                <input
                  id="ea-mobile"
                  value={form.mobile}
                  onChange={(e) => setField("mobile", e.target.value)}
                  inputMode="tel"
                  placeholder="e.g. 91-9865732145"
                  aria-invalid={!!errors.mobile}
                  className={inputCls(errors.mobile)}
                />
                {errors.mobile && <p className="mt-1.5 text-sm text-red-600">{errors.mobile}</p>}
              </div>
              <div>
                <label htmlFor="ea-email" className="mb-1.5 block text-base font-medium text-slate-700">
                  e-mail <span className="text-emerald-600">#</span>
                </label>
                <input
                  id="ea-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  placeholder="name@example.com"
                  aria-invalid={!!errors.email}
                  className={inputCls(errors.email)}
                />
                {errors.email && <p className="mt-1.5 text-sm text-red-600">{errors.email}</p>}
              </div>
            </div>

            {/* Location */}
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                id="ea-state"
                label="Select state"
                required
                value={form.state}
                onChange={(v) => setField("state", v)}
              >
                <option value="TRIPURA">TRIPURA</option>
              </SelectField>
              <SelectField
                id="ea-district"
                label="Select district"
                required
                value={form.district}
                onChange={(v) => setField("district", v)}
                error={errors.district}
              >
                <option value="">Select district…</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </SelectField>
            </div>

            {/* Status */}
            <div>
              <span className="mb-1.5 block text-base font-medium text-slate-700">Status</span>
              <div className="flex h-10 rounded-lg border border-slate-200 p-1">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    type="button"
                    onClick={() => setField("active", v)}
                    className={`flex-1 rounded-md text-sm font-medium transition-colors ${
                      form.active === v
                        ? "bg-blue-700 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {v ? "Active" : "Inactive"}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-sm text-slate-500">
                Inactive employees cannot be mapped to stores or indents.
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={resetForm}
                className="h-10 rounded-lg border border-slate-200 px-4 text-base font-medium text-slate-700 hover:bg-slate-50"
              >
                {editingId !== null ? "Cancel edit" : "Clear"}
              </button>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800"
              >
                {editingId !== null ? <Check size={16} /> : <Plus size={16} />}
                {editingId !== null ? "Update employee" : "Add employee"}
              </button>
            </div>
          </form>
        </div>

        {/* Employee register */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Employee register</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {filtered.length} of {employees.length} employees · click a row for full details
              </p>
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, code, contact…"
                aria-label="Search employees"
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-base outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-72"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3">
            <div className="flex gap-1.5">
              {(["all", "active", "inactive"] as StatusFilter[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`h-9 rounded-lg border px-3 text-sm font-medium capitalize transition-colors ${
                    statusFilter === s
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {s === "all" ? "All" : s}
                </button>
              ))}
            </div>
            <div className="relative">
              <select
                value={desigFilter}
                onChange={(e) => setDesigFilter(e.target.value)}
                aria-label="Filter by designation"
                className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm font-medium text-slate-600 outline-none focus:border-blue-500"
              >
                <option value="all">All designations</option>
                {DESIGNATIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
            <div className="relative">
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                aria-label="Filter by district"
                className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm font-medium text-slate-600 outline-none focus:border-blue-500"
              >
                <option value="all">All districts</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
            {filtersActive && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="ea-scroll max-h-[560px] overflow-auto">
            <table className="w-full min-w-[860px]">
              <thead>
                <tr>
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
                      Employee <ArrowUpDown size={13} />
                      {sortDir !== "none" && (
                        <span className="font-normal">({sortDir === "asc" ? "A–Z" : "Z–A"})</span>
                      )}
                    </button>
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    Designation
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    District
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    Contact
                  </th>
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    Status
                  </th>
                  <th className="sticky top-0 z-10 w-36 border-b border-slate-200 bg-slate-50 px-4 py-3 text-right text-sm font-semibold text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-14 text-center">
                      {employees.length === 0 ? (
                        <>
                          <Users size={28} className="mx-auto mb-2 text-slate-300" />
                          <p className="text-base text-slate-500">
                            No employees yet. Add the first one using the form.
                          </p>
                        </>
                      ) : (
                        <>
                          <Inbox size={28} className="mx-auto mb-2 text-slate-300" />
                          <p className="text-base text-slate-500">No employees match your filters</p>
                          <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-3 inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            Clear filters
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ) : (
                  filtered.map((emp, idx) => (
                    <tr
                      key={emp.id}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest("button")) return;
                        setDrawerId(emp.id);
                      }}
                      className={`cursor-pointer transition-colors ${
                        recent.includes(emp.id)
                          ? "bg-emerald-50/70"
                          : emp.id === editingId
                            ? "bg-blue-50/60"
                            : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-4 py-3 text-base tabular-nums text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar first={emp.firstName} last={emp.lastName} size="sm" />
                          <div className="min-w-0">
                            <p className="text-base font-medium text-slate-900">{composeName(emp)}</p>
                            <p className="text-sm tabular-nums text-slate-400">{emp.code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <DesignationBadge value={emp.designation} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-base text-slate-600">{emp.district}</td>
                      <td className="px-4 py-3">
                        <p className="max-w-[190px] truncate text-base text-slate-600">
                          {emp.mobile || emp.landline || emp.email || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge active={emp.active} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDrawerId(emp.id)}
                            aria-label={`View ${composeName(emp)}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(emp)}
                            aria-label={`Edit ${composeName(emp)}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(emp)}
                            aria-label={`Delete ${composeName(emp)}`}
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
              <span className="font-medium text-slate-700">{employees.length}</span> employees
            </p>
            <p className="text-sm text-slate-500">
              <span className="font-medium text-slate-700">{stats.active}</span> active ·{" "}
              <span className="font-medium text-slate-700">{stats.total - stats.active}</span> inactive
            </p>
          </div>
        </div>
      </div>

      {/* Detail drawer */}
      {drawerEmployee && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <div onClick={() => setDrawerId(null)} className="ea-fade absolute inset-0 bg-slate-900/40" />
          <aside className="ea-slide absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-sm font-semibold tabular-nums text-slate-700">
                {drawerEmployee.code}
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

            <div className="ea-scroll flex-1 overflow-y-auto px-5 py-5">
              <div className="flex items-center gap-3">
                <Avatar first={drawerEmployee.firstName} last={drawerEmployee.lastName} />
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-slate-900">{composeName(drawerEmployee)}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <DesignationBadge value={drawerEmployee.designation} />
                    <StatusBadge active={drawerEmployee.active} />
                  </div>
                </div>
              </div>

              <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <Building2 size={14} /> Organization
                  </dt>
                  <dd className="text-right text-base font-medium text-slate-900">
                    {drawerEmployee.organization}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <MapPin size={14} /> District
                  </dt>
                  <dd className="text-base font-medium text-slate-900">{drawerEmployee.district}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-sm text-slate-500">State</dt>
                  <dd className="text-base font-medium text-slate-900">{drawerEmployee.state}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <Phone size={14} /> Land line
                  </dt>
                  <dd className="text-base font-medium tabular-nums text-slate-900">
                    {drawerEmployee.landline || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <Smartphone size={14} /> Mobile
                  </dt>
                  <dd className="text-base font-medium tabular-nums text-slate-900">
                    {drawerEmployee.mobile || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <Mail size={14} /> e-mail
                  </dt>
                  <dd className="max-w-[220px] truncate text-base font-medium text-slate-900">
                    {drawerEmployee.email || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <CalendarDays size={14} /> Added on
                  </dt>
                  <dd className="text-base font-medium text-slate-900">
                    {fmtDate(drawerEmployee.addedOn)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex gap-2 border-t border-slate-100 px-5 py-4">
              <button
                type="button"
                onClick={() => startEdit(drawerEmployee)}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800"
              >
                <Pencil size={15} /> Edit employee
              </button>
              <button
                type="button"
                onClick={() => handleDelete(drawerEmployee)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 px-4 text-base font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}