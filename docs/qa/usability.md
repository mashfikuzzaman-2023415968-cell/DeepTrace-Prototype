# Usability session (NFR-6), Friday 11 December 2026, 11:00

**Target (proposal 12, NFR-6):** a first-time user completes S0 to S7 unaided in **10 minutes or less**.
**Who:** 5 reviewers who are **not survivors**, each using the app for the first time. Reviewer codes R1 to R5 only:
no names, no photos, no recordings (proposal 19.5: no survivor data, opt-in, short, optional).
**Device:** a phone (Chrome), opened at `http://<laptop-ip>:5173/app`, or the offline build. Use a fresh browser
profile or "Delete everything" between reviewers, so each one starts at S0 with an empty phone.

> This file is filled in by people. Claude prepared the sheets and **never writes a time, a quote or an observation**.
> After the session Raisa types the results below; Claude only formats them and turns each stuck point into a fix
> (if it is in legal, threat, ladder or privacy) or an issue `bug(<module>): …` for its owner.

## 1. Consent line (read aloud to each reviewer before starting)

**বাংলা:** আমরা একটি প্রোটোটাইপ অ্যাপ পরীক্ষা করছি, আপনাকে নয়। এখানে সব তথ্য কাল্পনিক; আপনার নিজের কোনো তথ্য দেবেন না।
আমরা শুধু সময় আর কোথায় আটকে গেলেন তা লিখব, আপনার নাম নয়। যেকোনো সময় থামতে বা না বলতে পারেন। রাজি আছেন?

**English:** We are testing a prototype app, not you. Everything in it is fictional; please do not enter anything about
yourself. We will write down only the time and where you got stuck, never your name. You can stop or say no at any
time. Is that all right?

Only start if the reviewer says yes. If they say no, thank them; nothing is written.

## 2. Task card (hand this to the reviewer)

**বাংলা:**
> ধরুন, কেউ আপনার একটি বানানো ছবি অনলাইনে ছড়িয়েছে। এই লিংকটি খুলুন এবং খুঁজে বের করুন এখন আপনি কী কী করতে পারেন।
> যা ভাবছেন জোরে বলুন। প্রশ্ন বানিয়ে উত্তর দিন; নিজের সত্যি তথ্য দেবেন না। পিন হিসেবে ২৪৬৮ ব্যবহার করুন।
> আপনার পরিকল্পনা (কয়েকটি ধাপ) দেখা গেলে থামুন।

**English:**
> Imagine someone has shared a made-up picture of you online. Open this link and find out what you can do now.
> Say aloud what you are thinking. Make up your answers; do not give real details. Use 2468 as the PIN.
> Stop when you can see your plan (a few steps).

## 3. Facilitator steps

1. Read the consent line. Wait for a yes.
2. Give the task card and the phone on `/app` (S0). Start the timer when they first touch the screen.
3. Do not help. If they are stuck for 60 seconds, say only "What would you try next?" and note the screen.
4. Stop the timer when the plan screen `/app/plan` (S7) shows its steps.
5. Ask one question: "What was hardest?" Note a few words, with no name.
6. Reset for the next reviewer: `/app/privacy` → type DELETE → Delete everything (or a fresh browser profile).

## 4. Timing table (filled in by people)

| Reviewer | Start (hh:mm) | End (hh:mm) | Minutes | Reached S7? | Where they got stuck (screen and what) |
|---|---|---|---|---|---|
| R1 | | | | | |
| R2 | | | | | |
| R3 | | | | | |
| R4 | | | | | |
| R5 | | | | | |

**Result:** __ of 5 reached S7 in 10 minutes or less. Median: __ minutes. (Filled in after the session.)

## 5. Observations (filled in by people; a few words each, no names)

- R1:
- R2:
- R3:
- R4:
- R5:

## 6. Follow-up (filled in after the session)

| Stuck point | Module | Fix (commit) or issue (link) |
|---|---|---|
| | | |
