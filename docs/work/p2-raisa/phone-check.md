# Phone check (proposal Appendix A item 8)

Every number in `modules/legal/data/services.yaml`, all still `phone_verified: false`. A person (not Claude) calls each
on Thursday 10 Dec and fills in the last two columns. Only then does Raisa flip `phone_verified` for the numbers that
answered as described. Nothing is flipped before that.

| # | Number | What it is | Source | Called on | Result |
|---|---|---|---|---|---|
| 1 | 999 | National emergency service | [12] | | |
| 2 | 109 | Helpline for women and children | [12] | | |
| 3 | 1098 | Child helpline (under 18) | [12] | | |
| 4 | 01320000888 | Police Cyber Support for Women (PCSW); also email cybersupport.women@police.gov.bd | [12][13] | | |
| 5 | 16699 | NLASO free legal aid (replaced 16430, Nov 2025: check 16430 no longer answers) | [12] | | |
| 6 | 16236 | Bangladesh Bank hotline (money moved, for example through mobile banking) | [12] | | |

Also to note while calling: the hours and the cost of each line (PCSW's are "not confirmed yet" in the data).
