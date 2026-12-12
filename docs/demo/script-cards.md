# Demo script cards (Monday 14 Dec)

Print one page, or keep it on a phone next to the laptop. Source: spec 10.3 and proposal Appendix B.

**Setup:** Chrome, 1440 px, zoom 110%, `npm run demo` (offline build on :8000), open `http://localhost:8000/demo`.
Demo PIN **2468**. Everything shown is fictional and carries "Prototype · fictional data".

The live demo is the 1:15 to 3:15 slot of the 5-minute pitch: 7 beats, about 17 s each.
The times below are planned; replace them with the times measured in Sunday's rehearsal.

| # | Time | Click on /demo | Show | Say (land the point) |
|---|---|---|---|---|
| 1 | 1:15 | Beat 1 (S2, `/app`) | The "Notes" landing. Press Exit: it lands on a weather search. Come back, unlock with 2468. | "Safe on a shared phone." |
| 2 | 1:32 | Beat 2 (S2, `/app/threat`) | Seal a threatening message; add the account as Survivor-reported. | "Help before publication." |
| 3 | 1:49 | Beat 3 (S5, `/app/spread/link`) | Paste the three fictional links, then "Find related posts"; the map grows to 5 posts. | "A map of the spread. Nothing is crawled, no picture is stored." |
| 4 | 2:09 | Beat 4 (S1, `/app/signals/…`) | "No signs of editing were found… This does not mean the picture is real." | "Signals, not verdicts." |
| 5 | 2:24 | Beat 5, S1 then S5 (`/app/plan`) | S1: the no-mediation banner (R10). S5: the s.40 tribunal route. | "Never mediation. A way past a police station that refuses." |
| 6 | 2:42 | Beat 6 (S1, `/app/pack/print`) | Scroll to the blank s.65B(4) certificate page. No picture in the pack. | "Court-oriented, and honest about what it is." |
| 7 | 2:57 | Beat 7, S1 (`/app/ladder`, then `/app/monitor`) | The Simulated partner reply; the monitoring alert "three months later"; approve; the map updates. | "It does not end at the first takedown." |

Links to paste in beat 3 (fictional, from the S5 seed):
`https://t.me/demo_dhaka_gossip/412`, `https://t.me/demo_campus_talk/77`, `https://t.me/demo_city_updates/1305`

## Selected workflow (the six shortlisted steps on S1, then two live steps)

Use this when the jury asks to see the selected concept, or instead of beats 3 and 4. Top of `/demo`, "Selected
workflow". Step 1 loads S1 fresh; steps 2 to 8 keep the case open, so what you add shows on the next step. The AI
check needs `npm run setup:ai` done once on the demo laptop; without it the screen says "cannot assess" and the rest works.

| # | Click | Show | Say |
|---|---|---|---|
| 1 | Pseudonymous case (`/app/seal`) | The case code; no name, ID or gender anywhere. | "A case code and a PIN. Nothing that names you." |
| 2 | AI check (`/app/signals/…`) | Tick the consent box, Run: a state, a band, the reasons, the model and its licence. | "An indicator, not a verdict. Checked in memory, not kept." |
| 3 | Find copies (`/app/discover`) | Search: the original and edited copies; one "Earliest observed"; Add to my case. | "Only a small authorised collection. Not the internet, not faces." |
| 4 | Source graph (`/app/spread/map`) | The new node; the dash-dot "Edited copy" edge; the Earliest observed chip. | "Earliest observed is not the creator." |
| 5 | Response assistant (`/app/assist`) | Ask "How do I report on Facebook?": a verified answer with its source and date. | "Verified answers only. No legal advice, no takedown promise." |
| 6 | Redacted export (`/app/pack`) | Select all, the redaction review, Preview, then the separate Save step. | "You decide what is hidden and whether it is shared." |
| 7 | Trace it on the internet (`/app/discover#trace`, live) | Choose the sealed screenshot; paste the post link on channel B; Trace. B is "Likely the same image" with its date; DeepTrace follows "forwarded from" back to channel A and scans both channels, finding the second post. Add the results: the map grows. | "Fingerprints only, public posts only. It follows the forwards back to the earliest observed post." |
| 8 | Was it taken down? (`/app/registry`, live) | On Prepare reports, Mark Telegram as submitted. Delete the spare post on channel B from a phone (it must be one that step 7 found and added). Back here: "Check if reported posts were removed": that post is Removed, with today's date. | "Reporting is not the end: DeepTrace checks the takedown and keeps the date." |

**AI check that finds something.** A screenshot gets "cannot assess", which is honest: it is not a face. To show
"indicators found", on step 1 seal `ai-made-face-1.jpg` (a face made by AI: nobody real) and run the AI check on it.
Say: "This face was made by AI. The check finds the signs, and still says it is an indicator, not a verdict."

**Assistant as a chat.** Ask "someone posted my photo on facebook, how do I get it removed?". Then tap "Also related".
To show the AI model, switch "Also ask the AI model" on first: say that only the question goes, and the model can only
pick among the checked answers.

The Emergency button (top right on every screen) opens 999, 109 and PCSW; typing a danger phrase in the assistant opens it too.

## If something goes wrong
1. Press Back once: `/demo` reloads the beat with a fresh scenario. Never improvise on a broken screen.
2. No internet: steps 7 and 8 say "Could not open" or "Could not check". Say "this part needs the internet" and move on;
   the assistant still answers without the AI model.
3. Offline: beat 1's Exit lands on a blank page instead of the weather search. Say "offline it goes to a blank page" and continue.
4. Fallbacks, in this order: the offline build, the backup video (about 2:30), the printed architecture page, the Q&A cards.
