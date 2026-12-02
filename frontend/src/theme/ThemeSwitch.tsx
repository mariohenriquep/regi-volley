import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';
import { useTheme } from './context';
import { THEMES } from './theme';

const ICONS = { light: SunIcon, dark: MoonIcon, system: MonitorIcon } as const;

/**
 * Light, Dark or System, as three toggle buttons in one group (the pressed one is the current choice). Each shows only
 * its icon; its name is the accessible name and the tooltip.
 */
export function ThemeSwitch({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  return (
    <div
      role="group"
      aria-label={t.theme.label}
      className={cn('inline-flex items-center gap-0.5 rounded-full bg-muted p-0.5', className)}
    >
      {THEMES.map((option) => {
        const Icon = ICONS[option];
        const pressed = theme === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={pressed}
            aria-label={t.theme[option]}
            title={t.theme[option]}
            className={cn(
              'inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
              pressed && 'bg-card text-foreground shadow-sm ring-1 ring-foreground/10',
            )}
            onClick={() => {
              setTheme(option);
            }}
          >
            <Icon className="size-4" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
