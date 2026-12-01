import { useState, type ComponentType } from "react";
import { ConfigureMaterialCategory } from "./admin-panel-component/ConfigureMaterialCategory";
import { ConfigureOtherParameters } from "./admin-panel-component/ ConfigureOtherParameters";

type AdminTab = {
  id: string;
  label: string;
  component: ComponentType;
};

const TABS: AdminTab[] = [
  {
    id: "material-category",
    label: "Configure Material Category",
    component: ConfigureMaterialCategory,
  },
  {
    id: "other-parameters",
    label: "Configure Other Parameters",
    component: ConfigureOtherParameters,
  },
];

export function AdminPanel() {
  const [activeId, setActiveId] = useState(TABS[0].id);
  const ActiveComponent = TABS.find((t) => t.id === activeId)!.component;

  return (
    <div className="px-5 py-6 lg:px-7">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Admin panel</h1>
        <p className="mt-1 text-base text-slate-500">
          Manage settings and data for your organisation.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Admin panel sections"
        className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200"
      >
        {TABS.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActiveId(tab.id)}
              className={`
                -mb-px whitespace-nowrap
                border-b-2 px-5 py-3
                text-base font-medium
                transition-colors
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200
                ${
                  isActive
                    ? "border-blue-700 text-blue-700"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
                }
              `}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${activeId}`}
        aria-labelledby={`tab-${activeId}`}
      >
        <ActiveComponent />
      </div>
    </div>
  );
}