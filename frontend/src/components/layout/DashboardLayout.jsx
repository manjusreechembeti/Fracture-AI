import React, { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import ThreeUIBackground from "../ThreeUIBackground";

export default function DashboardLayout({ children }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans flex flex-col transition-colors duration-250 overflow-x-hidden">
      <ThreeUIBackground variant="subtle" density="subtle" showScanLine={false} />

      {/* Desktop Persistent Sidebar */}
      <div className="hidden lg:block">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((c) => !c)}
        />
      </div>

      {/* Mobile Drawer Sidebar */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile workspace navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#0A1828]/70 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-64 h-full">
            <Sidebar
              isCollapsed={false}
              onToggleCollapse={() => setIsMobileMenuOpen(false)}
              onNavigateMobile={() => setIsMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          isSidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        <Header onToggleMobileMenu={() => setIsMobileMenuOpen((o) => !o)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 relative z-10 max-w-7xl mx-auto w-full">
          {children}
        </main>

        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 py-4 px-6 text-center text-xs text-[var(--text-secondary)] relative z-10">
          <p>
            <strong className="text-[#178582]">FractureAI Platform</strong> &bull; AI-Assisted
            Radiograph Analysis &amp; MURA Validation Research.
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Decision-support &amp; research output only. Not a confirmed medical diagnosis; requires
            licensed physician review.
          </p>
        </footer>
      </div>
    </div>
  );
}
