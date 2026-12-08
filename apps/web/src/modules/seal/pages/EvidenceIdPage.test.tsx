// #19: the evidence detail must never stay blank. A load error shows the "missing" state with the way back;
// a locked vault is still left to the shell (which takes the person to the PIN screen).
import { render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import '@/core/i18n';
import { caseStore, session } from '@/core/store';
import EvidenceIdPage from './EvidenceIdPage';

beforeEach(async () => {
  await caseStore.wipeAll();
});
afterEach(() => session.lock()); // also stops the idle-lock listeners that unlocking starts

function open() {
  // Plain MemoryRouter: the data router's fetch-based navigation does not run under jsdom.
  return render(
    <Suspense fallback={null}>
      <MemoryRouter initialEntries={['/app/evidence/not-here']}>
        <Routes>
          <Route path="/app/evidence/:id" element={<EvidenceIdPage />} />
        </Routes>
      </MemoryRouter>
    </Suspense>,
  );
}

it('a load error (unlocked, but no active case) shows the missing state with Back', async () => {
  await session.setPin('2468'); // unlocked, and no case was ever created: listEvidence throws "no active case"
  open();
  // Wait for the words, not just the alert: the module's strings load lazily, so for a moment the alert holds the key.
  expect(await screen.findByText(/no longer on this phone|আর এই ফোনে নেই/, {}, { timeout: 5000 })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /^(Back|ফিরে যান)$/ }).length).toBeGreaterThan(0); // header and bottom bar
});

it('a locked vault is left to the shell: nothing is shown here', async () => {
  await session.setPin('2468');
  await caseStore.createCase('bn');
  session.lock();
  const { container } = open();
  await new Promise((r) => setTimeout(r, 50)); // the load has failed with LockedError by now
  expect(container).toBeEmptyDOMElement();
});
