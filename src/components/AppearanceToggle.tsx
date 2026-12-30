import { useState } from 'react';
import { Moon, MonitorSmartphone, Sun } from 'lucide-react';
import { getSchemePreference, setSchemePreference, type SchemePreference } from '../lib/colorScheme';

const CHOICES: Array<{ value: SchemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Auto', icon: MonitorSmartphone },
];

/** Three-way switch for the color scheme. Remembers the choice on this device. */
export function AppearanceToggle() {
  const [pref, setPref] = useState<SchemePreference>(() => getSchemePreference());
  return (
    <div className="mt-4 border-t border-ssf-divider pt-3">
      <p id="appearance-label" className="mb-2 text-xs font-semibold text-ssf-muted">
        Appearance
      </p>
      <div role="radiogroup" aria-labelledby="appearance-label" className="grid grid-cols-3 gap-1 rounded-xl bg-ssf-subtle p-1">
        {CHOICES.map(({ value, label, icon: Icon }) => {
          const active = pref === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setPref(value);
                setSchemePreference(value);
              }}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green ${
                active ? 'bg-white text-ssf-ink shadow-sm ring-1 ring-ssf-border' : 'text-ssf-muted hover:text-ssf-ink'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
