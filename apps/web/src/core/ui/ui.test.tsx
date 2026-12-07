// Render tests (spec 8 p0-raisa): PinPad, ChoiceChips, Sheet, EvidenceLabel, plus the QuickExit-style button is never red.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { setLang } from '../i18n';
import { useUi } from '../state/ui';
import { Button } from './Button';
import { ChoiceChips } from './ChoiceChips';
import { EvidenceLabel } from './EvidenceLabel';
import { num } from './format';
import { PinPad } from './PinPad';
import { Sheet } from './Sheet';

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
