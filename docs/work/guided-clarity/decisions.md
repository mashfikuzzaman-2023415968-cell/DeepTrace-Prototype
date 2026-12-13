# Guided Clarity: decisions and deviations

- **Ownership:** the home module belongs to Salwa and Taeen, and this work is not a `pN/<person>` slice. So it
  sits on its own branch, `redesign/guided-clarity`, for Taeen to review. `npm run own` cannot pass on it; I ran
  tsc, eslint and vitest directly instead.
- **The backend and contracts are unchanged.** Law-Mate still calls `GET /api/assist/info` and
  `POST /api/assist/law` with the same body (text of at most 500 characters, history of at most 3, lang, llm).
- **One frontend bug fixed against the contract:**
  - **Before:** the old page showed "nothing found" when the server answered `available: false`.
  - **Contract:** the server documents that the page then searches by keyword.
  - **Now:** the page falls back to its local search, as documented.
- **No core change.** The hero gradient is a Tailwind arbitrary value built from existing tokens
  (`var(--porcelain)`, `var(--lilac)`, `var(--peach)`). There is no new token and no raw hex.
- **Composer textarea:** a plain `<textarea>` with the core `TextArea` classes, because the core `TextArea` does
  not forward refs. Focus management needs the ref.
- **Section.tsx:** `overflow-hidden` became `overflow-clip`, so the sticky action sidebar works. The visual
  clipping is the same.
- **Quick exit inside the phone sheet:**
  - The phone panel is a modal sheet, and it covers the site's Exit button.
  - So the panel header has its own Exit button, which calls the same core `quickExit()`.
  - On wide screens the panel is not modal, and the site Exit button stays visible.
- **Close and minimise do different things:**
  - **Minimise** keeps the chat, which is there again when the panel reopens.
  - **Close** ends the chat: it clears the thread and turns the AI switch off again.
- **Tablet (768 to 1023 px):**
  - The spec asks for a drawer. Tablets get the same right-hand panel as laptops: 400 px wide, not modal, and
    closed with Escape. At that width it already behaves as a drawer.
  - Phones (below 768 px) get the bottom sheet, with a full-screen toggle.
- **Where the orb rests:**
  - The launcher sits in a bottom corner. It moves to the other corner only when its corner covers a call link,
    a submit button, a switch, an input or something marked `data-orb-avoid`.
  - If both corners are covered, it hides.
  - Ordinary content and option buttons scroll under it, as with any floating button. It does not jump while
    the person scrolls.
- **Deep links are new:** `#law-situation`, `#law-acts`, `#law-faq`, `#law-ready`, `#law-court`, `#law-who`,
  and `#law-mate`, which opens the companion. They replace the old tab state, which had no URL.
- **Existing content is reused, not rewritten:**
  - Every legal text, source, the [n] references and the phone numbers come from the existing keys.
  - The new `law.gc.*` keys are labels, headings and helper text only.
- **The trust copy is not mine:** "A partner lawyer checks every line" was already on main. I flag it here
  because it implies a partnership. Whether it stays is the team's call.
- **The orb on every public section (13 Dec, on request):**
  - It now shows on every section of the homepage, not only from Know the law, and on `/help`.
  - On a page with no law section, "Read it in the laws" is hidden, and answers keep their sources.
  - It still steps aside from call links. So on phones it stays hidden over `/help`'s wall of helpline buttons,
    and appears from the first-hour steps down.
  - Not on `/partner`, `/dashboard` or `/demo`: those pages belong to other modules.
- **The orb inside the app after the PIN (13 Dec, on request; touches frozen core, so this needs Taeen's review):**
  - **The one core change** is in `core/shells/Shells.tsx`. The app shell mounts the home module's
    `api.AppCompanion`, read through `getModuleApi`, the allowed cross-module path. It mounts under the same `nav`
    condition as the sidebar and the Guide, so only after the PIN.
  - **Where it never shows:** the Notes disguise, the intake screens, the print view (`PrintShell`), and
    `/app/assist`, which already is Law-Mate.
  - **Lazy loading:** `AppCompanion` is `React.lazy`, so the app's first load does not carry the chat.
  - **No logo marks:** in the app the orb is `plain`, without the logo's shield or its coral curve.
  - **App wording:** the texts that said "this page" have app versions (`law.gc.app.*`, en and bn). They say that
    nothing from the person's case or evidence is sent. The request carries only the question, the recent turns,
    the language and the AI choice.
  - **Placement:**
    - It sits above any sticky or fixed bar along the bottom edge (the app's `BottomActionBar`), so it never
      covers the screen's main action.
    - It avoids the sidebar `nav`.
    - It re-checks its place on every page change.
  - **Lock and quick exit:**
    - Locking (idle or QuickExit) sends the person to the unlock screen. The shell then unmounts the companion,
      so the chat is gone. Unlocking again starts an empty chat.
    - The panel's Exit is the core `quickExit()`.
