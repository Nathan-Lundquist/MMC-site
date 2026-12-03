"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { confirmDiscardUnsavedChanges } from "@/lib/unsaved-changes-guard";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  UserCog,
  Package,
  BarChart3,
  DollarSign,
  Settings,
  Shield,
  Upload,
  CloudSnow,
  ClipboardPlus,
  LogOut,
  Menu,
  X,
  Timer,
  CalendarClock,
  Tractor,
  FileBarChart,
  Kanban,
  Leaf,
  MessageSquarePlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChangeRequestWidget } from "@/components/portal/ChangeRequestWidget";
import { CHANGE_REQUEST_ROLES, MANAGER_VISIBLE_ROLES } from "@/lib/constants";
import { useState } from "react";

interface PortalUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** When set, only these roles see this item. Omit to show it to everyone. */
  allowedRoles?: readonly string[];
  exact?: boolean;
}

interface NavSection {
  /** Omit for a flat, unlabeled group of top-level links. */
  heading?: string;
  items: NavItem[];
  /** When set, only these roles see this section. Omit to show it to everyone. */
  allowedRoles?: readonly string[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    items: [{ href: "/portal", label: "Dashboard", icon: LayoutDashboard, exact: true }],
  },
  {
    heading: "Landscape",
    items: [
      { href: "/portal/landscape", label: "Jobs", icon: ClipboardList, exact: true },
      { href: "/portal/materials", label: "Materials", icon: Package },
      { href: "/portal/customers", label: "All Customers", icon: Users },
      { href: "/portal/breakdown", label: "Breakdown", icon: BarChart3 },
      { href: "/portal/costing", label: "Costing", icon: DollarSign },
      { href: "/portal/landscape/settings", label: "Landscape Settings", icon: Settings, allowedRoles: MANAGER_VISIBLE_ROLES },
    ],
  },
  {
    heading: "Clean Ups",
    items: [{ href: "/portal/cleanups", label: "Active Jobs", icon: Leaf, exact: true }],
  },
  {
    heading: "Winter",
    items: [
      { href: "/portal/snow", label: "Storms", icon: CloudSnow },
      { href: "/portal/snow/log", label: "Log Visit", icon: ClipboardPlus },
      { href: "/portal/snow/settings", label: "Snow Settings", icon: Settings, allowedRoles: MANAGER_VISIBLE_ROLES },
    ],
  },
  {
    heading: "Operations",
    items: [
      { href: "/portal/board", label: "Board", icon: Kanban, exact: true },
      { href: "/portal/reports", label: "Reports", icon: FileBarChart },
    ],
  },
  {
    heading: "Time",
    items: [
      { href: "/portal/time", label: "My Clock", icon: Timer, exact: true },
      { href: "/portal/time/log", label: "Time Log", icon: CalendarClock, allowedRoles: MANAGER_VISIBLE_ROLES },
    ],
  },
  {
    heading: "Admin",
    allowedRoles: MANAGER_VISIBLE_ROLES,
    items: [
      { href: "/portal/machines", label: "Maintenance", icon: Tractor },
      { href: "/portal/employees", label: "All Employees", icon: UserCog },
      { href: "/portal/change-requests", label: "Change Requests", icon: MessageSquarePlus, allowedRoles: CHANGE_REQUEST_ROLES },
      { href: "/portal/upload", label: "Upload Data", icon: Upload },
      { href: "/portal/admin", label: "Current Admin", icon: Shield },
      { href: "/portal/settings", label: "Settings", icon: Settings },
    ],
  },
];

function isActive(pathname: string, item: NavItem) {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(item.href + "/");
}

function visibleSections(role: string) {
  return NAV_SECTIONS.filter((s) => !s.allowedRoles || s.allowedRoles.includes(role))
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => !i.allowedRoles || i.allowedRoles.includes(role)),
    }))
    .filter((s) => s.items.length > 0);
}

function NavLinks({
  sections,
  pathname,
  onNavigate,
}: {
  sections: NavSection[];
  pathname: string;
  onNavigate: (e: React.MouseEvent) => void;
}) {
  return (
    <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-5">
      {sections.map((section, si) => (
        <div key={si} className="space-y-0.5">
          {section.heading && (
            <h3 className="px-3 pb-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
              {section.heading}
            </h3>
          )}
          {section.items.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? "bg-brand/10 text-brand"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function UserFooter({ user, initials }: { user: PortalUser; initials: string }) {
  return (
    <div className="border-t border-border p-3">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-full bg-brand/10 text-brand text-xs font-bold flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-foreground truncate">
            {user.name || "Employee"}
          </div>
          <div className="text-[11px] text-muted-foreground capitalize truncate">
            {user.email || user.role.toLowerCase()}
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/portal" className="flex items-center gap-2.5 px-4 h-16 shrink-0 border-b border-border">
      <div className="w-8 h-8 rounded-lg bg-brand text-brand-foreground font-display font-bold text-xs flex items-center justify-center shrink-0">
        MC
      </div>
      <div className="min-w-0">
        <div className="text-sm font-display font-semibold text-foreground leading-none">
          MCC Portal
        </div>
        <div className="text-[11px] text-muted-foreground mt-0.5">
          Clean Cut Ops
        </div>
      </div>
    </Link>
  );
}

export function PortalShell({
  user,
  children,
}: {
  user: PortalUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sections = visibleSections(user.role);

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "MC";

  function handleNavigate(e: React.MouseEvent) {
    if (!confirmDiscardUnsavedChanges()) {
      e.preventDefault();
      return;
    }
    setMobileNavOpen(false);
  }

  return (
    <div className="min-h-screen bg-background lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-border bg-card">
        <Brand />
        <NavLinks sections={sections} pathname={pathname} onNavigate={handleNavigate} />
        <UserFooter user={user} initials={initials} />
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-card/80 backdrop-blur border-b border-border">
        <div className="h-full flex items-center gap-2 px-4">
          <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
            <Menu className="w-5 h-5" />
          </Button>
          <Link href="/portal" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand text-brand-foreground font-display font-bold text-[10px] flex items-center justify-center">
              MC
            </div>
            <span className="text-sm font-display font-semibold text-foreground">MCC Portal</span>
          </Link>
        </div>
      </header>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-foreground/30 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-card flex flex-col shadow-2xl">
            <div className="flex items-center justify-between border-b border-border h-16 px-4 shrink-0">
              <span className="text-sm font-display font-semibold text-foreground">MCC Portal</span>
              <button
                onClick={() => setMobileNavOpen(false)}
                className="p-2 -mr-2 rounded-lg text-muted-foreground hover:bg-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <NavLinks sections={sections} pathname={pathname} onNavigate={handleNavigate} />
            <UserFooter user={user} initials={initials} />
          </div>
        </div>
      )}

      {/* Page content */}
      <main className="flex-1 min-w-0 p-4 lg:p-8">{children}</main>

      {(CHANGE_REQUEST_ROLES as readonly string[]).includes(user.role) && <ChangeRequestWidget />}
    </div>
  );
}
