"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, X, Check, Pencil } from "lucide-react";
import type { CrewRow, CrewEmployeeHours, MachineRow } from "./types";
import { todayLocal, timeNow, fmtDate, updateRow, removeRow } from "./helpers";
import {
  MobileInput,
  MobileSelect,
  Field,
  SectionHeader,
  TodayBtn,
  NowBtn,
  RowDelete,
  EmptyState,
  GroupHeading,
  DenseTable,
  TableInput,
  TableRowDelete,
} from "./form-ui";

interface Props {
  employees: { id: string; name: string }[];
  crewRows: CrewRow[];
  setCrewRows: React.Dispatch<React.SetStateAction<CrewRow[]>>;
  machineRows: MachineRow[];
  setMachineRows: React.Dispatch<React.SetStateAction<MachineRow[]>>;
}

const BLANK_HOURS = { jobHours: "", setupHours: "", travelHours: "", unloadHours: "", deliveryHours: "" };
const BLANK_DAY = { date: todayLocal(), startTime: "", endTime: "", employees: [] };

type HourKey = Exclude<keyof CrewEmployeeHours, "employeeId">;

const HOUR_TYPES: { key: HourKey; label: string }[] = [
  { key: "jobHours", label: "Job" },
  { key: "setupHours", label: "Setup" },
  { key: "travelHours", label: "Travel" },
  { key: "unloadHours", label: "Unload" },
  { key: "deliveryHours", label: "Delivery" },
];

function employeeTotalHrs(emp: CrewEmployeeHours) {
  return HOUR_TYPES.reduce((sum, t) => sum + (parseFloat(emp[t.key]) || 0), 0);
}

function entryTotalHrs(row: CrewRow) {
  return row.employees.reduce((sum, emp) => sum + employeeTotalHrs(emp), 0);
}

function fmtTimeRange(row: CrewRow) {
  if (!row.startTime) return null;
  return row.endTime ? `${row.startTime}–${row.endTime}` : `${row.startTime}–?`;
}

export function TimeCrewSection({
  employees,
  crewRows,
  setCrewRows,
  machineRows,
  setMachineRows,
}: Props) {
  // Days start expanded; "Save" collapses to a compact summary line so a job
  // with many logged days doesn't require scrolling past a wall of open
  // days to add the next one.
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());

  function addDay() {
    setCrewRows((p) => [...p, { ...BLANK_DAY }]);
  }

  function collapse(i: number) {
    setCollapsed((prev) => new Set(prev).add(i));
  }

  function expand(i: number) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.delete(i);
      return next;
    });
  }

  function deleteDay(i: number) {
    removeRow(setCrewRows, i);
    // Index-based collapse state can't be remapped reliably across a
    // delete, so just reset it — every remaining day re-expands.
    setCollapsed(new Set());
  }

  return (
    <>
      <GroupHeading>Time &amp; Crew</GroupHeading>

      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-sm font-semibold text-foreground">Daily Log</h3>
            {crewRows.length > 0 && (
              <span className="text-[10px] font-medium bg-brand/10 text-brand px-1.5 py-0.5 rounded-full">
                {crewRows.length}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {crewRows.length === 0 && (
            <EmptyState text="Add a day, then pick who worked and their hours." />
          )}

          {crewRows.map((row, i) =>
            collapsed.has(i) ? (
              <DaySummary key={i} row={row} employees={employees} onEdit={() => expand(i)} onDelete={() => deleteDay(i)} />
            ) : (
              <DayBlock
                key={i}
                index={i}
                row={row}
                employees={employees}
                setCrewRows={setCrewRows}
                onSave={() => collapse(i)}
                onDelete={() => deleteDay(i)}
              />
            )
          )}

          <Button type="button" variant="outline" onClick={addDay} className="w-full h-11 sm:h-9 sm:w-auto text-sm font-medium gap-2">
            <Plus className="w-4 h-4" />
            Add Day
          </Button>
        </div>
      </Card>

      <Card className="p-4 space-y-3">
        <SectionHeader title="Machines" count={machineRows.length} onAdd={() =>
          setMachineRows((p) => [...p, { vehicleInfo: "", hours: "" }])
        } />

        <div className="sm:hidden space-y-3">
          {machineRows.length === 0 && <EmptyState text="No machines logged." />}
          {machineRows.map((row, i) => (
            <div key={i} className="p-3 border border-border rounded-lg space-y-3">
              <div className="flex items-center justify-end">
                <RowDelete onClick={() => removeRow(setMachineRows, i)} />
              </div>
              <Field label="Vehicle / Machine">
                <MobileInput value={row.vehicleInfo} onChange={(e) => updateRow(setMachineRows, i, "vehicleInfo", e.target.value)} />
              </Field>
              <Field label="Hours">
                <MobileInput type="number" step="0.01" value={row.hours} onChange={(e) => updateRow(setMachineRows, i, "hours", e.target.value)} />
              </Field>
            </div>
          ))}
        </div>

        <DenseTable columns={["Vehicle / Machine", "Hours"]}>
          {machineRows.map((row, i) => (
            <tr key={i} className="border-b border-border last:border-b-0 even:bg-secondary/20">
              <td className="p-0.5">
                <TableInput value={row.vehicleInfo} onChange={(e) => updateRow(setMachineRows, i, "vehicleInfo", e.target.value)} />
              </td>
              <td className="p-0.5 w-28">
                <TableInput type="number" step="0.01" value={row.hours} onChange={(e) => updateRow(setMachineRows, i, "hours", e.target.value)} />
              </td>
              <td className="p-0.5 text-center">
                <TableRowDelete onClick={() => removeRow(setMachineRows, i)} />
              </td>
            </tr>
          ))}
          {machineRows.length === 0 && (
            <tr>
              <td colSpan={3} className="p-3 text-center text-sm text-muted-foreground">
                No machines logged.
              </td>
            </tr>
          )}
        </DenseTable>
      </Card>

      {/* Totals live at the bottom — the running summary of everything entered above. */}
      <EmployeeHoursTotals crewRows={crewRows} employees={employees} />
    </>
  );
}

/** Compact read-only line shown once a day is saved/collapsed. */
function DaySummary({
  row,
  employees,
  onEdit,
  onDelete,
}: {
  row: CrewRow;
  employees: { id: string; name: string }[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const names = row.employees.map(
    (emp) => employees.find((e) => e.id === emp.employeeId)?.name || "—"
  );
  const totalHrs = entryTotalHrs(row);
  const timeRange = fmtTimeRange(row);

  return (
    <div className="w-full flex items-center justify-between gap-2 p-3 border border-border rounded-lg hover:bg-secondary/30 transition-colors">
      <button
        type="button"
        onClick={onEdit}
        className="min-w-0 flex-1 flex items-center gap-2 flex-wrap text-left"
      >
        <span className="text-sm font-medium text-foreground">
          {row.date ? fmtDate(row.date) : "No date"}
        </span>
        {timeRange && <span className="text-xs text-muted-foreground">{timeRange}</span>}
        <span className="text-xs text-muted-foreground truncate">
          {names.length > 0 ? names.join(", ") : "No crew selected"}
        </span>
        {totalHrs > 0 && (
          <span className="text-[11px] font-medium bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded shrink-0">
            {totalHrs.toFixed(1)} man-hrs
          </span>
        )}
      </button>
      <div className="flex items-center gap-1 shrink-0">
        <button type="button" onClick={onEdit} title="Edit" className="p-2 text-muted-foreground hover:text-foreground">
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <RowDelete onClick={onDelete} />
      </div>
    </div>
  );
}

/** One expanded day: date/time header, a small table per hour type, then the crew roster beneath them. */
function DayBlock({
  index: i,
  row,
  employees,
  setCrewRows,
  onSave,
  onDelete,
}: {
  index: number;
  row: CrewRow;
  employees: { id: string; name: string }[];
  setCrewRows: React.Dispatch<React.SetStateAction<CrewRow[]>>;
  onSave: () => void;
  onDelete: () => void;
}) {
  const totalHrs = entryTotalHrs(row);
  const selectedIds = row.employees.map((e) => e.employeeId);
  const available = employees.filter((e) => !selectedIds.includes(e.id));

  function updateField(field: "date" | "startTime" | "endTime", value: string) {
    setCrewRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  }

  function updateEmployeeField(empIdx: number, field: keyof CrewEmployeeHours, value: string) {
    setCrewRows((prev) =>
      prev.map((r, idx) =>
        idx === i
          ? { ...r, employees: r.employees.map((e, j) => (j === empIdx ? { ...e, [field]: value } : e)) }
          : r
      )
    );
  }

  function addEmployee(empId: string) {
    setCrewRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, employees: [...r.employees, { employeeId: empId, ...BLANK_HOURS }] } : r))
    );
  }

  function removeEmployee(empIdx: number) {
    setCrewRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, employees: r.employees.filter((_, j) => j !== empIdx) } : r))
    );
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <div className="flex items-center gap-3 flex-wrap bg-secondary/40 px-3 py-2.5 border-b border-border">
        <Field label="Date" className="w-[9.5rem]" action={<TodayBtn onClick={() => updateField("date", todayLocal())} />}>
          <MobileInput type="date" value={row.date} onChange={(e) => updateField("date", e.target.value)} className="bg-background" />
        </Field>
        <Field label="Start" className="w-36" action={<NowBtn onClick={() => updateField("startTime", timeNow())} />}>
          <MobileInput type="time" value={row.startTime} onChange={(e) => updateField("startTime", e.target.value)} className="bg-background" />
        </Field>
        <Field label="End" className="w-36" action={<NowBtn onClick={() => updateField("endTime", timeNow())} />}>
          <MobileInput type="time" value={row.endTime} onChange={(e) => updateField("endTime", e.target.value)} className="bg-background" />
        </Field>
        <div className="flex-1" />
        {totalHrs > 0 && (
          <span className="text-xs font-semibold bg-brand/10 text-brand px-2 py-1 rounded-full whitespace-nowrap">
            {totalHrs.toFixed(2)} man-hrs
          </span>
        )}
        <RowDelete onClick={onDelete} />
      </div>

      <div className="p-3 space-y-4">
        {row.employees.length === 0 ? (
          <EmptyState text="Add crew below, then fill in their hours here." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {HOUR_TYPES.map((type) => (
              <HourTypeTable
                key={type.key}
                label={type.label}
                field={type.key}
                row={row}
                employees={employees}
                onChange={updateEmployeeField}
              />
            ))}
          </div>
        )}

        <CrewRoster row={row} employees={employees} available={available} onAdd={addEmployee} onRemove={removeEmployee} />

        <Button type="button" variant="outline" onClick={onSave} className="w-full h-10 text-sm font-medium gap-2">
          <Check className="w-4 h-4" />
          Save Day
        </Button>
      </div>
    </div>
  );
}

/** One table for a single hour type (Job, Setup, …) — one row per crew member on this day. */
function HourTypeTable({
  label,
  field,
  row,
  employees,
  onChange,
}: {
  label: string;
  field: keyof CrewEmployeeHours;
  row: CrewRow;
  employees: { id: string; name: string }[];
  onChange: (empIdx: number, field: keyof CrewEmployeeHours, value: string) => void;
}) {
  const total = row.employees.reduce((sum, emp) => sum + (parseFloat(emp[field]) || 0), 0);

  return (
    <div className="border border-border rounded-md overflow-hidden">
      <div className="flex items-center justify-between px-2.5 py-1.5 bg-secondary/30 border-b border-border">
        <span className="text-xs font-semibold text-foreground">{label}</span>
        {total > 0 && <span className="text-[11px] font-medium tabular-nums text-muted-foreground">{total.toFixed(2)}h</span>}
      </div>
      <div className="divide-y divide-border">
        {row.employees.map((emp, empIdx) => (
          <div key={empIdx} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
            <span className="text-sm text-foreground truncate min-w-0">
              {employees.find((e) => e.id === emp.employeeId)?.name || "—"}
            </span>
            <Input
              type="number"
              inputMode="decimal"
              step="0.25"
              value={emp[field]}
              onChange={(e) => onChange(empIdx, field, e.target.value)}
              className="w-16 h-8 text-sm text-right shrink-0 px-1.5"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Who's on this day — add/remove crew membership; hours are entered in the tables above. */
function CrewRoster({
  row,
  employees,
  available,
  onAdd,
  onRemove,
}: {
  row: CrewRow;
  employees: { id: string; name: string }[];
  available: { id: string; name: string }[];
  onAdd: (empId: string) => void;
  onRemove: (empIdx: number) => void;
}) {
  return (
    <div className="pt-1 border-t border-border">
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mt-3 mb-2">Crew</h4>
      <div className="flex flex-wrap gap-2 mb-2">
        {row.employees.length === 0 && <span className="text-sm text-muted-foreground">No crew added yet.</span>}
        {row.employees.map((emp, empIdx) => {
          const name = employees.find((e) => e.id === emp.employeeId)?.name || "Unknown";
          return (
            <span
              key={empIdx}
              className="inline-flex items-center gap-1.5 text-sm font-medium bg-secondary text-secondary-foreground pl-3 pr-1.5 py-1 rounded-full"
            >
              {name}
              <button
                type="button"
                onClick={() => onRemove(empIdx)}
                className="p-0.5 rounded-full hover:text-destructive hover:bg-destructive/10"
                title={`Remove ${name}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          );
        })}
      </div>
      {available.length > 0 && (
        <div className="max-w-xs">
          <MobileSelect value="" onChange={(v) => v && onAdd(v)}>
            <option value="">+ Add employee...</option>
            {available.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
          </MobileSelect>
        </div>
      )}
    </div>
  );
}

/** Live running total — per hour type, per employee, across every day on this job. */
function EmployeeHoursTotals({
  crewRows,
  employees,
}: {
  crewRows: CrewRow[];
  employees: { id: string; name: string }[];
}) {
  const totals = new Map<string, Record<HourKey, number>>();
  for (const row of crewRows) {
    for (const emp of row.employees) {
      if (!emp.employeeId) continue;
      const current = totals.get(emp.employeeId) || {
        jobHours: 0,
        setupHours: 0,
        travelHours: 0,
        unloadHours: 0,
        deliveryHours: 0,
      };
      for (const t of HOUR_TYPES) {
        current[t.key] += parseFloat(emp[t.key]) || 0;
      }
      totals.set(emp.employeeId, current);
    }
  }

  if (totals.size === 0) return null;

  const rows = [...totals.entries()]
    .map(([employeeId, hours]) => ({
      name: employees.find((e) => e.id === employeeId)?.name || "Unknown",
      hours,
      total: HOUR_TYPES.reduce((sum, t) => sum + hours[t.key], 0),
    }))
    .sort((a, b) => b.total - a.total);

  const columnTotals = HOUR_TYPES.map((t) => rows.reduce((sum, r) => sum + r.hours[t.key], 0));
  const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

  return (
    <Card className="p-4">
      <h3 className="font-display text-sm font-semibold text-foreground mb-3">Hours by Employee</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse min-w-[480px]">
          <thead>
            <tr className="border-b border-border">
              <th className="py-1.5 text-left text-xs font-semibold text-muted-foreground">Employee</th>
              {HOUR_TYPES.map((t) => (
                <th key={t.key} className="py-1.5 px-2 text-right text-xs font-semibold text-muted-foreground whitespace-nowrap">
                  {t.label}
                </th>
              ))}
              <th className="py-1.5 pl-2 text-right text-xs font-semibold text-muted-foreground">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-border last:border-b-0">
                <td className="py-1.5 text-foreground">{r.name}</td>
                {HOUR_TYPES.map((t) => (
                  <td key={t.key} className="py-1.5 px-2 text-right tabular-nums text-muted-foreground">
                    {r.hours[t.key] > 0 ? r.hours[t.key].toFixed(2) : "—"}
                  </td>
                ))}
                <td className="py-1.5 pl-2 text-right tabular-nums font-medium text-foreground">{r.total.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border">
              <td className="py-2 font-semibold text-foreground">Total man-hours</td>
              {columnTotals.map((c, idx) => (
                <td key={HOUR_TYPES[idx].key} className="py-2 px-2 text-right tabular-nums font-medium text-muted-foreground">
                  {c > 0 ? c.toFixed(2) : "—"}
                </td>
              ))}
              <td className="py-2 pl-2 text-right tabular-nums font-semibold text-brand">{grandTotal.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
