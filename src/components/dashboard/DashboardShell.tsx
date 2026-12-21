"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  LogOut,
  Menu,
  X,
  CheckCheck,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
} from "lucide-react";
import { AlumnexLogo, AlumnexEmblem } from "@/components/brand/AlumnexLogo";
import { ROLE_LABELS, getInitials, formatDateTime, cn } from "@/lib/utils";

export interface NavItem {
  id: string;
  label: string;
  section?: string;
  icon: React.ReactNode;
  badge?: number;
}

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface DashboardShellProps {
  role: string;
  userName: string;
  userEmail: string;
  subtitle?: string;
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: React.ReactNode;
}

export function DashboardShell({
  role,
  userName,
  userEmail,
  subtitle,
  navItems,
  activeTab,
  onTabChange,
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("alumnex_sidebar_collapsed");
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("alumnex_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const loadNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  // Group nav items by section while preserving order
  const sections: { name: string | null; items: NavItem[] }[] = [];
  for (const item of navItems) {
    const secName = item.section ?? null;
    const last = sections[sections.length - 1];
    if (last && last.name === secName) {
      last.items.push(item);
    } else {
      sections.push({ name: secName, items: [item] });
    }
  }

  const activeItem = navItems.find((n) => n.id === activeTab);

  return (
    <div className="flex min-h-screen bg-midnight text-ivory">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Command Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/[0.08] bg-graphite-950 text-ivory transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          collapsed ? "w-20" : "w-72",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Subtle vertical gold edge sheen */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-champagne/25 to-transparent" />

        {/* Brand header */}
        <div
          className={cn(
            "flex h-20 items-center border-b border-white/[0.08]",
            collapsed ? "justify-center px-2" : "justify-between px-5"
          )}
        >
          <Link href="/" className="focus:outline-none" aria-label="ALUMNEX Home">
            {collapsed ? (
              <AlumnexEmblem theme="dark" size={32} />
            ) : (
              <AlumnexLogo theme="dark" variant="compact" />
            )}
          </Link>
          <button
            className="text-silver hover:text-ivory lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Role status chip */}
        {!collapsed && (
          <div className="border-b border-white/[0.06] px-5 py-4">
            <div className="telemetry-chip w-fit">
              <ShieldCheck className="h-3.5 w-3.5" />
              {ROLE_LABELS[role] ?? role}
            </div>
            {subtitle && (
              <p className="mt-2 truncate text-xs text-silver">{subtitle}</p>
            )}
          </div>
        )}

        {/* Navigation sections */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {sections.map((sec, sIdx) => (
            <div key={`${sec.name ?? "default"}-${sIdx}`}>
              {sec.name && !collapsed && (
                <p className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-silver/70">
                  {sec.name}
                </p>
              )}
              {sec.name && collapsed && sIdx > 0 && (
                <div className="mx-3 mb-3 h-px bg-white/[0.08]" />
              )}
              <div className="space-y-1">
                {sec.items.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onTabChange(item.id);
                        setSidebarOpen(false);
                      }}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex h-11 w-full items-center rounded-md text-left text-sm font-medium transition-all",
                        collapsed ? "justify-center px-0" : "gap-3 px-3.5",
                        active
                          ? "bg-white/[0.07] text-ivory"
                          : "text-mutedwhite/70 hover:bg-white/[0.04] hover:text-ivory"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="activeNavEdge"
                          className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r bg-champagne"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        />
                      )}
                      <span
                        className={cn(
                          "shrink-0 transition-colors",
                          active ? "text-champagne" : "text-silver group-hover:text-ivory"
                        )}
                      >
                        {item.icon}
                      </span>
                      {!collapsed && (
                        <span className="flex-1 truncate">{item.label}</span>
                      )}
                      {!collapsed && typeof item.badge === "number" && item.badge > 0 && (
                        <span className="rounded-sm bg-champagne/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-champagne">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Collapse toggle (desktop) */}
        <div className="hidden border-t border-white/[0.06] px-3 py-2.5 lg:block">
          <button
            onClick={toggleCollapse}
            className={cn(
              "flex h-9 w-full items-center rounded-md text-xs font-medium text-silver transition-colors hover:bg-white/[0.05] hover:text-ivory",
              collapsed ? "justify-center px-0" : "gap-2.5 px-3"
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>

        {/* User identity panel */}
        <div className="border-t border-white/[0.08] p-3.5">
          <div className={cn("flex items-center", collapsed ? "justify-center" : "gap-3")}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-champagne/35 bg-graphite font-mono text-xs font-semibold text-champagne">
              {getInitials(userName || userEmail)}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ivory">{userName}</p>
                <p className="truncate text-xs text-silver">{userEmail}</p>
              </div>
            )}
          </div>

          {!collapsed && !confirmLogout && (
            <button
              onClick={() => setConfirmLogout(true)}
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-md border border-white/10 bg-graphite-850 text-xs font-medium text-mutedwhite/80 transition-all hover:border-champagne/35 hover:bg-graphite hover:text-ivory"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}

          {!collapsed && confirmLogout && (
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={handleLogout}
                className="flex h-9 flex-1 items-center justify-center rounded-md bg-champagne text-xs font-semibold text-midnight hover:bg-champagne-light"
              >
                Confirm
              </button>
              <button
                onClick={() => setConfirmLogout(false)}
                className="flex h-9 flex-1 items-center justify-center rounded-md border border-white/15 text-xs font-medium text-mutedwhite hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          )}

          {collapsed && (
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="mt-2.5 flex h-9 w-full items-center justify-center rounded-md border border-white/10 text-silver hover:border-champagne/40 hover:text-champagne"
              aria-label="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col bg-midnight">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-white/[0.08] bg-midnight/90 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-md p-2 text-ivory hover:bg-white/[0.06] lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-champagne/80">
                {activeItem?.section ?? "WORKSPACE"}
              </p>
              <h1 className="font-serif text-2xl font-medium tracking-tight text-ivory">
                {activeItem?.label ?? "Command Centre"}
              </h1>
            </div>
          </div>

          <div className="relative flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-md border border-white/10 bg-graphite-800 px-3 py-1.5 font-mono text-[11px] text-silver sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-electric" />
              <span>REACTOR ONLINE</span>
            </div>

            <button
              onClick={() => {
                setNotifOpen((v) => !v);
                if (!notifOpen) loadNotifications();
              }}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/[0.12] bg-obsidian text-ivory transition-colors hover:border-champagne/40 hover:bg-graphite"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-champagne px-1 font-mono text-[10px] font-bold text-midnight shadow-gold-sm">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-lg border border-white/15 bg-obsidian shadow-elevated sm:w-96"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                    <span className="text-sm font-semibold text-ivory">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-champagne hover:text-champagne-light"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-white/[0.06] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-silver">
                        All caught up. No notifications.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "px-4 py-3 text-left transition-colors hover:bg-white/[0.03]",
                            !n.isRead && "bg-champagne/[0.06]"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-champagne">
                              {n.type}
                            </span>
                            <span className="font-mono text-[10px] text-silver/80">
                              {formatDateTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-ivory">{n.title}</p>
                          <p className="mt-0.5 text-xs text-mutedwhite/70">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-8">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
