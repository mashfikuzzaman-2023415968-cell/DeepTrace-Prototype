# Phone check results (proposal Appendix A item 8), 10 Dec 2026

The list was written in Phase 2 (`docs/work/p2-raisa/phone-check.md`, left unchanged because p3 may only write its own
folder). These are the results of the calls.

Every number in `modules/legal/data/services.yaml`, all still `phone_verified: false`. A person (not Claude) calls each
on Thursday 10 Dec and fills in the last two columns. Only then does Raisa flip `phone_verified` for the numbers that
answered as described. Nothing is flipped before that.

| # | Number | What it is | Source | Called on | Result |
|---|---|---|---|---|---|
| 1 | 999 | National emergency service | [12] | 2026-12-10 | confirmed by Raisa |
| 2 | 109 | Helpline for women and children | [12] | 2026-12-10 | confirmed by Raisa |
| 3 | 1098 | Child helpline (under 18) | [12] | 2026-12-10 | confirmed by Raisa |
| 4 | 01320000888 | Police Cyber Support for Women (PCSW); also email cybersupport.women@police.gov.bd | [12][13] | 2026-12-10 | confirmed by Raisa |
| 5 | 16699 | NLASO free legal aid (replaced 16430, Nov 2025: check 16430 no longer answers) | [12] | 2026-12-10 | confirmed by Raisa |
| 6 | 16236 | Bangladesh Bank hotline (money moved, for example through mobile banking) | [12] | 2026-12-10 | confirmed by Raisa |

Also to note while calling: the hours and the cost of each line (PCSW's are "not confirmed yet" in the data).

All six confirmed by Raisa on 2026-12-10; `phone_verified: true` set for these six in `services.yaml`. The links in
`threat/data/platforms.yaml` were opened by Raisa the same day (`verified_by_hand: true`).
