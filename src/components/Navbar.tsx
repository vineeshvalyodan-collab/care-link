import { Activity, CalendarCheck, Droplets, Siren } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { AppMode, Language } from '../types/healthcare';

interface NavbarProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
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
  t,
}: NavbarProps) {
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
      activeClass: 'bg-sky-700 text-white shadow-xs',
      inactiveClass: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100',
    },
    {
      id: 'blood',
      label: t.nav.blood,
      icon: Droplets,
      activeClass: 'bg-rose-700 text-white shadow-xs',
      inactiveClass: 'text-slate-600 hover:text-rose-800 hover:bg-rose-50',
    },
    {
      id: 'ambulance',
      label: t.nav.ambulance,
      icon: Siren,
      activeClass: 'bg-red-700 text-white shadow-xs',
      inactiveClass: 'text-slate-600 hover:text-red-800 hover:bg-red-50',
    },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Clean single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onModeChange('appointments')}
            className="flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 rounded-lg py-1"
          >
            <span className="w-8 h-8 rounded-lg bg-sky-700 text-white flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">{t.appName}</span>
          </button>

          {/* Zone 2: Desktop 3-mode switcher */}
          <nav
            aria-label="Primary services"
            className="hidden lg:flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl border border-slate-200/80"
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
                  className={`flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                    isActive ? item.activeClass : item.inactiveClass
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language switcher */}
          <div
            role="group"
            aria-label={t.nav.languageLabel}
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80 shrink-0"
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
                  className={`px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile & tablet mode switcher strip */}
      <div className="lg:hidden border-t border-slate-200 bg-slate-50/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2">
          <nav
            aria-label="Primary services"
            className="grid grid-cols-3 gap-1.5"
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
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                    isActive
                      ? item.activeClass
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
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
