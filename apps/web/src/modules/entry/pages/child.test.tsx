// T-CHILD (spec 9.1, FR-2.2): the age question and the child path write nothing to IndexedDB or storage.
import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Suspense } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import '@/core/i18n';
import { useUi } from '@/core/state/ui';
import AgePage from './AgePage';
import ChildPage from './ChildPage';

it('T-CHILD: "Yes" on the age question opens the child path and stores nothing', async () => {
  // Plain MemoryRouter: the data router's fetch-based navigation does not run under jsdom.
  render(
    <Suspense fallback={null}>
      <MemoryRouter initialEntries={['/app/age']}>
        <Routes>
          <Route path="/app/age" element={<AgePage />} />
          <Route path="/app/child" element={<><ChildPage /><Where /></>} />
        </Routes>
      </MemoryRouter>
    </Suspense>,
  );
  fireEvent.click((await screen.findAllByRole('radio'))[0]); // "Yes"
  fireEvent.click(screen.getByRole('button', { name: /next|পরবর্তী/i }));
  expect(await screen.findByText(/not saving anything|সংরক্ষণ করছি না/)).toBeInTheDocument();
  expect(screen.getByTestId('where')).toHaveTextContent('/app/child');

  expect(useUi.getState().under18).toBe(true); // memory only
  expect(await indexedDB.databases()).toEqual([]); // no database was even opened
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});

it('the child page never imports the store', () => {
  const src = readFileSync(join(__dirname, 'ChildPage.tsx'), 'utf8');
  expect(src).not.toMatch(/core\/store|caseStore|localStorage|sessionStorage/);
});

/** Shows the current path, so the test can assert where it landed. */
function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}
