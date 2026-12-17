import React from 'react';
import ProtectedImage from '@/components/common/ProtectedImage';
import { CATEGORIES, CUSTOM_TEMPLATE_CATEGORIES } from '@/data/categories';

export default function Footer({
  currentUser,
  openCategoryPage,
  openCustomTemplatePage,
  openShopPage,
  goHome,
  openManageAccountPage,
  openFreelancersChatPage,
  openLoginPage,
  openAboutPage,
}) {
  const linkClass =
    'text-left text-[13px] text-slate-600 hover:text-[#2f7572] hover:underline underline-offset-4 transition-colors cursor-pointer leading-snug';
  const colTitleClass = 'text-sm font-bold text-slate-900 mb-3.5';

  return (
    <footer className="border-t border-[#e5eeee] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-7">
        {/* 5-Column Editorial Footer Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-9 pb-10">
          {/* 1. Categories */}
          <div>
            <h3 className={colTitleClass}>Categories</h3>
            <ul className="space-y-2.5">
              {CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => openCategoryPage(cat.id)}
                    className={linkClass}
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => openShopPage()}
                  className={linkClass}
                >
                  All Store Items
                </button>
              </li>
            </ul>
          </div>

          {/* 2. Custom Services */}
          <div>
            <h3 className={colTitleClass}>Custom Services</h3>
            <ul className="space-y-2.5">
              {CUSTOM_TEMPLATE_CATEGORIES.map((service) => (
                <li key={service.id}>
                  <button
                    type="button"
                    onClick={() => openCustomTemplatePage?.(service.id)}
                    className={linkClass}
                  >
                    {service.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. For Students */}
          <div>
            <h3 className={colTitleClass}>For Students</h3>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => openAboutPage?.()}
                  className={linkClass}
                >
                  How Fyvora Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goHome('freelancers-section')}
                  className={linkClass}
                >
                  Browse Freelancers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    currentUser
                      ? openFreelancersChatPage?.()
                      : openLoginPage('login')
                  }
                  className={linkClass}
                >
                  Freelancers (Chat)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openShopPage()}
                  className={linkClass}
                >
                  Student Discount (FYVORA10)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goHome('about-fyvora-section')}
                  className={linkClass}
                >
                  Why to Choose Fyvora
                </button>
              </li>
            </ul>
          </div>

          {/* 4. For Freelancers */}
          <div>
            <h3 className={colTitleClass}>For Freelancers</h3>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() =>
                    currentUser
                      ? openManageAccountPage()
                      : openLoginPage('signup')
                  }
                  className={linkClass}
                >
                  Become a Freelancer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    currentUser
                      ? openFreelancersChatPage?.()
                      : openLoginPage('login')
                  }
                  className={linkClass}
                >
                  Client Chat Workspace
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    currentUser
                      ? openManageAccountPage()
                      : openLoginPage('login')
                  }
                  className={linkClass}
                >
                  Manage Your Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openAboutPage?.()}
                  className={linkClass}
                >
                  Milestones & ZIP Delivery
                </button>
              </li>
            </ul>
          </div>

          {/* 5. Company */}
          <div>
            <h3 className={colTitleClass}>Company</h3>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => openAboutPage?.()}
                  className={linkClass}
                >
                  About Fyvora
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goHome('about-fyvora-section')}
                  className={linkClass}
                >
                  Campus Standards
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openAboutPage?.()}
                  className={linkClass}
                >
                  What Fyvora Brings Together
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openLoginPage('login')}
                  className={linkClass}
                >
                  Sign In / Sign Up
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Baseline Bar */}
        <div className="pt-6 border-t border-[#e5eeee] flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="lg:flex-1 flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 text-center lg:text-left">
            <button
              type="button"
              onClick={() => goHome()}
              aria-label="Fyvora Home"
              onContextMenu={(e) => e.preventDefault()}
              className="block w-16 sm:w-20 focus:outline-none hover:opacity-90 transition-opacity cursor-pointer protected-media shrink-0"
            >
              <ProtectedImage
                src="/images/brand/fyvora-logo-transparent.png"
                alt="FYVORA"
                className="w-full h-auto object-contain select-none"
              />
            </button>
            <p className="text-xs sm:text-[13px] text-slate-500">
              © Fyvora · Built for University Students {new Date().getFullYear()}
            </p>
          </div>

          <div
            data-footer-socials="true"
            className="flex items-center justify-center gap-2 shrink-0"
          >
            <a
              href="https://www.linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Fyvora on LinkedIn"
              title="LinkedIn"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#2f7572] hover:bg-[#ebf6f5] hover:text-[#1f5552] transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Fyvora on X"
              title="X"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#2f7572] hover:bg-[#ebf6f5] hover:text-[#1f5552] transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-[16px] h-[16px]" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Fyvora on Instagram"
              title="Instagram"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#2f7572] hover:bg-[#ebf6f5] hover:text-[#1f5552] transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[17px] h-[17px]" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
          </div>

          <div className="hidden lg:block lg:flex-1" aria-hidden="true" />
        </div>
      </div>
    </footer>
  );
}
