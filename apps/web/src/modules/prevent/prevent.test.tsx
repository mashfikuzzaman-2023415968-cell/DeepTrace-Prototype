// T-PREVENT (spec 9.1): adults see StopNCII; Take It Down appears only for a picture taken under 18; the links are the
// services' own sites; the "when was it taken" answer is never written anywhere.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { i18n, setLang } from '@/core/i18n';
import { useUi } from '@/core/state/ui';
import bn from './i18n/bn.json';
import en from './i18n/en.json';
import PreventPage from './pages/PreventPage';

beforeAll(async () => {
  i18n.addResourceBundle('en', 'prevent', en);
  i18n.addResourceBundle('bn', 'prevent', bn);
  await setLang('en');
});
afterEach(() => { cleanup(); useUi.setState({ under18: false }); });
const show = () => render(<MemoryRouter><PreventPage /></MemoryRouter>);

describe('T-PREVENT', () => {
  it('shows StopNCII to an adult and never Take It Down', () => {
    show();
    expect(screen.getByTestId('prevent-stopncii')).toBeTruthy();
    expect(screen.queryByTestId('prevent-takeitdown')).toBeNull();
    expect(screen.getByTestId('prevent-link').getAttribute('href')).toBe('https://stopncii.org');
  });

  it('switches to Take It Down when the picture was taken under 18, without storing the answer', () => {
    const before = { ...localStorage }, beforeS = { ...sessionStorage };
    show();
    fireEvent.click(screen.getByRole('radio', { name: en.taken.under18 }));
    expect(screen.getByTestId('prevent-takeitdown')).toBeTruthy();
    expect(screen.queryByTestId('prevent-stopncii')).toBeNull();
    expect(screen.getByTestId('prevent-link').getAttribute('href')).toBe('https://takeitdown.ncmec.org');
    expect({ ...localStorage }).toEqual(before);
    expect({ ...sessionStorage }).toEqual(beforeS);
  });

  it('on the child path shows only Take It Down and the 1098 helpline, with no age question', () => {
    useUi.setState({ under18: true });
    show();
    expect(screen.getByTestId('prevent-takeitdown')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(document.querySelector('a[href="tel:1098"]')).toBeTruthy();
  });

  it('has the same keys in bn and en', () => {
    const keys = (o: object, p = ''): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
    expect(keys(bn).sort()).toEqual(keys(en).sort());
  });
});
