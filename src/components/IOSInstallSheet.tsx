import { Check, Share, SquarePlus } from 'lucide-react';
import { closeIosSheet, useInstall } from '../lib/pwa';
import { BottomSheet } from './BottomSheet';

const steps = [
  { icon: Share, title: 'Tap Share', body: 'Safari: Share button in the toolbar. Chrome or Edge: Share button next to the address bar, or the menu.' },
  { icon: SquarePlus, title: 'Choose Add to Home Screen', body: 'Scroll down the share sheet to find it.' },
  { icon: Check, title: 'Tap Add', body: 'SSF now opens from your Home Screen like an app.' },
];

/** Add to Home Screen instructions for iPhone and iPad (Safari, and Chrome, Edge or Firefox on iOS 16.4+), which have no install prompt. */
export function IOSInstallSheet() {
  const { iosSheetOpen } = useInstall();
  return (
    <BottomSheet open={iosSheetOpen} onClose={closeIosSheet} title="Install SSF on your iPhone">
      <ol className="space-y-2">
        {steps.map((step, i) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="flex items-center gap-3 rounded-xl bg-ssf-subtle p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ssf-green-tint text-ssf-green">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ssf-ink">
                  {i + 1}. {step.title}
                </span>
                <span className="block text-xs text-ssf-muted">{step.body}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </BottomSheet>
  );
}
