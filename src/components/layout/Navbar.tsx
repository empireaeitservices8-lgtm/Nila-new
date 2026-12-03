"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search, Menu, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CartIcon } from "@/components/layout/CartIcon";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    if (trimmed) {
      router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/shop");
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-slate-100 shadow-[0_1px_12px_rgba(15,23,42,0.03)]">
      {/* Top Announcement Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs py-2 px-4 text-center font-medium">
        <span>
          100% Pure &amp; Natural Kerala Spices &amp; Pickles — Cash on Delivery Available{" "}
        </span>
        <Link
          href="/shop"
          className="text-orange-400 hover:text-orange-300 font-bold underline underline-offset-4 ml-1"
        >
          Shop Now
        </Link>
      </div>

      {/* Main Nav Row */}
      <div className="max-w-7xl mx-auto flex h-20 items-center justify-between px-4 md:px-6 gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Nila Kitchen Fresh"
              className="h-12 md:h-14 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Desktop Links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-1"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-4 py-2 rounded-full text-[15px] font-semibold transition-colors ${
                  active
                    ? "bg-orange-50 text-orange-600"
                    : "text-slate-600 hover:text-orange-600 hover:bg-slate-50"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Expandable Desktop Search */}
          {searchOpen ? (
            <form
              onSubmit={handleSearchSubmit}
              className="hidden sm:flex items-center bg-slate-50 border border-slate-200 rounded-full pl-3 pr-1.5 py-1 focus-within:border-orange-500 focus-within:ring-1 focus-within:ring-orange-500"
            >
              <Search className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search spices, pickles..."
                className="bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none w-44 lg:w-56"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                }}
                aria-label="Close search"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:inline-flex text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-full"
              aria-label="Search products"
            >
              <Search className="h-5 w-5" />
            </Button>
          )}

          <Link href="/account" aria-label="Account">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-full"
            >
              <User className="h-5 w-5" />
              <span className="sr-only">Account</span>
            </Button>
          </Link>

          <CartIcon />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden text-slate-700 hover:bg-slate-100 rounded-full"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-4 shadow-lg">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search spices, pickles..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm focus:outline-none focus:border-orange-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </form>

          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-4 py-3 rounded-2xl text-base font-semibold transition-colors ${
                    active
                      ? "bg-orange-50 text-orange-600"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/account"
              onClick={() => setMobileOpen(false)}
              className="px-4 py-3 rounded-2xl text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              My Account
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
