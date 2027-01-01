"use client";

import Link from "next/link";
import Brand from "@/components/brand";
import SignOut from "@/components/sign-out";
import NotificationBell from "@/components/notification-bell";

type TravelerNavigationProps = {
  active: "overview" | "reservations" | "notifications";
  unreadCount?: number;
};

const items = [
  { href: "/espace", label: "Vue d’ensemble", key: "overview" },
  { href: "/espace/reservations", label: "Mes réservations", key: "reservations" },
  { href: "/espace/notifications", label: "Notifications", key: "notifications" },
] as const;

export default function TravelerNavigation({ active, unreadCount = 0 }: TravelerNavigationProps) {
  return (
    <header className="traveler-nav-enter sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-[0_4px_20px_rgba(15,35,80,.035)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="DOLOKALO, accueil" className="shrink-0 transition-transform duration-200 hover:scale-[1.025]">
          <Brand />
        </Link>
        <nav aria-label="Navigation de l’espace voyageur" className="hidden items-center gap-1 lg:flex">
          {items.map((item, index) => {
            const selected = active === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={selected ? "page" : undefined}
                style={{ animationDelay: `${index * 70}ms` }}
                className={`motion-enter rounded-xl px-4 py-2.5 text-[13px] font-semibold transition duration-200 hover:-translate-y-0.5 ${selected ? "bg-blue-50 text-blue-700 shadow-[inset_0_0_0_1px_rgba(37,99,235,.06)]" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}
              >
                {item.label}
                {item.key === "notifications" && unreadCount > 0 ? (
                  <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <NotificationBell initialCount={unreadCount} />
          <SignOut />
        </div>
      </div>
      <nav aria-label="Navigation mobile de l’espace voyageur" className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden">
        {items.map((item, index) => {
          const selected = active === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={selected ? "page" : undefined}
              style={{ animationDelay: `${index * 55}ms` }}
              className={`motion-enter shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition duration-200 ${selected ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}
            >
              {item.label}
              {item.key === "notifications" && unreadCount > 0 ? ` · ${unreadCount > 99 ? "99+" : unreadCount}` : ""}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
