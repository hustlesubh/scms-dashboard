import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowUpDown,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  Inbox,
  KeyRound,
  Lock,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Undo2,
  UserRound,
  Users,
  X,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Static seed data (API wiring comes later — passwords are validated  */
/* client-side and will be sent with the create/update payload).       */
/* ------------------------------------------------------------------ */

type UserType = "Administrative" | "General";
type Status = "active" | "expiring" | "expired" | "inactive";
type SortKey = "username" | "employee" | "validUpto";
type Sort = { key: SortKey; dir: "asc" | "desc" } | null;

interface Employee {
  id: string;
  name: string;
  designation: string;
  district: string;
}

interface UserAccount {
  id: number;
  username: string;
  employeeId: string;
  userType: UserType;
  organization: string;
  state: string;
  district: string;
  validUpto: string;
  active: boolean;
  createdOn: string;
}

const ORGANIZATIONS = [
  "National Health Mission",
  "State Health & Family Welfare Society",
  "District Health & Family Welfare Society",
  "State Programme Management Unit",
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

const EMPLOYEES: Employee[] = [
  { id: "EMP-1042", name: "Dr. Ayesha Debbarma", designation: "CHO", district: "Dhalai" },
  { id: "EMP-1017", name: "Dr. Rahul Tripura", designation: "Medical Officer", district: "West Tripura" },
  { id: "EMP-0871", name: "Sri Biplab Debbarma", designation: "Store Keeper", district: "West Tripura" },
  { id: "EMP-0934", name: "Smt. Moushumi Reang", designation: "Pharmacist", district: "Gomati" },
  { id: "EMP-0768", name: "Sri Animesh Chakma", designation: "District Store In-charge", district: "North Tripura" },
  { id: "EMP-1103", name: "Dr. Priya Jamatia", designation: "Medical Officer", district: "South Tripura" },
  { id: "EMP-2015", name: "Mr. Jiban Kanti Majumder", designation: "Senior Pharmacist", district: "West Tripura" },
  { id: "EMP-2088", name: "Mr. Soumen Paul", designation: "Pharmacist", district: "Sipahijala" },
  { id: "EMP-2102", name: "Dr. Joydeep Paul", designation: "Medical Officer", district: "West Tripura" },
  { id: "EMP-1110", name: "Ms. Lainui Debbarma", designation: "CHO", district: "Dhalai" },
];

const SEED_USERS: UserAccount[] = [
  { id: 1, username: "ADM_TRP_7984", employeeId: "EMP-1042", userType: "Administrative", organization: "National Health Mission", state: "TRIPURA", district: "Dhalai", validUpto: "2027-06-30", active: true, createdOn: "2025-11-05" },
  { id: 2, username: "GEN_TRP_4127", employeeId: "EMP-0871", userType: "General", organization: "State Health & Family Welfare Society", state: "TRIPURA", district: "West Tripura", validUpto: "2026-12-10", active: true, createdOn: "2025-12-19" },
  { id: 3, username: "ADM_TRP_8021", employeeId: "EMP-1017", userType: "Administrative", organization: "National Health Mission", state: "TRIPURA", district: "West Tripura", validUpto: "2027-03-31", active: true, createdOn: "2026-01-12" },
  { id: 4, username: "GEN_TRP_4310", employeeId: "EMP-0934", userType: "General", organization: "District Health & Family Welfare Society", state: "TRIPURA", district: "Gomati", validUpto: "2026-10-31", active: true, createdOn: "2026-02-03" },
  { id: 5, username: "GEN_TRP_4355", employeeId: "EMP-0768", userType: "General", organization: "District Health & Family Welfare Society", state: "TRIPURA", district: "North Tripura", validUpto: "2027-01-31", active: true, createdOn: "2026-02-27" },
  { id: 6, username: "ADM_TRP_8102", employeeId: "EMP-1103", userType: "Administrative", organization: "National Health Mission", state: "TRIPURA", district: "South Tripura", validUpto: "2027-09-30", active: true, createdOn: "2026-03-15" },
  { id: 7, username: "GEN_TRP_4402", employeeId: "EMP-2015", userType: "General", organization: "State Health & Family Welfare Society", state: "TRIPURA", district: "West Tripura", validUpto: "2026-12-01", active: true, createdOn: "2026-05-08" },
  { id: 8, username: "GEN_TRP_4488", employeeId: "EMP-2102", userType: "General", organization: "National Health Mission", state: "TRIPURA", district: "West Tripura", validUpto: "2027-02-28", active: false, createdOn: "2026-08-30" },
];

const PASSWORD_RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: "4–12 characters", test: (p) => p.length >= 4 && p.length <= 12 },
  { label: "One uppercase letter (A–Z)", test: (p) => /[A-Z]/.test(p) },
  { label: "One lowercase letter (a–z)", test: (p) => /[a-z]/.test(p) },
  { label: "One numeric digit (0–9)", test: (p) => /\d/.test(p) },
];

/* ---------------- Helpers ---------------- */

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const TODAY = toISO(new Date());
const addDaysISO = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toISO(d);
};
const daysLeft = (iso: string) => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${iso}T00:00:00`).getTime() - t.getTime()) / 86400000);
};
const fmtDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const statusOf = (u: UserAccount): Status => {
  if (!u.active) return "inactive";
  const d = daysLeft(u.validUpto);
  return d < 0 ? "expired" : d <= 30 ? "expiring" : "active";
};
const initials = (name: string) =>
  name
    .replace(/^(?:Dr\.|Mr\.|Ms\.|Mrs\.|Sri|Smt\.)\s+/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();

function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const cls = size === "sm" ? "h-9 w-9 text-sm" : "h-11 w-11 text-base";
  return (
    <div
      className={`flex ${cls} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 font-semibold text-white shadow-sm`}
    >
      {initials(name) || <UserRound size={size === "sm" ? 16 : 20} />}
    </div>
  );
}

function TypeBadge({ value }: { value: UserType }) {
  return value === "Administrative" ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-violet-50 px-2 py-0.5 text-sm font-medium text-violet-700 ring-1 ring-inset ring-violet-200">
      <ShieldCheck size={12} /> Administrative
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-cyan-50 px-2 py-0.5 text-sm font-medium text-cyan-700 ring-1 ring-inset ring-cyan-200">
      <UserRound size={12} /> General
    </span>
  );
}

function StatusBadge({ status }: { status: Status }) {
  if (status === "active")
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-emerald-50 px-2 py-0.5 text-sm font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
        <Check size={12} /> Active
      </span>
    );
  if (status === "expiring")
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-amber-50 px-2 py-0.5 text-sm font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
        <CalendarClock size={12} /> Expiring
      </span>
    );
  if (status === "expired")
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-red-50 px-2 py-0.5 text-sm font-medium text-red-700 ring-1 ring-inset ring-red-200">
        <X size={12} /> Expired
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-sm font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
      <Lock size={12} /> Inactive
    </span>
  );
}

function ValidityPill({ iso }: { iso: string }) {
  const d = daysLeft(iso);
  const cls =
    d < 0
      ? "bg-red-50 text-red-700 ring-red-200"
      : d <= 30
        ? "bg-amber-50 text-amber-700 ring-amber-200"
        : "bg-slate-100 text-slate-600 ring-slate-200";
  const label = d < 0 ? `Expired ${-d}d ago` : d === 0 ? "Ends today" : `${d}d left`;
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-sm font-medium ring-1 ring-inset ${cls}`}>
      {label}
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

function SortTh({
  label,
  k,
  sort,
  onSort,
}: {
  label: string;
  k: SortKey;
  sort: Sort;
  onSort: (k: SortKey) => void;
}) {
  const active = sort?.key === k;
  return (
    <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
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

/* ---------------- Form model ---------------- */

interface UserForm {
  organization: string;
  state: string;
  district: string;
  employeeId: string;
  userType: UserType;
  username: string;
  password: string;
  confirm: string;
  validUpto: string;
  active: boolean;
}
type FormErrors = Partial<Record<keyof UserForm, string>>;
type TypeFilter = "all" | UserType;
type StatusFilter = "all" | Status;

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function UserAdministration() {
  const [users, setUsers] = useState<UserAccount[]>(SEED_USERS);
  const nextId = useRef(100);
  const admNext = useRef(8103);
  const genNext = useRef(4489);

  const makeUsername = (t: UserType) =>
    t === "Administrative" ? `ADM_TRP_${admNext.current++}` : `GEN_TRP_${genNext.current++}`;

  const freshForm = (): UserForm => ({
    organization: ORGANIZATIONS[0],
    state: "TRIPURA",
    district: "",
    employeeId: "",
    userType: "Administrative",
    username: makeUsername("Administrative"),
    password: "",
    confirm: "",
    validUpto: "",
    active: true,
  });

  const [form, setForm] = useState<UserForm>(freshForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<Sort>(null);

  const [drawerId, setDrawerId] = useState<number | null>(null);
  const [recent, setRecent] = useState<number[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    tone: "success" | "undo";
    text: string;
    undo?: { u: UserAccount; index: number };
  } | null>(null);

  const employeeById = useMemo(() => new Map(EMPLOYEES.map((e) => [e.id, e])), []);
  const drawerUser = users.find((u) => u.id === drawerId) ?? null;
  const selectedEmployee = employeeById.get(form.employeeId) ?? null;
  const filtersActive =
    search !== "" || typeFilter !== "all" || districtFilter !== "all" || statusFilter !== "all";

  const availableEmployees = useMemo(() => {
    const taken = new Set(users.filter((u) => u.id !== editingId).map((u) => u.employeeId));
    return EMPLOYEES.filter(
      (e) => (form.district === "" || e.district === form.district) && !taken.has(e.id)
    );
  }, [users, editingId, form.district]);

  /* Effects */
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (recent.length === 0) return;
    const t = setTimeout(() => setRecent([]), 2400);
    return () => clearTimeout(t);
  }, [recent]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(t);
  }, [copied]);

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
    let list = users.filter((u) => {
      const emp = employeeById.get(u.employeeId);
      return (
        (typeFilter === "all" || u.userType === typeFilter) &&
        (districtFilter === "all" || u.district === districtFilter) &&
        (statusFilter === "all" || statusOf(u) === statusFilter) &&
        (!q ||
          u.username.toLowerCase().includes(q) ||
          (emp?.name.toLowerCase().includes(q) ?? false) ||
          u.employeeId.toLowerCase().includes(q) ||
          u.district.toLowerCase().includes(q) ||
          u.organization.toLowerCase().includes(q))
      );
    });
    if (sort) {
      const dir = sort.dir === "asc" ? 1 : -1;
      list = [...list].sort((a, b) => {
        if (sort.key === "validUpto") return a.validUpto.localeCompare(b.validUpto) * dir;
        if (sort.key === "employee")
          return (
            (employeeById.get(a.employeeId)?.name ?? "").localeCompare(
              employeeById.get(b.employeeId)?.name ?? ""
            ) * dir
          );
        return a.username.localeCompare(b.username) * dir;
      });
    }
    return list;
  }, [users, search, typeFilter, districtFilter, statusFilter, sort, employeeById]);

  const stats = useMemo(() => {
    const admin = users.filter((u) => u.userType === "Administrative").length;
    const expiring = users.filter((u) => statusOf(u) === "expiring").length;
    const expired = users.filter((u) => statusOf(u) === "expired").length;
    const enabled = users.filter((u) => u.active && daysLeft(u.validUpto) >= 0).length;
    return { total: users.length, admin, expiring, expired, enabled };
  }, [users]);

  const rulesPassed = PASSWORD_RULES.map((r) => r.test(form.password));
  const score = rulesPassed.filter(Boolean).length;
  const strengthLabel = score <= 1 ? "Weak" : score === 2 ? "Fair" : score === 3 ? "Good" : "Strong";
  const strengthCls = score <= 1 ? "bg-red-500" : score === 2 ? "bg-amber-500" : score === 3 ? "bg-blue-500" : "bg-emerald-500";

  /* ---------------- Actions ---------------- */

  const setField = (key: keyof UserForm, value: string | boolean) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({
      ...e,
      [key]: undefined,
      ...(key === "password" || key === "confirm" ? { confirm: undefined } : {}),
    }));
  };

  const resetForm = () => {
    setForm(freshForm());
    setErrors({});
    setEditingId(null);
    setShowPassword(false);
    setShowConfirm(false);
  };

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setDistrictFilter("all");
    setStatusFilter("all");
    setSort(null);
  };

  const startEdit = (u: UserAccount) => {
    setDrawerId(null);
    setEditingId(u.id);
    setErrors({});
    setShowPassword(false);
    setShowConfirm(false);
    setForm({
      organization: u.organization,
      state: u.state,
      district: u.district,
      employeeId: u.employeeId,
      userType: u.userType,
      username: u.username,
      password: "",
      confirm: "",
      validUpto: u.validUpto,
      active: u.active,
    });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cycleSort = (key: SortKey) =>
    setSort((s) =>
      !s || s.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null
    );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    const pwd = form.password;
    const conf = form.confirm;
    const rulesOk = PASSWORD_RULES.every((r) => r.test(pwd));

    if (!form.organization) next.organization = "Select an organization";
    if (!form.district) next.district = "Select a district";
    if (!form.employeeId) next.employeeId = "Select an employee";
    if (!form.validUpto) next.validUpto = "Validity date is required";
    else if (daysLeft(form.validUpto) < 0) next.validUpto = "Validity cannot be in the past";
    if (users.some((u) => u.username === form.username && u.id !== editingId))
      next.username = "Username already exists — regenerate it";

    if (editingId === null) {
      if (!pwd) next.password = "Password is required";
      else if (!rulesOk) next.password = "Password does not meet all the rules below";
      if (!conf) next.confirm = "Re-type the password";
      else if (pwd && conf !== pwd) next.confirm = "Passwords do not match";
    } else if (pwd || conf) {
      if (!rulesOk) next.password = "Password does not meet all the rules below";
      if (conf !== pwd) next.confirm = "Passwords do not match";
    }

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    if (editingId !== null) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingId
            ? {
                ...u,
                organization: form.organization,
                district: form.district,
                employeeId: form.employeeId,
                userType: form.userType,
                validUpto: form.validUpto,
                active: form.active,
              }
            : u
        )
      );
      setRecent([editingId]);
      setNotice({ tone: "success", text: `Account ${form.username} updated.` });
    } else {
      const id = nextId.current++;
      const created: UserAccount = {
        id,
        username: form.username,
        employeeId: form.employeeId,
        userType: form.userType,
        organization: form.organization,
        state: form.state,
        district: form.district,
        validUpto: form.validUpto,
        active: form.active,
        createdOn: TODAY,
      };
      setUsers((prev) => [...prev, created]);
      setRecent([id]);
      clearFilters();
      setNotice({
        tone: "success",
        text: `Account ${created.username} created for ${employeeById.get(created.employeeId)?.name}.`,
      });
    }
    resetForm();
  };

  const handleDelete = (u: UserAccount) => {
    const index = users.findIndex((x) => x.id === u.id);
    setUsers((prev) => prev.filter((x) => x.id !== u.id));
    if (drawerId === u.id) setDrawerId(null);
    if (editingId === u.id) resetForm();
    setNotice({ tone: "undo", text: `Removed account ${u.username}.`, undo: { u, index } });
  };

  const handleUndo = () => {
    if (!notice?.undo) return;
    const { u, index } = notice.undo;
    setUsers((prev) => {
      const next = [...prev];
      next.splice(Math.min(index, next.length), 0, u);
      return next;
    });
    setRecent([u.id]);
    setNotice({ tone: "success", text: `Account ${u.username} restored.` });
  };

  const copyUsername = async (username: string) => {
    try {
      await navigator.clipboard.writeText(username);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = username;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(username);
  };

  /* ---------------- Render ---------------- */

  return (
    <div className="space-y-6">
      <style>{`
        .ua-scroll{scrollbar-width:thin;scrollbar-color:#cbd5e1 #f1f5f9;}
        .ua-scroll::-webkit-scrollbar{width:10px;height:10px;}
        .ua-scroll::-webkit-scrollbar-track{background:#f1f5f9;border-radius:8px;}
        .ua-scroll::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:8px;border:2px solid #f1f5f9;}
        .ua-scroll::-webkit-scrollbar-thumb:hover{background:#94a3b8;}
        @keyframes uaFade{from{opacity:0}to{opacity:1}}
        .ua-fade{animation:uaFade .18s ease-out}
        @keyframes uaSlide{from{transform:translateX(28px);opacity:0}to{transform:none;opacity:1}}
        .ua-slide{animation:uaSlide .22s ease-out}
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">User Administration</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Provision login accounts for employees — set role, password and validity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <Users size={15} className="text-blue-700" />
            <span className="font-semibold text-slate-900">{stats.total}</span> accounts
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <ShieldCheck size={15} className="text-violet-600" />
            <span className="font-semibold text-slate-900">{stats.admin}</span> administrative
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600">
            <CalendarClock size={15} className={stats.expiring > 0 ? "text-amber-600" : "text-slate-400"} />
            <span className="font-semibold text-slate-900">{stats.expiring}</span> expiring ≤30d
          </span>
        </div>
      </div>

      {/* Notice / undo */}
      {notice && (
        <div
          role="status"
          className={`ua-fade flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3 text-base ${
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
        {/* Create / Edit form */}
        <div
          ref={formRef}
          className="ua-scroll overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {editingId !== null ? "Edit user" : "Create user"}
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                <span className="text-red-500">*</span> mandatory ·{" "}
                <span className="text-emerald-600">#</span> optional
              </p>
            </div>
            <div>
              <label htmlFor="ua-load" className="mb-1 block text-sm font-medium text-slate-600">
                UserName <span className="text-emerald-600">#</span>
              </label>
              <div className="relative">
                <select
                  id="ua-load"
                  value={editingId !== null ? String(editingId) : ""}
                  disabled={users.length === 0}
                  onChange={(e) => {
                    const u = users.find((x) => String(x.id) === e.target.value);
                    if (u) startEdit(u);
                    else resetForm();
                  }}
                  className="h-9 w-44 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 disabled:opacity-50"
                >
                  <option value="">— Select —</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.username}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Live credential preview */}
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <Avatar name={selectedEmployee?.name ?? ""} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold text-slate-900">
                {selectedEmployee?.name ?? "New user account"}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-sm font-semibold text-slate-700">
                  <KeyRound size={12} className="text-slate-400" /> {form.username}
                </span>
                <TypeBadge value={form.userType} />
                {selectedEmployee && (
                  <span className="inline-flex items-center gap-1 text-sm text-slate-500">
                    <MapPin size={13} /> {selectedEmployee.district}
                  </span>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5 px-5 py-5">
            <SelectField
              id="ua-org"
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

            <div className="grid grid-cols-2 gap-3">
              <SelectField id="ua-state" label="Select state" required value={form.state} onChange={(v) => setField("state", v)}>
                <option value="TRIPURA">TRIPURA</option>
              </SelectField>
              <SelectField
                id="ua-district"
                label="Select district"
                required
                value={form.district}
                onChange={(v) => {
                  setForm((f) => ({
                    ...f,
                    district: v,
                    employeeId:
                      f.employeeId && employeeById.get(f.employeeId)?.district !== v ? "" : f.employeeId,
                  }));
                  setErrors((e) => ({ ...e, district: undefined, employeeId: undefined }));
                }}
                error={errors.district}
              >
                <option value="">Select district…</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </SelectField>
            </div>

            <div>
              <SelectField
                id="ua-employee"
                label="Select employee"
                required
                value={form.employeeId}
                onChange={(v) => setField("employeeId", v)}
                error={errors.employeeId}
              >
                <option value="">
                  {availableEmployees.length === 0 ? "No employees available" : "Select employee…"}
                </option>
                {availableEmployees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} — {e.designation} ({e.id})
                  </option>
                ))}
              </SelectField>
              <p className="mt-1.5 text-sm text-slate-500">
                {availableEmployees.length} available
                {form.district ? ` in ${form.district}` : ""} · employees with an account are hidden.
              </p>
            </div>

            {/* User type */}
            <div>
              <span className="mb-1.5 block text-base font-medium text-slate-700">
                User type <span className="text-red-500">*</span>
              </span>
              <div className="flex h-10 rounded-lg border border-slate-200 p-1">
                {(["Administrative", "General"] as UserType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setForm((f) => ({
                        ...f,
                        userType: t,
                        username: editingId === null ? makeUsername(t) : f.username,
                      }));
                      setErrors((e) => ({ ...e, username: undefined }));
                    }}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors ${
                      form.userType === t ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {t === "Administrative" ? <ShieldCheck size={14} /> : <UserRound size={14} />}
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Username */}
            <div>
              <label htmlFor="ua-username" className="mb-1.5 block text-base font-medium text-slate-700">
                Username <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="ua-username"
                  value={form.username}
                  readOnly
                  aria-invalid={!!errors.username}
                  className={`${inputCls(errors.username)} bg-slate-50 font-mono font-semibold tracking-tight`}
                />
                {editingId === null ? (
                  <button
                    type="button"
                    onClick={() => {
                      setForm((f) => ({ ...f, username: makeUsername(f.userType) }));
                      setErrors((e) => ({ ...e, username: undefined }));
                    }}
                    aria-label="Regenerate username"
                    title="Regenerate username"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <RefreshCw size={15} />
                  </button>
                ) : (
                  <span
                    title="Username is permanent"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400"
                  >
                    <Lock size={15} />
                  </span>
                )}
              </div>
              {errors.username ? (
                <p className="mt-1.5 text-sm text-red-600">{errors.username}</p>
              ) : (
                <p className="mt-1.5 text-sm text-slate-500">
                  {editingId === null ? "Auto-generated from user type · TRP = Tripura." : "Username is permanent and cannot be changed."}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="ua-password" className="mb-1.5 block text-base font-medium text-slate-700">
                Password {editingId === null ? <span className="text-red-500">*</span> : <span className="text-emerald-600">#</span>}
              </label>
              <div className="relative">
                <input
                  id="ua-password"
                  type={showPassword ? "text" : "password"}
                  maxLength={12}
                  value={form.password}
                  onChange={(e) => setField("password", e.target.value)}
                  placeholder={editingId === null ? "Set a password" : "Leave blank to keep current"}
                  aria-invalid={!!errors.password}
                  className={`${inputCls(errors.password)} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-sm text-red-600">{errors.password}</p>}

              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {PASSWORD_RULES.map((r, i) => (
                  <span
                    key={r.label}
                    className={`inline-flex items-center gap-1.5 text-sm ${
                      rulesPassed[i] ? "text-emerald-700" : "text-slate-500"
                    }`}
                  >
                    {rulesPassed[i] ? (
                      <Check size={14} className="shrink-0 text-emerald-600" />
                    ) : (
                      <X size={14} className={`shrink-0 ${form.password ? "text-red-400" : "text-slate-300"}`} />
                    )}
                    {r.label}
                  </span>
                ))}
              </div>

              {form.password && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex h-1.5 flex-1 gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className={`flex-1 rounded-full transition-colors ${i < score ? strengthCls : "bg-slate-200"}`}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-medium text-slate-600">{strengthLabel}</span>
                </div>
              )}
            </div>

            {/* Confirm */}
            <div>
              <label htmlFor="ua-confirm" className="mb-1.5 block text-base font-medium text-slate-700">
                Re-type password {editingId === null ? <span className="text-red-500">*</span> : <span className="text-emerald-600">#</span>}
              </label>
              <div className="relative">
                <input
                  id="ua-confirm"
                  type={showConfirm ? "text" : "password"}
                  maxLength={12}
                  value={form.confirm}
                  onChange={(e) => setField("confirm", e.target.value)}
                  placeholder="Repeat the password"
                  aria-invalid={!!errors.confirm}
                  className={`${inputCls(errors.confirm)} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.confirm ? (
                <p className="mt-1.5 text-sm text-red-600">{errors.confirm}</p>
              ) : form.confirm ? (
                form.confirm === form.password ? (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-sm text-emerald-700">
                    <Check size={14} /> Passwords match
                  </p>
                ) : (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-sm text-red-600">
                    <X size={14} /> Passwords do not match
                  </p>
                )
              ) : null}
            </div>

            {/* Valid upto */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="ua-valid" className="block text-base font-medium text-slate-700">
                  Valid upto <span className="text-red-500">*</span>
                </label>
                {form.validUpto && <ValidityPill iso={form.validUpto} />}
              </div>
              <input
                id="ua-valid"
                type="date"
                min={TODAY}
                value={form.validUpto}
                onChange={(e) => setField("validUpto", e.target.value)}
                aria-invalid={!!errors.validUpto}
                className={inputCls(errors.validUpto)}
              />
              {errors.validUpto ? (
                <p className="mt-1.5 text-sm text-red-600">{errors.validUpto}</p>
              ) : (
                <p className="mt-1.5 text-sm text-slate-500">
                  DD/MM/YYYY{form.validUpto ? ` · ${fmtDate(form.validUpto)}` : ""}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[
                  { label: "+30 days", n: 30 },
                  { label: "+90 days", n: 90 },
                  { label: "+1 year", n: 365 },
                ].map((p) => (
                  <button
                    key={p.n}
                    type="button"
                    onClick={() => setField("validUpto", addDaysISO(p.n))}
                    className="h-8 rounded-lg border border-slate-200 px-2.5 text-sm font-medium text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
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
                      form.active === v ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {v ? "Active" : "Inactive"}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-sm text-slate-500">Inactive users cannot sign in.</p>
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
                {editingId !== null ? "Update user" : "Save user"}
              </button>
            </div>
          </form>
        </div>

        {/* Accounts table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">User accounts</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {filtered.length} of {users.length} accounts · click a row for full details
              </p>
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search username, employee…"
                aria-label="Search accounts"
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-base outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-72"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3">
            <div className="flex gap-1.5">
              {(["all", "Administrative", "General"] as TypeFilter[]).map((t) => (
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
                  {t === "all" ? "All types" : t}
                </button>
              ))}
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
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                aria-label="Filter by status"
                className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm font-medium text-slate-600 outline-none focus:border-blue-500"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="expiring">Expiring ≤30d</option>
                <option value="expired">Expired</option>
                <option value="inactive">Inactive</option>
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

          <div className="ua-scroll max-h-[560px] overflow-auto">
            <table className="w-full min-w-[920px]">
              <thead>
                <tr>
                  <th className="sticky top-0 z-10 w-16 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    Sl no
                  </th>
                  <SortTh label="Username" k="username" sort={sort} onSort={cycleSort} />
                  <SortTh label="Employee" k="employee" sort={sort} onSort={cycleSort} />
                  <th className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-500">
                    District
                  </th>
                  <SortTh label="Valid upto" k="validUpto" sort={sort} onSort={cycleSort} />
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
                      {users.length === 0 ? (
                        <>
                          <Users size={28} className="mx-auto mb-2 text-slate-300" />
                          <p className="text-base text-slate-500">
                            No user accounts yet. Create the first one using the form.
                          </p>
                        </>
                      ) : (
                        <>
                          <Inbox size={28} className="mx-auto mb-2 text-slate-300" />
                          <p className="text-base text-slate-500">No accounts match your filters</p>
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
                  filtered.map((u, idx) => {
                    const emp = employeeById.get(u.employeeId);
                    return (
                      <tr
                        key={u.id}
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest("button")) return;
                          setDrawerId(u.id);
                        }}
                        className={`cursor-pointer transition-colors ${
                          recent.includes(u.id)
                            ? "bg-emerald-50/70"
                            : u.id === editingId
                              ? "bg-blue-50/60"
                              : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="px-4 py-3 text-base tabular-nums text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-sm font-semibold text-slate-700">
                            <KeyRound size={12} className="text-slate-400" /> {u.username}
                          </span>
                          <div className="mt-1">
                            <TypeBadge value={u.userType} />
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={emp?.name ?? ""} size="sm" />
                            <div className="min-w-0">
                              <p className="text-base font-medium text-slate-900">{emp?.name ?? "—"}</p>
                              <p className="text-sm tabular-nums text-slate-400">{u.employeeId}</p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-base text-slate-600">{u.district}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="text-base tabular-nums text-slate-900">{fmtDate(u.validUpto)}</p>
                          <div className="mt-1">
                            <ValidityPill iso={u.validUpto} />
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={statusOf(u)} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDrawerId(u.id)}
                              aria-label={`View ${u.username}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(u)}
                              aria-label={`Edit ${u.username}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(u)}
                              aria-label={`Delete ${u.username}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <p className="text-sm text-slate-500">
              Showing <span className="font-medium text-slate-700">{filtered.length}</span> of{" "}
              <span className="font-medium text-slate-700">{users.length}</span> accounts
            </p>
            <p className="text-sm text-slate-500">
              <span className="font-medium text-slate-700">{stats.enabled}</span> enabled ·{" "}
              <span className="font-medium text-slate-700">{stats.expired}</span> expired
            </p>
          </div>
        </div>
      </div>

      {/* Detail drawer */}
      {drawerUser && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <div onClick={() => setDrawerId(null)} className="ua-fade absolute inset-0 bg-slate-900/40" />
          <aside className="ua-slide absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-sm font-semibold text-slate-700">
                <KeyRound size={13} className="text-slate-400" /> {drawerUser.username}
              </span>
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyUsername(drawerUser.username)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-sm font-medium text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                >
                  {copied === drawerUser.username ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  {copied === drawerUser.username ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerId(null)}
                  aria-label="Close details"
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </span>
            </div>

            <div className="ua-scroll flex-1 overflow-y-auto px-5 py-5">
              <div className="flex items-center gap-3">
                <Avatar name={employeeById.get(drawerUser.employeeId)?.name ?? ""} />
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {employeeById.get(drawerUser.employeeId)?.name ?? "—"}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <TypeBadge value={drawerUser.userType} />
                    <StatusBadge status={statusOf(drawerUser)} />
                  </div>
                </div>
              </div>

              <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-sm text-slate-500">Employee code</dt>
                  <dd className="text-base font-medium tabular-nums text-slate-900">{drawerUser.employeeId}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-sm text-slate-500">Designation</dt>
                  <dd className="text-base font-medium text-slate-900">
                    {employeeById.get(drawerUser.employeeId)?.designation ?? "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <Building2 size={14} /> Organization
                  </dt>
                  <dd className="text-right text-base font-medium text-slate-900">{drawerUser.organization}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <MapPin size={14} /> District
                  </dt>
                  <dd className="text-base font-medium text-slate-900">
                    {drawerUser.district}, {drawerUser.state}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <CalendarDays size={14} /> Valid upto
                  </dt>
                  <dd className="flex items-center gap-2 text-base font-medium text-slate-900">
                    {fmtDate(drawerUser.validUpto)} <ValidityPill iso={drawerUser.validUpto} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <Lock size={14} /> Password
                  </dt>
                  <dd className="text-base font-medium text-slate-500">Hidden · set a new one via edit</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                    <CalendarDays size={14} /> Created on
                  </dt>
                  <dd className="text-base font-medium text-slate-900">{fmtDate(drawerUser.createdOn)}</dd>
                </div>
              </dl>
            </div>

            <div className="flex gap-2 border-t border-slate-100 px-5 py-4">
              <button
                type="button"
                onClick={() => startEdit(drawerUser)}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-base font-medium text-white shadow-sm hover:bg-blue-800"
              >
                <Pencil size={15} /> Edit user
              </button>
              <button
                type="button"
                onClick={() => handleDelete(drawerUser)}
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