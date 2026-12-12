"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  CalendarCheck,
  ChevronDown,
  User,
  LogOut,
} from "lucide-react";
import type { PublicPatientUser } from "@/lib/patientsStore";

const NAV_LINKS = [
  { label: "Treatments", href: "#treatments" },
  { label: "How It Works", href: "#process" },
  { label: "Doctors", href: "#doctors" },
  { label: "Testimonials", href: "#testimonials" },
  { label: "FAQ", href: "#faq" },
  { label: "Visit Us", href: "#visit-clinic" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [patient, setPatient] = useState<PublicPatientUser | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    if (profileMenuOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [profileMenuOpen]);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const saved = localStorage.getItem("treevacare_patient_user");
        if (saved) {
          setPatient(JSON.parse(saved) as PublicPatientUser);
        }
      } catch {
        // Ignore invalid localStorage
      }
    });
  }, []);

  function scrollToHref(href: string) {
    const target = document.querySelector(href);
    if (!target) return;
    const headerHeight =
      document.querySelector("header")?.getBoundingClientRect().height ?? 76;
    const top =
      target.getBoundingClientRect().top + window.scrollY - headerHeight;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function handlePatientLogout() {
    localStorage.removeItem("treevacare_patient_user");
    setProfileMenuOpen(false);
    setPatient(null);
    window.location.reload();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-900/10 bg-[#faf7f2]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex shrink-0 items-center gap-2.5 group"
        >
          <span className="flex h-11 w-12 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-900/10 transition-transform group-hover:scale-105 sm:h-12 sm:w-14">
            <img
              src="/images/logo-trimmed.png"
              alt="TreevaCare Logo"
              className="h-full w-full object-contain"
            />
          </span>
          <div className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-tight text-[#132238] sm:text-xl">
              TreevaCare
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-700 sm:text-[11px]">
              Homeopathy
            </span>
          </div>
        </a>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-5 lg:flex xl:gap-7">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                scrollToHref(link.href);
              }}
              className="whitespace-nowrap text-sm font-medium text-[#132238]/80 transition-colors hover:text-amber-700"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* CTA + Patient Login/Sign Up + Staff Portal + Mobile Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="#book-appointment"
            onClick={(e) => {
              e.preventDefault();
              scrollToHref("#book-appointment");
            }}
            className="hidden items-center gap-2 whitespace-nowrap rounded-full bg-[#132238] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-slate-800 sm:inline-flex xl:px-5 xl:py-2.5 xl:text-sm"
          >
            <CalendarCheck className="h-4 w-4 text-amber-300" />
            Book Appointment
          </a>
          {patient ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-700/35 bg-amber-50 px-3 py-1.5 text-xs font-bold text-[#132238] transition-colors hover:bg-amber-100 sm:px-3.5 sm:py-2 cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-amber-700" />
                <span className="max-w-[80px] truncate sm:max-w-[120px]">
                  {patient.name.split(" ")[0]}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#132238]/70 transition-transform ${
                    profileMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-slate-900/10 bg-white p-2 shadow-xl">
                  <div className="border-b border-slate-900/10 px-3 py-2">
                    <p className="truncate text-xs font-bold text-[#132238]">
                      {patient.name}
                    </p>
                    {patient.patientId && (
                      <p className="font-mono text-[10px] font-semibold text-amber-700">
                        {patient.patientId}
                      </p>
                    )}
                    <p className="truncate text-[11px] text-[#132238]/65">
                      {patient.phone}
                    </p>
                  </div>
                  <Link
                    href="/patient"
                    onClick={() => setProfileMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#132238] hover:bg-amber-50"
                  >
                    <User className="h-3.5 w-3.5 text-amber-700" />
                    My Portal &amp; Visits
                  </Link>
                  <button
                    type="button"
                    onClick={handlePatientLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/patient"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-700/35 bg-amber-50/80 px-3 py-1.5 text-xs font-bold text-[#132238] transition-colors hover:bg-amber-100 sm:px-3.5 sm:py-2"
            >
              <User className="h-3.5 w-3.5 text-amber-700" />
              <span className="sm:hidden">Login</span>
              <span className="hidden sm:inline">Login / Sign Up</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/15 text-[#132238] lg:hidden cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-900/10 bg-[#faf7f2] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#132238] hover:bg-slate-900/5"
              >
                {link.label}
              </a>
            ))}
            {patient ? (
              <div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2">
                <Link
                  href="/patient"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-bold text-[#132238]"
                >
                  My Appointments ({patient.name.split(" ")[0]})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    handlePatientLogout();
                    setMobileOpen(false);
                  }}
                  className="text-xs font-semibold text-red-700 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                href="/patient"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-[#132238]"
              >
                Patient Login / Sign Up
              </Link>
            )}
            <a
              href="#book-appointment"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#132238] px-5 py-2.5 text-sm font-semibold text-white"
            >
              <CalendarCheck className="h-4 w-4 text-amber-300" />
              Book Appointment
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
