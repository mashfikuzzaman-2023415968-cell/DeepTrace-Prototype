// Tabs (Radix): two or three views of the same thing, for example "For you" and "Everything". Radix supplies the
// arrow-key movement and the aria wiring; the open tab shows a line as well as colour (never colour alone).
import * as TabsPrimitive from '@radix-ui/react-tabs';
import type { ReactNode } from 'react';
import { cx } from './cx';

/** One tab: a stable value, its label and its panel content. */
export interface TabItem {
  value: string;
  label: ReactNode;
  content: ReactNode;
}

/** Props: the tabs, the spoken name of the tab list, and the open one (controlled with `value`, or `defaultValue`). */
export interface TabsProps {
  tabs: TabItem[];
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

/** A tab strip. Labels wrap instead of truncating (Bangla runs longer); only the open panel is on the page. */
export function Tabs({ tabs, label, value, defaultValue, onValueChange, className }: TabsProps) {
  return (
    <TabsPrimitive.Root value={value} defaultValue={defaultValue} onValueChange={onValueChange} className={cx('flex flex-col gap-4', className)}>
      <TabsPrimitive.List aria-label={label} className="flex flex-wrap gap-1 border-b border-line">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            value={tab.value}
            className="min-h-11 whitespace-normal rounded-t-input border-b-[3px] border-transparent px-3 py-2 font-ui text-base font-semibold text-muted transition-colors data-[state=active]:border-primary data-[state=active]:text-primary"
          >
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {tabs.map((tab) => (
        <TabsPrimitive.Content key={tab.value} value={tab.value} className="focus-visible:outline-none">
          {tab.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
