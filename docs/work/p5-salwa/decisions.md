# p5-salwa decisions

- D1: Beat 7 opts in from the launcher (`Step.optIn`), not by seeding S1 with monitoring on: the seed must keep "nothing on by default", and the beat is "three months after she opted in".
- D2: `startWatch` added to the monitor module's `api` (read by `demo` through `getModuleApi`), so demo imports no monitor file.
- D3: The responsive sweep runs only in the mobile project; it sets every width itself, so the desktop project would repeat it.
- D4: Routes whose `:param` S1 has no value for (`alertId`, partner `token`) are opened with `x`: their empty state is what is checked.
- D5: Sweep and axe run with reduced motion, so they measure settled screens (the slide-in briefly widens a page).
