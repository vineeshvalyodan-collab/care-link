import { Activity, CalendarCheck, Droplets, Moon, ShieldCheck, Siren, Sun } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { AppMode, Language } from '../types/healthcare';

interface NavbarProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  t: TranslationDictionary;
}

const LANGUAGES: { code: Language; label: string; nativeName: string }[] = [
  { code: 'en', label: 'EN', nativeName: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ', nativeName: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिन्दी', nativeName: 'हिन्दी' },
];

export default function Navbar({
  activeMode,
  onModeChange,
  language,
  onLanguageChange,
  theme,
  onToggleTheme,
  t,
}: NavbarProps) {
  const isDark = theme === 'dark';

  const navItems: {
    id: AppMode;
    label: string;
    icon: typeof CalendarCheck;
    activeClass: string;
    inactiveClass: string;
  }[] = [
    {
      id: 'appointments',
      label: t.nav.appointments,
      icon: CalendarCheck,
      activeClass: 'bg-[#0D9488] text-white shadow-xs',
      inactiveClass: 'text-slate-300 hover:text-white hover:bg-slate-800',
    },
    {
      id: 'blood',
      label: t.nav.blood,
      icon: Droplets,
      activeClass: 'bg-[#F43F5E] text-white shadow-xs',
      inactiveClass: 'text-slate-300 hover:text-white hover:bg-slate-800',
    },
    {
      id: 'ambulance',
      label: t.nav.ambulance,
      icon: Siren,
      activeClass: 'bg-[#E11D48] text-white shadow-xs',
      inactiveClass: 'text-slate-300 hover:text-white hover:bg-slate-800',
    },
    {
      id: 'authority',
      label: t.nav.authority,
      icon: ShieldCheck,
      activeClass: 'bg-[#CCFBF1] text-[#0F172A] shadow-xs',
      inactiveClass: 'text-slate-300 hover:text-white hover:bg-slate-800',
    },
  ];

  return (
    <header className="bg-[#0F172A] dark:bg-[#020617] text-white border-b border-slate-800 dark:border-slate-800/90 sticky top-0 z-30 transition-colors duration-150">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-2.5 xl:gap-5">
          {/* Zone 1: Clean single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onModeChange('appointments')}
            className="flex items-center gap-2.5 text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] rounded-lg py-1"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0D9488] text-white flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">{t.appName}</span>
          </button>

          {/* Zone 2: Desktop mode switcher */}
          <nav
            aria-label="Primary services"
            className="hidden lg:flex items-center gap-1 p-1 bg-slate-900/90 dark:bg-slate-900 rounded-xl border border-slate-700/80 dark:border-slate-800"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onModeChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-2 min-h-[40px] rounded-lg text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                    isActive ? item.activeClass : item.inactiveClass
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme switcher + Language switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={t.nav.themeToggleLabel}
              aria-pressed={isDark}
              title={isDark ? t.nav.themeBright : t.nav.themeDark}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[40px] rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-[#CCFBF1] shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isDark ? t.nav.themeBright : t.nav.themeDark}
              </span>
            </button>

            <div
              role="group"
              aria-label={t.nav.languageLabel}
              className="flex items-center gap-1 p-1 bg-slate-800/90 rounded-lg border border-slate-700 shrink-0"
            >
              {LANGUAGES.map((lang) => {
                const isSelected = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onLanguageChange(lang.code)}
                    aria-pressed={isSelected}
                    title={lang.nativeName}
                    className={`px-2 sm:px-2.5 py-1.5 min-h-[34px] rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                      isSelected
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & tablet mode switcher strip */}
      <div className="lg:hidden border-t border-slate-800 bg-[#0F172A] dark:bg-[#020617]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2">
          <nav
            aria-label="Primary services"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onModeChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                    isActive
                      ? item.activeClass
                      : 'bg-slate-800/80 text-slate-200 border border-slate-700 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 hidden sm:block" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
