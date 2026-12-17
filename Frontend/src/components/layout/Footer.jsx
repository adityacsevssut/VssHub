import React from 'react';
import ProtectedImage from '@/components/common/ProtectedImage';
import { CATEGORIES } from '@/data/categories';

export default function Footer({
  currentUser,
  openCategoryPage,
  openShopPage,
  goHome,
  openManageAccountPage,
  openLoginPage,
  openAboutPage,
}) {
  return (
    <footer className="border-t border-[#e5eeee] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#eef5f4]">
          <div className="md:col-span-4">
            <div className="mb-3">
              <button
                type="button"
                onClick={() => goHome()}
                aria-label="Fyvora Home"
                onContextMenu={(e) => e.preventDefault()}
                className="block w-20 sm:w-24 focus:outline-none hover:opacity-90 transition-opacity cursor-pointer protected-media"
              >
                <ProtectedImage
                  src="/images/brand/fyvora-logo-transparent.png"
                  alt="FYVORA"
                  className="w-full h-auto object-contain select-none"
                />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-xs">
              Student-run freelancing platform and digital essentials store built for university students everywhere.
            </p>
          </div>

          <div className="md:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2f7572] mb-3">
              Categories
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-600">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => openCategoryPage(cat.id)}
                  className="text-left hover:text-[#2f7572] transition-colors truncate"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2f7572] mb-3">
              Campus Links
            </p>
            <div className="space-y-2 text-xs text-slate-600 flex flex-col items-start">
              <button
                onClick={() => openShopPage()}
                className="hover:text-[#2f7572]"
              >
                All Store Items
              </button>
              <button
                onClick={() => goHome('freelancers-section')}
                className="hover:text-[#2f7572]"
              >
                Student Freelancers
              </button>
              <button
                onClick={() =>
                  currentUser ? openManageAccountPage() : openLoginPage('login')
                }
                className="hover:text-[#2f7572]"
              >
                Become a Freelancer
              </button>
              <button
                onClick={() => openAboutPage?.()}
                className="hover:text-[#2f7572]"
              >
                About Fyvora
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Fyvora • Built for University Students.</p>
          <p>Use code FYVORA10 in Bag for 10% student discount.</p>
        </div>
      </div>
    </footer>
  );
}
