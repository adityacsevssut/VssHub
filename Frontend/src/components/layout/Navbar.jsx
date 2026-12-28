'use client';

import React from 'react';
import {
  Heart,
  ShoppingBag,
  User,
  LogIn,
  LogOut,
  MessagesSquare,
  Package,
  FolderKanban,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';

export default function Navbar({
  activePage,
  isTransparentNav,
  mobileMenuOpen,
  setMobileMenuOpen,
  accountMenuOpen,
  setAccountMenuOpen,
  accountMenuRef,
  currentUser,
  totalItems,
  goHome,
  openLoginPage,
  openManageAccountPage,
  openWishlistPage,
  openMyProductPage,
  openMyProjectsPage,
  openFreelancersChatPage,
  openDevPortalPage,
  openAboutPage,
  wishlistCount = 0,
  purchasedCount = 0,
  myProjectsCount = 0,
  freelancerRequestCount = 0,
  handleLogout,
  setBagOpen,
}) {
  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 ${
          isTransparentNav
            ? 'bg-transparent border-b border-transparent transition-colors duration-200'
            : mobileMenuOpen
              ? 'bg-white border-b border-[#e5eeee]'
              : 'bg-white/95 backdrop-blur-md border-b border-[#e5eeee] transition-colors duration-200'
        }`}
      >
        <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          {/* Left: Mobile Sidebar Trigger + Desktop Wordmark */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                setMobileMenuOpen((v) => !v);
              }}
              aria-label="Toggle sidebar menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden -ml-1 p-1.5 text-[#2f7572] hover:opacity-75 transition-opacity inline-flex items-center justify-center focus:outline-none"
            >
              <span className="relative w-5 h-[15px]" aria-hidden="true">
                <span
                  className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-200 ${
                    mobileMenuOpen ? 'top-[6.5px] w-5 rotate-45' : 'top-0 w-5'
                  }`}
                />
                <span
                  className={`absolute left-0 top-[6.5px] h-[2px] rounded-full bg-current transition-all duration-200 ${
                    mobileMenuOpen ? 'w-0 opacity-0' : 'w-3 opacity-100'
                  }`}
                />
                <span
                  className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-200 ${
                    mobileMenuOpen ? 'top-[6.5px] w-5 -rotate-45' : 'top-[13px] w-4'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={() => goHome()}
              className="hidden md:flex items-center focus:outline-none group"
            >
              <span className="text-xl sm:text-2xl font-bold uppercase tracking-wider text-[#2f7572] group-hover:opacity-85 transition-opacity">
                FYVORA
              </span>
            </button>
          </div>

          {/* Mobile Center Wordmark */}
          <button
            type="button"
            onClick={() => goHome()}
            className="md:hidden absolute left-1/2 -translate-x-1/2 flex items-center focus:outline-none group"
          >
            <span className="text-xl font-bold uppercase tracking-wider text-[#2f7572] group-hover:opacity-85 transition-opacity">
              FYVORA
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <button
              onClick={() => goHome()}
              className={`pb-0.5 transition-colors ${
                activePage === 'home'
                  ? 'text-[#2f7572] border-b-2 border-[#5cbdb9]'
                  : 'text-slate-700 hover:text-[#2f7572]'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => goHome('services-section')}
              className={`pb-0.5 transition-colors ${
                activePage === 'shop' ||
                activePage === 'category' ||
                activePage === 'custom-template'
                  ? 'text-[#2f7572] border-b-2 border-[#5cbdb9]'
                  : 'text-slate-700 hover:text-[#2f7572]'
              }`}
            >
              Our Services
            </button>
            <button
              onClick={() => goHome('freelancers-section')}
              className="text-slate-700 hover:text-[#2f7572] transition-colors"
            >
              Know Our Freelancers
            </button>
            <button
              onClick={() => openAboutPage()}
              className={`pb-0.5 transition-colors ${
                activePage === 'about'
                  ? 'text-[#2f7572] border-b-2 border-[#5cbdb9]'
                  : 'text-slate-700 hover:text-[#2f7572]'
              }`}
            >
              About Fyvora
            </button>
          </nav>

          {/* Top-Right Actions: Login Icon (logged out) or Account Menu (logged in) */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {currentUser ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAccountMenuOpen((v) => !v);
                  }}
                  aria-label="Account"
                  aria-expanded={accountMenuOpen}
                  title="Account"
                  className={`relative -mr-1 p-1.5 inline-flex items-center justify-center transition-opacity focus:outline-none ${
                    accountMenuOpen
                      ? 'text-[#1d4d4b]'
                      : 'text-[#2f7572] hover:opacity-75'
                  }`}
                >
                  <User className="w-5 h-5" strokeWidth={2} />
                  {totalItems > 0 && (
                    <span
                      className="absolute top-1 right-0.5 w-2 h-2 rounded-full bg-[#5cbdb9] ring-2 ring-white"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl bg-white shadow-[0_14px_38px_-10px_rgba(15,23,42,0.16)] py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-sm font-semibold text-slate-900 break-words leading-snug">
                        {currentUser.name}
                      </p>
                      <p className="text-xs text-[#2f7572] font-medium mt-0.5">
                        Account Type :{' '}
                        {currentUser.role === 'freelancer'
                          ? 'Freelancer'
                          : 'Student'}
                      </p>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={openManageAccountPage}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572] transition-colors text-left"
                      >
                        <SlidersHorizontal
                          className="w-4 h-4 text-[#2f7572] shrink-0"
                          strokeWidth={1.75}
                        />
                        <span>Manage Your Account</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setMobileMenuOpen(false);
                          setBagOpen(true);
                        }}
                        aria-label="Open Cart"
                        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572] transition-colors text-left"
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <ShoppingBag
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">Cart</span>
                        </span>
                        {totalItems > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#fbe3e8] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {totalItems}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={openWishlistPage}
                        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572] transition-colors text-left"
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <Heart
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">Wishlist</span>
                        </span>
                        {wishlistCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {wishlistCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={openMyProductPage}
                        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572] transition-colors text-left"
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <Package
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">My Product</span>
                        </span>
                        {purchasedCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {purchasedCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={openMyProjectsPage}
                        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572] transition-colors text-left"
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <FolderKanban
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">My Projects</span>
                        </span>
                        {myProjectsCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {myProjectsCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={openFreelancersChatPage}
                        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#f4fbfa] hover:text-[#2f7572] transition-colors text-left"
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <MessagesSquare
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">
                            {currentUser.role === 'freelancer'
                              ? 'Client Chat'
                              : 'Freelancers (Chat)'}
                          </span>
                        </span>
                        {freelancerRequestCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ebf6f5] text-[#2f7572] text-[11px] font-semibold tabular-nums shrink-0">
                            {freelancerRequestCount}
                          </span>
                        )}
                      </button>

                      {currentUser.isDeveloper && (
                        <button
                          type="button"
                          onClick={openDevPortalPage}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-[#2f7572] bg-[#f4fbfa]/70 hover:bg-[#ebf6f5] transition-colors text-left border-y border-[#e7f2f0]"
                        >
                          <Terminal
                            className="w-4 h-4 text-[#2f7572] shrink-0"
                            strokeWidth={2}
                          />
                          <span>Dev Mode</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50/70 hover:text-rose-700 transition-colors text-left"
                      >
                        <LogOut
                          className="w-4 h-4 shrink-0"
                          strokeWidth={1.75}
                        />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openLoginPage('login')}
                aria-label="Login"
                title="Login"
                className="-mr-1 p-1.5 text-[#2f7572] hover:opacity-75 transition-opacity inline-flex items-center justify-center focus:outline-none"
              >
                <LogIn className="w-5 h-5" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Left Sidebar Drawer (Outside <header> so backdrop-blur never traps fixed positioning) */}
      {mobileMenuOpen && (
        <>
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden fixed inset-0 top-16 sm:top-20 bg-slate-900/20 backdrop-blur-[1px] z-30"
            aria-hidden="true"
          />
          <aside className="md:hidden fixed top-16 sm:top-20 left-0 bottom-0 w-72 max-w-[82vw] bg-white border-r border-[#e5eeee] px-4 py-5 flex flex-col justify-between overflow-y-auto shadow-[8px_8px_24px_-16px_rgba(47,117,114,0.16)] z-40">
            <div className="space-y-1.5">
              <button
                onClick={() => goHome()}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  activePage === 'home'
                    ? 'bg-[#ebf6f5] text-[#2f7572] font-semibold'
                    : 'font-medium text-slate-700 hover:bg-[#ebf6f5] hover:text-[#2f7572]'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => goHome('services-section')}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  activePage === 'shop'
                    ? 'bg-[#ebf6f5] text-[#2f7572] font-semibold'
                    : 'font-medium text-slate-700 hover:bg-[#ebf6f5] hover:text-[#2f7572]'
                }`}
              >
                Our Services
              </button>
              <button
                onClick={() => goHome('freelancers-section')}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-[#ebf6f5] hover:text-[#2f7572] transition-colors"
              >
                Know Our Freelancers
              </button>
              <button
                onClick={() => openAboutPage()}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  activePage === 'about'
                    ? 'bg-[#ebf6f5] text-[#2f7572] font-semibold'
                    : 'font-medium text-slate-700 hover:bg-[#ebf6f5] hover:text-[#2f7572]'
                }`}
              >
                About Fyvora
              </button>
            </div>

            {!currentUser && (
              <div className="pt-4">
                <button
                  onClick={() => openLoginPage('login')}
                  className="w-full py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold transition-colors"
                >
                  Login
                </button>
              </div>
            )}
          </aside>
        </>
      )}
    </>
  );
}
