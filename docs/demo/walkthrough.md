# DeepTrace: full demo walkthrough for the team

This document walks through every flow in the app, using the seeded demo scenarios, in the order we will show
mentors and judges. Each step says what to click, what you should see and what to say. Everything in the demo is
fictional; say so once at the start.

Short version for the pitch slot: `script-cards.md`. Venue checklist: `monday-checklist.md`.

---

## 0. Setup (10 minutes, once)

| Step | Do | Check |
|---|---|---|
| 1 | In the repo: `git pull`, then `npm ci` (first time only) | No errors |
| 2 | `npm run setup:ai` (first time only; downloads the AI-check model into `apps/api/models/`) | Prints OK |
| 3 | `apps/api/.env` holds the team's Anthropic key (Taeen's laptop already has it). **Never commit it, never share it.** | Without it, everything works except the optional AI answers |
| 4 | `npm run demo` (builds and serves everything on port 8000) | Ends with `Uvicorn running on http://127.0.0.1:8000` |
| 5 | Open Chrome at **http://localhost:8000/demo**, window 1440 px wide, zoom 110%, other tabs closed | The "Demo launcher" page loads |
| 6 | Wi-Fi **on** | Needed only for the live trace, the takedown check and the AI answers |

**Demo PIN: 2468.**
**Partner access key: `partner-demo`.** This is the demo key only; real use sets `DEEPTRACE_PARTNER_KEY`.

### The Telegram kit (needed for the two live steps, 9.7 and 9.8)
1. Create two **public** Telegram channels that the team controls: **A** and **B**.
2. Post `tgbv/demo-samples/post-this-on-telegram.png` (the fictional S1 screenshot) on **A**.
3. **Forward** that post from A to **B**. DeepTrace follows this "forwarded from" link back to A.
4. Post the same picture **again on B** as a normal post, which the channel scan finds.
5. Post it **a third time on B** and keep it to **delete live** during step 9.8.
6. Note all post links (`https://t.me/<channel>/<number>`). Check that `https://t.me/s/<channel A>` opens in Chrome.

Also copy `tgbv/demo-samples/ai-made-face-1.jpg` (a face made by AI: nobody real) to the laptop's Pictures folder.
Step 9.2 uses it.

---

## 1. The six seeded scenarios (the "Scenarios" list on /demo)

Each **Load** wipes the browser, seeds one fictional case, unlocks it with 2468 and opens its screen.

| Code | Person (fictional) | Story | Opens at | What it shows best |
|---|---|---|---|---|
| **S1** | Mitu, 21 | A fake Facebook page used her photo; two class groups copied it | `/app/home` | Signals, plan, pack, spread map, monitoring |
| **S2** | Shathi, 29 | An ex-partner threatens to share photos on WhatsApp; the phone is shared at home | `/app` | The "Notes" disguise, Exit, the threat path |
| **S3** | Rakib, 17 | A stranger asks for money for a photo | `/app/age` | The child path: **nothing is stored** |
| **S4** | Tanvir, 24 | A money demand on Instagram; he has already paid once | `/app/threat` | Sextortion mode, the Bangladesh Bank hotline 16236 |
| **S5** | Joya, 26 | Edited photos on Telegram; the police desk refused; a caseworker helps | `/app/spread/link` | The spread map, the s.40 Cyber Tribunal route, hand-over |
| **S6** | Nabila, 20 | A photo shared in a campus group | `/app/plan` | The university complaint committee step |

The **Reset demo** button on /demo wipes everything stored in the browser.

---

## 2. The public homepage: http://localhost:8000/ (about 3 minutes)

The homepage carries the brand and defaults to English; switch with the **বাংলা / English** toggle at the top.

| Section | Show | Say |
|---|---|---|
| Top strip | "In danger now? Emergency 999 · Women and children 109 · Child helpline 1098" | "Help is one tap away, before anything else." |
| Hero | "Your story. Your evidence. Your choice." and **Start privately** | "Free, no install, no account." |
| Belief band | The belief statements | "It is not your fault." |
| Selected workflow | The six steps of our selected concept | "This is the concept the jury selected." |
| Highlights, numbers band | The numbers, each with its source | "Every number has a source in the proposal." |
| What the law counts as abuse | The abuse cards | |
| **How it works** | The **fingerprint demo**: choose any picture; the page computes its SHA-256 on the laptop; flip one bit and most of the fingerprint changes | "We keep the fingerprint, never the picture. Change one pixel and the fingerprint changes completely, so it proves the picture was not altered." |
| Trace the spread | The mini map | |
| If it comes back | The loop steps | |
| **Know the law** | See section 3 below | |
| Our promises, Who it serves, For institutions | The promise list, the value tabs, the institution offer (B2B2C: free for survivors, paid by institutions) | "Survivors never pay." |
| Questions, final band | The FAQ | |

`/help` is a plain help page with 999 first and every helpline as a tap-to-call card.

---

## 3. Know the law (on the homepage): our strongest public section

Six tabs. Every fact shows **"Checked: December 2026"** and **"Lawyer review pending"**, and a [n] source that
links to the proposal reference.

### 3.1 Your situation (13 situations)
1. Tap **"I am being watched, tracked or followed online"**. You see the plain-language lead ("No law names
   cyberstalking as such…"), what to do first, and the matching sections: CSA s.18, s.19, Penal Code s.506, s.509.
2. Turn on **"The person harmed is under 18"**. A note appears (higher CSA s.25 penalty, PCA s.8(6), call 1098,
   109 or 999 first) and the child sections are added. Say: **"This answer is never saved."**
3. Tap **"Read it in the laws"** on a card: it jumps to that section in the Laws tab.
4. Show two of the new situations as well: **"Someone sends me sexual messages, pictures or links I did not want"**
   and **"I was tricked or pressured into something online"**.

All 13: someone threatens to share a picture; a picture of me was posted; made or edited with AI; the police
station will not take my complaint; under 18 or about a child; university or work; abusive comments, harassment or
threats; account or phone hacked; an account pretending to be me; private details shared; watched or tracked;
unwanted sexual content; tricked or pressured.

### 3.2 The laws
11 instruments, 42 sections (Cyber Suraksha Act 2026, Pornography Control Act 2012, Penal Code, Evidence Act s.65B,
the Constitution art. 43 and more). Type "threat" or "৫০৬" in the search box: it matches in Bangla or English and
treats Bangla and ASCII digits alike. Official bdlaws links where they exist.
Say: **"Only sections we read from the official text. Pashe Thakbo still lists the repealed Cyber Security
Ordinance; we follow the 2026 Act."**

### 3.3 Complaint to verdict
The animated CSA timeline, honest evidence steps (s.65B certificate), and "what the law does not do" (no
platform takedown duty).

### 3.4 Who does what
Offices with checked numbers: 999, 109, PCSW 01320000888, NLASO 16699, **BLAST 01715-220220 (9 am–5 pm, free
legal advice)**, Bangladesh Bank 16236, and more. Each number is tap-to-call.

### 3.5 Get ready
The 9-item checklist (ticks fill the progress bar; nothing is saved) and the **complaint draft builder**: pick
what happened, and it writes a draft naming the right sections, labelled "Draft only, not an official complaint".
Nothing is saved or sent.

### 3.6 Questions and **Law-Mate**
- **Questions:** 13 fixed answers as a chat, each with sources.
- **Law-Mate** (the law chatbot):
  1. With the AI **off**, ask: *"someone is threatening to post my photos, what can I do?"* You get the closest
     law passages (free search on our server, no AI).
  2. Switch **AI on** and ask again. You get a short answer marked "Written by AI" and "Lawyer review pending",
     naming the sections and penalty and giving the numbers to call, with the source cards under it.
  3. Ask a follow-up: *"and what is the penalty?"* It remembers the conversation.
  4. Ask something off-topic: *"what is the tax rate in France?"* It declines.
  5. Ask in Bangla: *"কেউ আমার ছবি ছড়িয়ে দেওয়ার হুমকি দিচ্ছে, কী করব?"* The answer comes in Bangla.

  Say: **"It answers only from Bangladeshi law we have checked. The server rejects any AI answer that cites
  nothing, uses a banned word, or contains a number that is not in our texts. Then you just see the sections."**

---

## 4. The survivor app: first visit (load nothing, or press Reset demo first)

Open **http://localhost:8000/app**. Notice that the tab title is **"Notes"**, with no brand: safe on a shared phone.

| Screen | Show | Say |
|---|---|---|
| `/app` "Notes" | Looks like a plain notes app | "Someone looking over the shoulder sees a notes app." |
| **Exit** (top right, always visible; Esc twice on desktop) | The page leaves to a neutral web page; Back does not return to the case. Offline it goes to a blank page. | "One tap and it is gone." |
| `/app/start` "You are safe here" | Calm start | |
| `/app/danger` "In danger now? Call 999." | Emergency numbers | |
| `/app/age` "One question first" | Age question with Skip | "The answer is never stored." |
| `/app/pin` "Choose a PIN" | Use **2468** | "Everything is locked with this PIN, on this phone." |
| `/app/situation` "What is happening?" | Big choice chips, nothing pre-selected, Skip | "Every question can be skipped." |
| `/app/wish` "What do you want first?" | Remove it / keep proof / police… | |
| `/app/home` "Your case" | The case hub with every tool | |

The **Emergency** button (top right on every screen) opens 999, 109 and PCSW. The **"Prototype · fictional
data"** ribbon is on every app screen.

---

## 5. Beat-by-beat: the seven-beat pitch demo (/demo, top section)

Keys **1 to 7** on the /demo page also start a beat.

### Beat 1: S2 Shathi, "Safe on a shared phone"
- The "Notes" landing. Press **Exit**: it lands on a neutral page. Come back to `localhost:8000/app` and unlock
  with **2468**.

### Beat 2: S2 Shathi, "Help before publication" (`/app/threat`)
- "Someone is threatening me": tick what is happening.
- **Seal the threatening messages** (the seeded WhatsApp screenshots).
- "Add this account to your registry?": add it as **Survivor-reported**.
- Show "Are you safe right now?" (`/app/threat/safety`), **Secure your accounts** (a checklist kept on this
  phone, `/app/threat/accounts`) and **What to do now** (rule-based advice, not AI: do not pay, keep the chat,
  stop replying; `/app/threat/prevent`).

### Beat 3: S5 Joya, "A map of the spread, nothing crawled" (`/app/spread/link`)
- Paste these three fictional links, one at a time:
  `https://t.me/demo_dhaka_gossip/412`, `https://t.me/demo_campus_talk/77`, `https://t.me/demo_city_updates/1305`
- Press **Find related posts**. The map grows to 5 posts in the order first seen.
- Open **Map of the spread** (`/app/spread/map`). Edges differ by line style: observed forward (solid), matching
  copy (dashed), survivor-reported link (dotted).
- Say: **"Only links the survivor adds. We never crawl the web or search faces, and no picture is stored."**

### Beat 4: S1 Mitu, "Signals, not verdicts" (`/app/signals/…`)
- "Signals (not a verdict)": weak hints read from the file on this phone.
- Read the line aloud: "No signs of editing were found… This does not mean the picture is real."
- Say: **"It never says real or fake. Three states, a band, and the reasons."**

### Beat 5: S1 then S5, "Never mediation; a way past a refusing police station" (`/app/plan`)
- S1's plan shows the **no-mediation** banner.
- S5's plan (the police refused) shows the **s.40 route**: a complaint straight to the Cyber Tribunal.
- Tap **"Why am I seeing this?"**: the plan comes from a fixed table of rules, not from guessing.

### Beat 6: S1, "Court-oriented and honest" (`/app/pack/print`)
- The printable evidence pack. Scroll to the **blank s.65B(4) certificate page**.
- Point out that **no picture is in the pack**, only the fingerprints, times and links.

### Beat 7: S1, "It does not end at the first takedown" (`/app/ladder`, then `/app/monitor`)
- **What happens next**: four steps (platform report → StopNCII → PCSW or police complaint → s.40 Tribunal).
- The **Simulated** partner reply (badge visible).
- Then Monitoring: a "three months later" potential match appears. **Approve** it and the spread map updates.
- Say: **"Monitoring is off unless the survivor turns it on."**

---

## 6. The other app tools (open from `/app/home` on S1)

| Tool | Route | Show |
|---|---|---|
| **Seal evidence** | `/app/seal`, `/app/evidence` | Pick a picture: it is **blurred first** and checked on the phone. Seal it, then watch the "Layers of protection" fill in: read on this phone → fingerprint → locked and stored → time receipt from the server (only the fingerprint is sent). Say: "It is not your fault. The decision is yours." |
| **Your plan** | `/app/plan`, `/app/law` | The rule-based plan; law cards; **family card** (`/app/family-card`, something simple to show family); **services** (`/app/services`); **authorisation** for a caseworker (`/app/authorisation`) |
| **Accounts involved** | `/app/registry` | A private per-case list, with labels: Observed / Survivor-reported / Reported / Officially verified. No blacklist, no cross-case database. |
| **Prepare reports** | `/app/reports` | Text to copy into each platform's own report form; the app sends nothing |
| **Stop it being uploaded** | `/app/prevent` | StopNCII (adults) and Take It Down (under 18): block uploads without the picture leaving the phone |
| **Your privacy** | `/app/privacy` | What is on the phone, what is on the server, what is never collected; **Delete everything**; **Delete automatically** |

---

## 7. The partner side (`/partner`, `/dashboard`)

1. On S5, open **Send to someone who can help** (`/app/handover`). It lists what the partner **will** and **will
   NOT** receive, and how long the link opens. Send it: you get a **one-time link**.
2. Open `/partner` and sign in with **`partner-demo`**. The **Partner inbox** shows the case summary (consented,
   fictional). Acknowledge it.
3. Back in the app, the hand-over shows "has acknowledged". The survivor can **withdraw** it.
4. `/dashboard`: **Outcomes across partner institutions**, a case-type × outcome table in which no person can be
   identified. Say: "This is what institutions pay for: outcome data, never personal data."

---

## 8. The child path (S3 Rakib, 17)

Load **S3**. It opens at `/app/age`; answer **under 18**.
- "You are not alone" (`/app/child`): Take It Down, **1098**, PCSW, and Bangladesh Bank 16236 if money has moved.
- **Nothing is stored**: no case, no PIN, and the age answer is never saved. Find copies is switched off for children.
- Say: **"The app never asks a child to upload or describe the picture. It may be child sexual abuse material."**

S4 Tanvir (Load S4) shows the adult version: **sextortion mode** ("Do not pay, keep the messages") and 16236
because he already paid. Say: **"Boys and men are targeted too. Every flow is gender-neutral."**

---

## 9. The selected workflow: eight steps on S1 (/demo, "Selected workflow")

This is the concept the jury selected. **Step 1 loads S1 fresh; steps 2 to 8 keep the case open**, so what you add in
one step shows in the next.

### 9.1 Pseudonymous case (`/app/seal`)
A case code and a PIN; no name, ID or gender anywhere. To show the deepfake check finding something, **seal
`ai-made-face-1.jpg` here** (Pick a picture → Seal).

### 9.2 AI check: the deepfake check
**Important:** the "AI check" button on /demo always opens the seeded **S1 screenshot**, which gets "cannot assess"
(honest: it is a screenshot, not a face). To check the face you sealed:
1. After sealing, press **View evidence** (or open `/app/evidence`) and tap the face you just sealed.
2. Press **"Check for AI editing and file signals"** at the bottom.
3. In the **AI check** box, tick **"Check this picture with AI on this computer…"** (off until you turn it on).
4. Press **Run the AI check**. You see a state ("indicators found"), a band, the reasons, the model and its licence.

Say: **"This face was made by AI; nobody real. The check finds the signs, and still says it is an indicator, not
a verdict. The picture is checked in memory on this computer and not kept."**

### 9.3 Find copies (`/app/discover`)
Search from the sealed picture: the original and the edited copies, with one marked **"Earliest observed"**.
Press **Add to my case**.
Say: **"Only a small authorised collection. Not the internet, not faces."**

### 9.4 Source graph (`/app/spread/map`)
The new node, the dash-dot "Edited copy" edge, and the Earliest observed chip.
Say: **"Earliest observed is not the creator."**

### 9.5 Response assistant (`/app/assist`), updated
1. Ask **"How do I report on Facebook?"**: a checked answer with its steps, source and check date, plus a
   button that opens **Prepare reports**, and related questions.
2. Switch **"Also ask the AI"** on and ask in Bangla:
   *"কেউ আমার ছবি ছড়িয়ে দেওয়ার হুমকি দিচ্ছে, কী করব?"* You get:
   - an **AI answer** (with the AI label and "Lawyer review pending") naming CSA s.25 and the numbers to call;
   - the **checked help steps** it cited;
   - **"আইন কী বলে / What the law says"**: law cards with penalties and [n] sources.
3. Ask a follow-up: *"and the penalty?"* It answers in context.
4. Note that the switch turns itself **off after each question** (consent per question).
5. Type **"I am in danger"**: the emergency window opens instead of an answer, and nothing is sent.

Say: **"AI is off by default and only the question is sent, never the picture. The AI must cite our checked law,
or we show the sections instead."**

### 9.6 Redacted export (`/app/pack`)
Select all → **Review before sharing** (redaction review) → Preview → the separate Save step.
Say: **"You decide what is hidden and whether it is shared."**

### 9.7 Trace it on the internet (`/app/discover#trace`), live; needs Wi-Fi
Choose the sealed screenshot and paste the **channel B post link** (the forwarded one) → **Trace**.
- B shows as **"Likely the same image"** with its date.
- DeepTrace follows **"forwarded from"** back to channel **A**, scans both channels and finds the second post on B.
- **Add the results**: the map grows.

Say: **"Fingerprints only, public posts only. It follows the forwards back to the earliest observed post."**

### 9.8 Was it taken down? (`/app/registry`), live
1. On **Prepare reports**, mark Telegram as **submitted**.
2. From a phone, **delete the spare post on channel B**. It must be one that step 9.7 found and added.
3. Back in the app, press **"Check if reported posts were removed"**. That post now shows **Removed**, with
   today's date.

Say: **"Reporting is not the end: DeepTrace checks the takedown and records the date."**

---

## 10. Questions mentors and judges will ask

| Question | Answer |
|---|---|
| "Do you store the pictures?" | No. The picture stays on the phone, encrypted with the PIN. The server gets fingerprints, links and times only. The one exception is the optional AI check, which needs consent, analyses in memory and stores nothing. |
| "Is it real or fake?" | We never say. Indicators only: three states, a band and the reasons. |
| "Your API key burns money on a public website" | The key lives on the server, never in the browser. AI is **off by default**; free search on our own server always answers. We use the cheapest model (Haiku) with extra reasoning off and short answers. The law text is cached (cutting input cost by about 90%), and identical questions come from our own cache. Each visitor gets **8 AI answers per 10 minutes**, the whole server 20 a minute, and there is a **daily budget** (default USD 2): when it is spent, the AI switch disappears and search carries on. One answer costs about **USD 0.0008**, so 10,000 answers are about USD 8. At deployment: bot protection at the network edge, and institutions fund their own keys. |
| "Why not cache answers by similar meaning?" | "A man shared my photo" and "a woman shared my photo" look 98% alike to the model, but CSA s.25 gives a different penalty. A reused answer would be wrong, so we cache exact questions only. |
| "Is the law content correct?" | Only sections read from the official bdlaws text, each with its source and a check date. Laws we could not read (Domestic Violence Act, Children Act identity section, Telecom Act, Trafficking Act) are listed as "not yet read", and Law-Mate says so plainly. A lawyer review is pending and labelled on every fact. |
| "How is this different from Pashe Thakbo?" | They have information and a scripted bot. We add sealed evidence, a court-oriented pack (s.65B), the spread map, takedown checks, partner hand-over, and a law assistant grounded in cited sections. Their law shelf still lists the repealed Ordinance. |
| "Who pays?" | Survivors never pay. Universities, employers, NGOs and partners pay (B2B2C); proposal section 17. |
| "Does the AI give legal advice?" | No. It is labelled "Lawyer review pending", cites the section, and points to NLASO 16699 and BLAST for free advice. |

---

## 11. If something goes wrong

1. Press **Back** to `/demo` and **Load** the scenario again. Never improvise on a broken screen.
2. No internet: steps 9.7 and 9.8 say "Could not open" or "Could not check". Say "this part needs the internet"
   and move on. The assistant still answers without the AI.
3. The AI answer is slow or missing: the law sections still show; that is the design (fail closed).
4. Everything else fails: the backup video, then the printed `architecture.md`.
5. Restart the server: stop it with Ctrl+C in its terminal, then run `npm run demo` again. Wait about 30 seconds
   before the first AI question so the server can warm up.
