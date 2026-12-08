// Render tests (spec 8 p0-raisa): PinPad, ChoiceChips, Sheet, EvidenceLabel, the QuickExit-style button is never red,
// and (late P0) the primitives with logic: Dialog, Tabs, Toggle, Accordion, Reveal, Stepper.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { setLang } from '../i18n';
import { useUi } from '../state/ui';
import { Accordion } from './Accordion';
import { Button } from './Button';
import { ChoiceChips } from './ChoiceChips';
import { Dialog } from './Dialog';
import { EvidenceLabel } from './EvidenceLabel';
import { Field } from './Field';
import { num } from './format';
import { IconButton } from './IconButton';
import { PinPad } from './PinPad';
import { Reveal } from './Reveal';
import { Sheet } from './Sheet';
import { Skeleton } from './Skeleton';
import { Stepper } from './Stepper';
import { Tabs } from './Tabs';
import { TextArea } from './TextArea';
import { Toggle } from './Toggle';

beforeAll(async () => {
  // jsdom has no matchMedia; framer-motion's reduced-motion hook asks for it.
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  await setLang('en');
});
afterEach(async () => {
  cleanup(); // vitest globals are off, so Testing Library does not clean up by itself
  useUi.setState({ toasts: [] });
  await setLang('en');
});

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const filled = () => screen.getByTestId('pin-dots').querySelectorAll('[data-filled="true"]').length;

describe('PinPad', () => {
  it('masks digits, submits the PIN once it has 4, then forgets it', async () => {
    const onSubmit = vi.fn(() => true);
    render(<PinPad onSubmit={onSubmit} />);
    expect((screen.getByRole('button', { name: 'OK' }) as HTMLButtonElement).disabled).toBe(true);
    for (const d of '246') press(`Digit ${d}`);
    expect(filled()).toBe(3);
    expect(screen.queryByText('246')).toBeNull(); // dots only, never the digits
    expect((screen.getByRole('button', { name: 'OK' }) as HTMLButtonElement).disabled).toBe(true);
    press('Digit 8');
    await act(async () => press('OK'));
    expect(onSubmit).toHaveBeenCalledWith('2468');
    expect(filled()).toBe(0);
  });

  it('a wrong PIN clears the dots and says so, revealing nothing else', async () => {
    render(<PinPad onSubmit={() => false} />);
    for (const d of '1111') press(`Digit ${d}`);
    await act(async () => press('OK'));
    expect(filled()).toBe(0);
    expect(screen.getByRole('alert').textContent).toContain('That PIN did not work');
  });

  it('a failing check clears the PIN, shows the wrong-PIN message and keeps the pad usable', async () => {
    render(<PinPad onSubmit={() => Promise.reject(new Error('vault'))} />);
    for (const d of '2468') press(`Digit ${d}`);
    await act(async () => press('OK'));
    expect(filled()).toBe(0);
    expect(screen.getByRole('alert').textContent).toContain('That PIN did not work');
    press('Digit 1');
    expect(filled()).toBe(1);
  });

  it('erase removes the last digit, the keyboard works, and 8 digits is the most', async () => {
    const onSubmit = vi.fn(() => true);
    render(<PinPad onSubmit={onSubmit} />);
    for (const d of '123456789') fireEvent.keyDown(window, { key: d });
    expect(filled()).toBe(8);
    press('Erase');
    expect(filled()).toBe(7);
    await act(async () => fireEvent.keyDown(window, { key: 'Enter' }));
    expect(onSubmit).toHaveBeenCalledWith('1234567');
  });

  it('shows Bangla digits in Bangla', async () => {
    await act(() => setLang('bn'));
    render(<PinPad onSubmit={() => true} />);
    expect(screen.getByRole('button', { name: 'সংখ্যা 2' }).textContent).toContain(num(2, 'bn'));
    expect(num(2468, 'bn')).toBe('২,৪৬৮');
    await act(() => setLang('en'));
  });
});

describe('ChoiceChips', () => {
  function Single({ onSkip }: { onSkip: () => void }) {
    const [v, setV] = useState<'a' | 'b' | null>(null);
    return <ChoiceChips label="Who?" value={v} onChange={setV} onSkip={onSkip} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />;
  }

  it('nothing is pre-selected; picking selects exactly one; Skip is offered', () => {
    const onSkip = vi.fn();
    render(<Single onSkip={onSkip} />);
    const radios = screen.getAllByRole('radio');
    expect(radios.every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: 'B' }));
    expect(screen.getByRole('radio', { name: 'B' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('radio', { name: 'A' }));
    expect(screen.getByRole('radio', { name: 'B' }).getAttribute('aria-checked')).toBe('false');
    press('Skip');
    expect(onSkip).toHaveBeenCalled();
  });

  it('multiple mode toggles each choice', () => {
    function Multi() {
      const [v, setV] = useState<string[]>([]);
      return <ChoiceChips multiple label="Which?" value={v} onChange={setV} options={[{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }]} />;
    }
    render(<Multi />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'X' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Y' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'X' }));
    expect(screen.getByRole('checkbox', { name: 'X' }).getAttribute('aria-checked')).toBe('false');
    expect(screen.getByRole('checkbox', { name: 'Y' }).getAttribute('aria-checked')).toBe('true');
  });
});

describe('Sheet', () => {
  it('opens as a titled dialog and closes on Escape and on Close', () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>open</button>
          <Sheet open={open} onOpenChange={setOpen} title="Title here" description="Body" />
        </>
      );
    }
    render(<Host />);
    expect(screen.queryByRole('dialog')).toBeNull();
    press('open');
    expect(screen.getByRole('dialog', { name: 'Title here' })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    press('open');
    press('Close');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('EvidenceLabel', () => {
  it('each label has its own words and icon, and filled versus outlined is not colour alone', () => {
    const { container } = render(
      <>
        <EvidenceLabel label="observed" />
        <EvidenceLabel label="survivor_reported" />
        <EvidenceLabel label="reported" />
        <EvidenceLabel label="officially_verified" />
      </>,
    );
    for (const text of ['Observed', 'Survivor-reported', 'Reported', 'Officially verified']) expect(screen.getByText(text)).toBeTruthy();
    const chips = [...container.querySelectorAll('[data-label]')];
    expect(chips.every((c) => c.querySelector('svg'))).toBe(true);
    expect(chips.filter((c) => c.className.includes('border ')).map((c) => c.getAttribute('data-label'))).toEqual(['observed', 'survivor_reported']);
  });
});

describe('Button', () => {
  it('the ink variant (QuickExit style) is ink, never red, and at least 44 px', () => {
    render(<Button variant="ink">Exit</Button>);
    const b = screen.getByRole('button', { name: 'Exit' });
    expect(b.className).toContain('bg-ink');
    expect(b.className).not.toMatch(/danger/);
    expect(b.className).toContain('min-h-11');
    expect(b.getAttribute('type')).toBe('button');
  });
});

describe('Dialog', () => {
  function Host({ alert = false }: { alert?: boolean }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>open</button>
        <Dialog open={open} onOpenChange={setOpen} title="Leave this screen?" description="Answers stay saved." alert={alert} footer={<Button>Stay</Button>}>
          <p>Body text</p>
        </Dialog>
      </>
    );
  }

  it('opens as a titled dialog with its description, and closes on Escape and on Close', () => {
    render(<Host />);
    expect(screen.queryByRole('dialog')).toBeNull();
    press('open');
    expect(screen.getByRole('dialog', { name: 'Leave this screen?', description: 'Answers stay saved.' })).toBeTruthy();
    expect(screen.getByText('Body text')).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    press('open');
    press('Close');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a decision that cannot be undone is announced as an alertdialog', () => {
    render(<Host alert />);
    press('open');
    expect(screen.getByRole('alertdialog', { name: 'Leave this screen?' })).toBeTruthy();
  });
});

describe('Tabs', () => {
  const setup = () =>
    render(
      <Tabs
        label="Views"
        defaultValue="a"
        tabs={[
          { value: 'a', label: 'First', content: <p>Panel one</p> },
          { value: 'b', label: 'Second', content: <p>Panel two</p> },
        ]}
      />,
    );

  it('shows one panel at a time and selects a tab when it is pressed', () => {
    setup();
    expect(screen.getByRole('tab', { name: 'First' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel', { name: 'First' }).textContent).toBe('Panel one');
    expect(screen.queryByText('Panel two')).toBeNull(); // only the open panel is on the page
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Second' }), { button: 0 }); // Radix selects on press, before the click
    expect(screen.getByRole('tab', { name: 'Second' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel', { name: 'Second' }).textContent).toBe('Panel two');
  });

  it('moves with the arrow keys, and the tab that gets focus opens', async () => {
    setup();
    const first = screen.getByRole('tab', { name: 'First' });
    first.focus(); // a key press always starts from the focused tab
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    const second = screen.getByRole('tab', { name: 'Second' });
    await waitFor(() => expect(document.activeElement).toBe(second)); // Radix moves the focus on the next tick
    fireEvent.focusIn(second); // a browser fires focusin after focus(); jsdom does not
    expect(second.getAttribute('aria-selected')).toBe('true');
  });
});

describe('Toggle', () => {
  it('is on only when the caller says so; the switch and its label are one target', () => {
    const on = vi.fn();
    const { rerender } = render(<Toggle checked={false} onCheckedChange={on} label="Include in the pack" description="You decide." />);
    const control = () => screen.getByRole('switch', { name: 'Include in the pack', description: 'You decide.' });
    expect(control().getAttribute('aria-checked')).toBe('false');
    fireEvent.click(control());
    expect(on).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByText('Include in the pack')); // the label stands in for the switch
    expect(on).toHaveBeenCalledTimes(2);
    rerender(<Toggle checked disabled onCheckedChange={on} label="Include in the pack" />);
    const offNow = screen.getByRole('switch', { name: 'Include in the pack' });
    expect(offNow.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(offNow);
    expect(on).toHaveBeenCalledTimes(2); // disabled: nothing changes
  });
});

describe('Accordion', () => {
  it('opens one section at a time, as a region named after its header', () => {
    render(
      <Accordion
        items={[
          { value: 'a', title: 'First', body: <p>Body one</p> },
          { value: 'b', title: 'Second', body: <p>Body two</p> },
        ]}
      />,
    );
    const first = screen.getByRole('button', { name: 'First' });
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('region')).toBeNull(); // folded content is not on the page
    fireEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('region', { name: 'First' }).textContent).toBe('Body one');
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('region', { name: 'Second' }).textContent).toBe('Body two');
  });
});

describe('Reveal', () => {
  it('never leaves content hidden: where scrolling cannot be observed it shows at once', () => {
    const { container } = render(
      <Reveal className="kept">
        <p>Visible now</p>
      </Reveal>,
    );
    expect(screen.getByText('Visible now')).toBeTruthy();
    expect(container.querySelector('.kept')).toBeTruthy();
  });

  it('fades up when the block scrolls into view', async () => {
    type Entry = { isIntersecting: boolean; target: Element };
    type Callback = (entries: Entry[]) => void;
    const waiting: Callback[] = [];
    class FakeObserver {
      constructor(cb: Callback) {
        waiting.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    const w = window as unknown as { IntersectionObserver?: unknown };
    w.IntersectionObserver = FakeObserver;
    try {
      render(
        <Reveal>
          <p>Faded in</p>
        </Reveal>,
      );
      const block = screen.getByText('Faded in').parentElement!;
      expect(Number(block.style.opacity)).toBeLessThan(0.01); // framer holds hidden content at 0.001
      await act(async () => {
        for (const cb of waiting) cb([{ isIntersecting: true, target: block }]);
      });
      await waitFor(() => expect(block.style.opacity).toBe('1'), { timeout: 3000 });
    } finally {
      delete w.IntersectionObserver;
    }
  });
});

describe('Stepper, IconButton, Skeleton, TextArea', () => {
  it('Stepper marks the current step and names every step for screen readers', () => {
    const { container } = render(<Stepper steps={['Start', 'Age', 'Wish']} current={1} />);
    const items = [...container.querySelectorAll('li')];
    expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    expect(items[1].textContent).toContain(`Step ${num(2, 'en')} of ${num(3, 'en')}: Age`);
  });

  it('IconButton has a spoken name and a 44 px square box', () => {
    render(
      <IconButton label="Search">
        <svg />
      </IconButton>,
    );
    const b = screen.getByRole('button', { name: 'Search' });
    expect(b.className).toContain('h-11');
    expect(b.className).toContain('w-11');
    expect(b.getAttribute('type')).toBe('button');
  });

  it('Skeleton is announced as loading and never read as content', () => {
    render(<Skeleton className="h-4 w-40" />);
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Loading…');
  });

  it('TextArea takes the Field wiring so its label, hint and error are announced', () => {
    render(
      <Field label="Anything else?" hint="No names." error="Too long.">
        {(p) => <TextArea {...p} />}
      </Field>,
    );
    const box = screen.getByRole('textbox', { name: 'Anything else?', description: 'No names. Too long.' });
    expect(box.getAttribute('aria-invalid')).toBe('true');
    expect(box.tagName).toBe('TEXTAREA');
  });
});
