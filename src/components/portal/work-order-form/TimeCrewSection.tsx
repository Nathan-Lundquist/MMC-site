"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  TableSelect,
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

function employeeTotalHrs(emp: CrewEmployeeHours) {
  return [emp.jobHours, emp.setupHours, emp.travelHours, emp.unloadHours, emp.deliveryHours].reduce(
    (sum, v) => sum + (parseFloat(v) || 0),
    0
  );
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
  // Day cards start expanded; "Save" collapses to a compact summary line so
  // a job with many logged days doesn't require scrolling past a wall of
  // open cards to add the next one. (Mobile card view only — the desktop
  // day blocks below are always flat, nothing to collapse.)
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

        {/* Mobile: card-per-day with collapsible save state */}
        <div className="sm:hidden space-y-3">
          <Button
            type="button"
            variant="outline"
            onClick={addDay}
            className="w-full h-12 text-sm font-medium gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Day
          </Button>

          {crewRows.length === 0 && (
            <EmptyState text="Add a day, then pick who worked and their hours." />
          )}

          {crewRows.map((row, i) =>
            collapsed.has(i) ? (
              <DaySummary key={i} row={row} employees={employees} onEdit={() => expand(i)} onDelete={() => deleteDay(i)} />
            ) : (
              <DayCard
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
        </div>

        {/* Desktop: one dense table per day, grouped so date/time aren't repeated per employee */}
        <div className="hidden sm:block space-y-3">
          {crewRows.length === 0 && <EmptyState text="Add a day, then pick who worked and their hours." />}
          {crewRows.map((row, i) => (
            <DayTable key={i} index={i} row={row} employees={employees} setCrewRows={setCrewRows} onDelete={() => deleteDay(i)} />
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addDay} className="gap-1.5 text-xs h-9">
            <Plus className="w-3.5 h-3.5" />
            Add Day
          </Button>
        </div>

        <EmployeeHoursTotals crewRows={crewRows} employees={employees} />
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
    </>
  );
}

/** Live running total of hours per employee, across every day on this job. */
function EmployeeHoursTotals({
  crewRows,
  employees,
}: {
  crewRows: CrewRow[];
  employees: { id: string; name: string }[];
}) {
  const totals = new Map<string, number>();
  for (const row of crewRows) {
    for (const emp of row.employees) {
      if (!emp.employeeId) continue;
      totals.set(emp.employeeId, (totals.get(emp.employeeId) || 0) + employeeTotalHrs(emp));
    }
  }

  if (totals.size === 0) return null;

  const sorted = [...totals.entries()]
    .map(([employeeId, hours]) => ({
      name: employees.find((e) => e.id === employeeId)?.name || "Unknown",
      hours,
    }))
    .sort((a, b) => b.hours - a.hours);

  const grandTotal = sorted.reduce((sum, e) => sum + e.hours, 0);

  return (
    <div className="pt-1 border-t border-border">
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mt-3 mb-2">
        Hours by Employee
      </h4>
      <div className="space-y-1">
        {sorted.map((e) => (
          <div key={e.name} className="flex items-center justify-between text-sm">
            <span className="text-foreground">{e.name}</span>
            <span className="font-medium tabular-nums text-foreground">{e.hours.toFixed(2)}h</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between text-sm pt-1.5 mt-1.5 border-t border-border">
        <span className="font-semibold text-foreground">Total man-hours</span>
        <span className="font-semibold tabular-nums text-brand">{grandTotal.toFixed(2)}h</span>
      </div>
    </div>
  );
}

/** Compact read-only line shown once a day is saved/collapsed (mobile only). */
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

function DayCard({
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

  function addEmployee(empId: string) {
    setCrewRows((prev) =>
      prev.map((r, idx) =>
        idx === i ? { ...r, employees: [...r.employees, { employeeId: empId, ...BLANK_HOURS }] } : r
      )
    );
  }

  function removeEmployee(empIdx: number) {
    setCrewRows((prev) =>
      prev.map((r, idx) =>
        idx === i ? { ...r, employees: r.employees.filter((_, eIdx) => eIdx !== empIdx) } : r
      )
    );
  }

  function updateEmployeeHours(empIdx: number, field: keyof CrewEmployeeHours, value: string) {
    setCrewRows((prev) =>
      prev.map((r, idx) =>
        idx === i
          ? {
              ...r,
              employees: r.employees.map((emp, eIdx) =>
                eIdx === empIdx ? { ...emp, [field]: value } : emp
              ),
            }
          : r
      )
    );
  }

  return (
    <div className="p-3 border border-border rounded-lg space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <span className="text-sm font-medium text-foreground">
            {row.date ? fmtDate(row.date) : `Day ${i + 1}`}
          </span>
          {totalHrs > 0 && (
            <span className="text-[11px] font-medium bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">
              {totalHrs.toFixed(1)} man-hrs
            </span>
          )}
        </div>
        <RowDelete onClick={onDelete} />
      </div>

      <Field label="Date" action={<TodayBtn onClick={() => updateRow(setCrewRows, i, "date", todayLocal())} />}>
        <MobileInput type="date" value={row.date} onChange={(e) => updateRow(setCrewRows, i, "date", e.target.value)} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Start" action={<NowBtn onClick={() => updateRow(setCrewRows, i, "startTime", timeNow())} />}>
          <MobileInput type="time" value={row.startTime} onChange={(e) => updateRow(setCrewRows, i, "startTime", e.target.value)} />
        </Field>
        <Field label="End" action={<NowBtn onClick={() => updateRow(setCrewRows, i, "endTime", timeNow())} />}>
          <MobileInput type="time" value={row.endTime} onChange={(e) => updateRow(setCrewRows, i, "endTime", e.target.value)} />
        </Field>
      </div>

      <div className="space-y-2">
        {row.employees.map((emp, eIdx) => {
          const name = employees.find((e) => e.id === emp.employeeId)?.name || "Unknown";
          const empTotal = employeeTotalHrs(emp);
          return (
            <div key={eIdx} className="p-2.5 border border-border rounded-md bg-secondary/20 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">{name}</span>
                <div className="flex items-center gap-2">
                  {empTotal > 0 && (
                    <span className="text-[11px] text-muted-foreground">{empTotal.toFixed(2)}h</span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeEmployee(eIdx)}
                    className="p-1 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    title={`Remove ${name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                <Field label="Job">
                  <MobileInput
                    type="number"
                    inputMode="decimal"
                    step="0.25"
                    value={emp.jobHours}
                    onChange={(e) => updateEmployeeHours(eIdx, "jobHours", e.target.value)}
                  />
                </Field>
                <Field label="Setup">
                  <MobileInput
                    type="number"
                    inputMode="decimal"
                    step="0.25"
                    value={emp.setupHours}
                    onChange={(e) => updateEmployeeHours(eIdx, "setupHours", e.target.value)}
                  />
                </Field>
                <Field label="Travel">
                  <MobileInput
                    type="number"
                    inputMode="decimal"
                    step="0.25"
                    value={emp.travelHours}
                    onChange={(e) => updateEmployeeHours(eIdx, "travelHours", e.target.value)}
                  />
                </Field>
                <Field label="Unload">
                  <MobileInput
                    type="number"
                    inputMode="decimal"
                    step="0.25"
                    value={emp.unloadHours}
                    onChange={(e) => updateEmployeeHours(eIdx, "unloadHours", e.target.value)}
                  />
                </Field>
                <Field label="Delivery">
                  <MobileInput
                    type="number"
                    inputMode="decimal"
                    step="0.25"
                    value={emp.deliveryHours}
                    onChange={(e) => updateEmployeeHours(eIdx, "deliveryHours", e.target.value)}
                  />
                </Field>
              </div>
            </div>
          );
        })}
      </div>

      {available.length > 0 && (
        <MobileSelect value="" onChange={(v) => v && addEmployee(v)}>
          <option value="">+ Add employee...</option>
          {available.map((emp) => (
            <option key={emp.id} value={emp.id}>{emp.name}</option>
          ))}
        </MobileSelect>
      )}

      <Button type="button" variant="outline" onClick={onSave} className="w-full h-10 text-sm font-medium gap-2">
        <Check className="w-4 h-4" />
        Save Day
      </Button>
    </div>
  );
}

/** Desktop: one day = one header row (date/time/total) + a dense employee-hours table underneath. */
function DayTable({
  index: i,
  row,
  employees,
  setCrewRows,
  onDelete,
}: {
  index: number;
  row: CrewRow;
  employees: { id: string; name: string }[];
  setCrewRows: React.Dispatch<React.SetStateAction<CrewRow[]>>;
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

  function removeEmployee(empIdx: number) {
    setCrewRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, employees: r.employees.filter((_, j) => j !== empIdx) } : r))
    );
  }

  function addEmployee(empId: string) {
    setCrewRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, employees: [...r.employees, { employeeId: empId, ...BLANK_HOURS }] } : r))
    );
  }

  return (
    <div className="border border-border rounded-md overflow-hidden">
      <div className="flex items-center gap-3 flex-wrap bg-secondary/40 px-3 py-2 border-b border-border">
        <Field label="Date" className="w-36">
          <TableInput type="date" value={row.date} onChange={(e) => updateField("date", e.target.value)} className="bg-background" />
        </Field>
        <Field label="Start" className="w-28">
          <TableInput type="time" value={row.startTime} onChange={(e) => updateField("startTime", e.target.value)} className="bg-background" />
        </Field>
        <Field label="End" className="w-28">
          <TableInput type="time" value={row.endTime} onChange={(e) => updateField("endTime", e.target.value)} className="bg-background" />
        </Field>
        <div className="flex-1" />
        {totalHrs > 0 && (
          <span className="text-xs font-semibold bg-brand/10 text-brand px-2 py-1 rounded-full whitespace-nowrap">
            {totalHrs.toFixed(2)} man-hrs
          </span>
        )}
        <RowDelete onClick={onDelete} />
      </div>

      <DenseTable columns={["Employee", "Job", "Setup", "Travel", "Unload", "Delivery", "Total"]}>
        {row.employees.map((emp, empIdx) => {
          const empTotal = employeeTotalHrs(emp);
          return (
            <tr key={empIdx} className="border-b border-border last:border-b-0 even:bg-secondary/20">
              <td className="p-0.5 min-w-[140px]">
                <TableSelect value={emp.employeeId} onChange={(v) => updateEmployeeField(empIdx, "employeeId", v)}>
                  <option value="">Select...</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </TableSelect>
              </td>
              <td className="p-0.5 w-20">
                <TableInput type="number" inputMode="decimal" step="0.25" value={emp.jobHours} onChange={(e) => updateEmployeeField(empIdx, "jobHours", e.target.value)} />
              </td>
              <td className="p-0.5 w-20">
                <TableInput type="number" inputMode="decimal" step="0.25" value={emp.setupHours} onChange={(e) => updateEmployeeField(empIdx, "setupHours", e.target.value)} />
              </td>
              <td className="p-0.5 w-20">
                <TableInput type="number" inputMode="decimal" step="0.25" value={emp.travelHours} onChange={(e) => updateEmployeeField(empIdx, "travelHours", e.target.value)} />
              </td>
              <td className="p-0.5 w-20">
                <TableInput type="number" inputMode="decimal" step="0.25" value={emp.unloadHours} onChange={(e) => updateEmployeeField(empIdx, "unloadHours", e.target.value)} />
              </td>
              <td className="p-0.5 w-20">
                <TableInput type="number" inputMode="decimal" step="0.25" value={emp.deliveryHours} onChange={(e) => updateEmployeeField(empIdx, "deliveryHours", e.target.value)} />
              </td>
              <td className="p-0.5 w-16 text-center text-sm tabular-nums text-muted-foreground">
                {empTotal > 0 ? empTotal.toFixed(2) : "—"}
              </td>
              <td className="p-0.5 text-center">
                <TableRowDelete onClick={() => removeEmployee(empIdx)} />
              </td>
            </tr>
          );
        })}
        {row.employees.length === 0 && (
          <tr>
            <td colSpan={8} className="p-3 text-center text-sm text-muted-foreground">
              No crew selected for this day.
            </td>
          </tr>
        )}
      </DenseTable>

      {available.length > 0 && (
        <div className="px-2 py-1.5 border-t border-border">
          <TableSelect value="" onChange={(v) => v && addEmployee(v)} className="max-w-[200px]">
            <option value="">+ Add employee...</option>
            {available.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
          </TableSelect>
        </div>
      )}
    </div>
  );
}
