# Bangla review, aloud (p5-raisa, spec 8.5 and 9.4 "Hope")

**Who:** Raisa and a second native reader, together, reading every line aloud. Claude prepared this checklist and
writes down only what the two readers decided; Claude does not judge Bangla wording.
**How:** phone width (390 px), Bangla (the default in `/app`). Dev server on, PIN 2468. Open each beat from
http://localhost:5173/demo. For each screen: read every visible line, including buttons, chips and sheets you open.
**What to listen for:** আপনি everywhere; plain, short, calm; no blame (দোষ only in "দোষ নয়"); no ভিকটিম, no "আসল/নকল" as
a verdict on an image; the same word for the same thing on every screen; honorific verbs for people (পারেন, যাঁর).
**After:** each correction in `legal`, `threat`, `ladder`, `privacy` is fixed by Raisa (both `bn` and `en`); each one
elsewhere becomes an issue `bug(<module>): <screen>, Bangla, ...` with key, `bn` and `en`, filed by Claude.

Readers: ______________ and ______________ · Date and time: ______________

## 1. Screens

| # | Screen | Route | Module (owner) | Read | Decided (readers' words) |
|---|---|---|---|---|---|
| 1 | Homepage | `/` (switch to বাংলা) | home (Salwa) | hero, cards, photo credit line | |
| 2 | Neutral notes | `/app` | entry (Taeen) | title, empty line, খুলুন | |
| 3 | Intake | `/app/start`, `/app/age`, `/app/pin`, `/app/situation`, `/app/wish` | entry (Taeen) | every question, chip, Skip | |
| 4 | Hub | `/app/home` | entry (Taeen) | progress strip, next-step card, grouped tiles | |
| 5 | Sidebar (1440 px only) | any `/app` screen after the PIN | core (Taeen) | case, three stages, every link, Lock | |
| 6 | How this works | sidebar "এটি কীভাবে কাজ করে" | core (Taeen) | title, intro, three steps, safe exit | |
| 7 | Beat 1 | S2 `/app` → QuickExit | entry, core | "দ্রুত বের হন" | |
| 8 | Beat 2 | S2 `/app/threat` (+ prevent, "Later") | threat (**Raisa**) | every card, sheet, button | |
| 9 | Beat 3 | S5 `/app/spread/link` → map | spread (Sara) | fields, buttons, map labels | |
| 10 | Beat 4 | S1 `/app/signals/:id` | signals (Taeen) | "সংকেত (চূড়ান্ত রায় নয়)", the "আসল" sentence, toggle | |
| 11 | Beat 5 | S1 then S5 `/app/plan` (+ "কেন, পড়ুন", law card) | legal (**Raisa**) | banner, every step, who/when | |
| 12 | Beat 6 | S1 `/app/pack/print` | pack (Taeen) | cover, watermark, evidence rows | |
| 13 | Beat 7a | S1 `/app/ladder` | ladder (**Raisa**) | four steps, chips, "কী হলো?" sheet | |
| 14 | Beat 7b | S1 `/app/monitor` | monitor (Salwa) | modes, opt-in sheet, controls table | |
| 15 | Privacy | `/app/privacy` | privacy (**Raisa**) | every card, withdraw sheets, delete | |
| 16 | Demo launcher | `/demo` | demo (Salwa) | beat names and points | |

## 2. New Bangla from PR #36 that nobody native has read yet (prompt Step 4a)

| Key | Now (bn) | Decided |
|---|---|---|
| `core` `nav.label` | কেসের নেভিগেশন | |
| `core` `nav.case` | আপনার কেস | |
| `core` `nav.home` | সারসংক্ষেপ | |
| `core` `nav.evidence` | প্রমাণ | |
| `core` `nav.evidenceBody` | যা সিল করেছেন, ফিঙ্গারপ্রিন্ট আর সময়সহ। | |
| `core` `nav.services` | এখনই সাহায্য নিন | |
| `core` `nav.guide` | এটি কীভাবে কাজ করে | |
| `core` `nav.lock` | এখনই লক করুন | |
| `core` `nav.stage.seal` | সুরক্ষিত করুন (en: Seal it) | |
| `core` `nav.stage.prove` | প্রমাণ রাখুন (en: Prove it) | |
| `core` `nav.stage.help` | সাহায্য নিন | |
| `core` `guide.title` | এটি কীভাবে কাজ করে | |
| `core` `guide.intro` | তিনটি ধাপ। যেকোনো ক্রমে, নিজের গতিতে করুন। আপনি না পাঠালে কিছুই এই ফোনের বাইরে যায় না। | |
| `core` `guide.seal` | প্রতিটি ছবি বা স্ক্রিনশটের একটি তালাবদ্ধ কপি আর ফিঙ্গারপ্রিন্ট রাখুন, সিল করার সময়সহ। ছবিটি কখনো এই ফোনের বাইরে যায় না। | |
| `core` `guide.prove` | দেখুন কপিগুলো কোথায় শেয়ার হয়েছে, চাইলে নতুন কপির খোঁজ রাখুন, আর পিসিএসডব্লিউ, পুলিশ বা আইনজীবীর জন্য একটি প্যাক প্রিন্ট করুন। প্যাকে কখনো ছবি থাকে না। | |
| `core` `guide.help` | ধাপে ধাপে আপনার পরিকল্পনা অনুসরণ করুন, আপনার সম্মতিতে সাহায্য করতে পারেন এমন কাউকে সারাংশ পাঠান, আর জেনে নিন এরপর কী হবে। | |
| `core` `guide.safeTitle` | দ্রুত বের হওয়া | |
| `core` `guide.safe` | ওপরে ডানে "দ্রুত বের হন" চাপলে সঙ্গে সঙ্গে বেরিয়ে যাবে; Esc দুবার চাপলেও তাই। দুই মিনিট ব্যবহার না হলে অ্যাপ নিজেই লক হয়ে যায়। | |
| `core` `guide.start` | আমার পরের ধাপে যান | |
| `entry` `home.where` | আপনি কোথায় আছেন | |
| `entry` `home.guideTitle` | নতুন? দেখুন এটি কীভাবে কাজ করে | |
| `entry` `home.guideBody` | তিনটি ধাপ, আর কী কী এই ফোনেই থাকে। | |
| `entry` `home.moreGroup` | আরও যা আছে | |
| `entry` `home.st.sealed` | {{n}}টি সিল করা | |
| `entry` `home.st.none` | এখনো শুরু হয়নি | |
| `entry` `home.st.posts` | {{n}}টি পোস্ট ম্যাপে | |
| `entry` `home.st.pack` | প্যাক তৈরি | |
| `entry` `home.st.noPlan` | এখনো পরিকল্পনা নেই | |
| `entry` `home.st.steps` | {{total}}টির মধ্যে {{done}}টি ধাপ শেষ | |
| `home` `photoCredit` | ছবি: {{author}}, {{licence}} | |

## 3. Drafts from earlier phases, waiting for your decision (never filed)
Claude drafted these in P2 to P4; they are filed only if you two agree today.

| Module (owner) | Key | Now (bn) | Draft (bn) | en | Decided |
|---|---|---|---|---|---|
| demo (Salwa) | `beat.5.show` | আপস-নয় ব্যানার, তারপর ধারা ৪০-এর পথ | মধ্যস্থতা-নয় ব্যানার, তারপর ধারা ৪০-এর পথ | unchanged | |
| demo (Salwa) | `beat.5.point` | কখনো আপস নয়; থানা ফিরিয়ে দিলেও পথ আছে | কখনো মধ্যস্থতা নয়; থানা ফিরিয়ে দিলেও পথ আছে | unchanged | |
| pack (Taeen) | `print.cover.for` | যার জন্য | যাঁর জন্য | unchanged | |
| pack (Taeen) | `print.edge.observed_forward` | দেখা ফরোয়ার্ড | ফরোয়ার্ড হতে দেখা গেছে | unchanged | |
| entry (Taeen) | `child.helpTitle` | কারা সাহায্য করতে পারে | কারা সাহায্য করতে পারেন | unchanged | |
| entry (Taeen) | `child.c109` | নারী ও শিশু ১০৯ | নারী ও শিশুদের জন্য: ১০৯ | unchanged | |
| monitor (Salwa) | `title` (optional) | নজরদারি | কপি খোঁজা | Watch for copies | |

Already filed without waiting (a rule, not wording): #41 brand name in monitor (spec 6.5), #42 Skip on the PIN screen's contact question.

## 4. Questions in my own modules (fixed by Raisa if you decide so)

| Module | Key / screen | Now | Question | Decided |
|---|---|---|---|---|
| legal | plan banner, `/app/plan` | মধ্যস্থতা (আপস) | keep "(আপস)" as the plain word, or drop it? | |
| legal | S1 plan step 2 | "হয়ে গেছে" chip and still "আমার হয়ে করুন" | is the button right on a done step? | |
| threat, ladder, privacy | every screen in section 1 | | anything that does not sound right | |

## 5. Decisions (Claude types exactly what you two said)

(empty until the review)
