import React from 'react';
import Link from 'next/link';

const DEFAULT_LINKS = [
  { href: '/#services-section', label: 'Templates' },
  { href: '/#custom-template-section', label: 'Custom Services' },
  { href: '/about', label: 'About Fyvora' },
];

function ActionButton({ action, variant = 'primary' }) {
  if (!action) return null;

  const baseClass =
    'inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap';
  const variantClass =
    variant === 'primary'
      ? 'bg-[#2f7572] hover:bg-[#245e5b] text-white'
      : 'bg-white border border-[#cfe2df] hover:border-[#2f7572] text-slate-800 hover:text-[#2f7572]';

  if (action.href) {
    if (action.hardNavigate) {
      return (
        <a href={action.href} className={`${baseClass} ${variantClass}`}>
          {action.label}
        </a>
      );
    }
    return (
      <Link href={action.href} className={`${baseClass} ${variantClass}`}>
        {action.label}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={action.onClick}
      className={`${baseClass} ${variantClass}`}
    >
      {action.label}
    </button>
  );
}

export default function ErrorPageView({
  code = '404',
  title = 'Page not found',
  description = 'The page you are looking for may have been moved, renamed, or no longer exists.',
  reference = null,
  primaryAction = { label: 'Back to Home', href: '/' },
  secondaryAction = null,
  links = DEFAULT_LINKS,
  standalone = false,
}) {
  return (
    <main
      className={`flex-1 bg-white flex items-center justify-center px-6 ${
        standalone
          ? 'min-h-screen py-16'
          : 'min-h-[68vh] sm:min-h-[72vh] pt-28 pb-20 sm:pt-36 sm:pb-24'
      }`}
    >
      <div className="w-full max-w-lg text-center flex flex-col items-center">
        <span className="text-7xl sm:text-8xl font-bold tracking-tight text-[#2f7572] tabular-nums leading-none">
          {code}
        </span>

        <span
          aria-hidden="true"
          className="mt-5 mb-5 block h-px w-12 bg-[#cde4e1]"
        />

        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight leading-snug">
          {title}
        </h1>

        <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-md">
          {description}
        </p>

        {reference ? (
          <p className="mt-3 text-xs text-slate-400 font-mono">
            Reference: {reference}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <ActionButton action={primaryAction} variant="primary" />
          <ActionButton action={secondaryAction} variant="secondary" />
        </div>

        {Array.isArray(links) && links.length > 0 && (
          <div className="mt-10 pt-6 w-full border-t border-[#e8f0ef] flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {links.map((item) =>
              standalone ? (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-xs sm:text-sm text-slate-600 hover:text-[#2f7572] transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-xs sm:text-sm text-slate-600 hover:text-[#2f7572] transition-colors"
                >
                  {item.label}
                </Link>
              )
            )}
          </div>
        )}
      </div>
    </main>
  );
}
