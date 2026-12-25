# Verified facts (checked 25 Dec 2026, official sources)

Only state these in the product. Re-check anything marked Medium before relying on it.

## Spam / commercial calls and SMS (TRAI TCCCPR 2018, amended 12 Feb 2025, 18 Sep 2026, 4 Nov 2026)
- DND: register by SMS or call to 1909, TRAI DND app, operator app/site, Sanchar Saathi Chakshu-UCC. Categories 1–8: banking/insurance/financial, real estate, education, health, consumer goods/auto, communication/broadcasting/entertainment/IT, tourism/leisure, food/beverages.
- 3rd Amendment SMS codes to 1909: `BLOCK PROMO` (all promotional; not service/transactional/government), `BLOCK 1`–`BLOCK 8`, `UNBLOCK ALL`, `UNBLOCK 91`–`98`. USSD `*1909*50#`, `*1909*1#`–`*8#`, `*#1909*90#`. Start date depends on Gazette date (not confirmed). Source: https://www.trai.gov.in/sites/default/files/2026-09/Regulation_18092026.pdf
- Complaint window: 7 days (since 12 Feb 2025; was 3). Needs your number, sender number/header, date, short description. Unregistered senders: complain without DND. Late = "report", no direct action. TRAI's own FAQ pages still say 3 days (stale). https://www.pib.gov.in/PressReleasePage.aspx?PRID=2102413
- SMS complaint format (High, re-checked 25 Dec 2026): forward to 1909 as `The UCC, XXXXXXXXXX, dd/mm/yy`, where XXXXXXXXXX is the number or header. TRAI FAQ https://www.trai.gov.in/faqcategory/unsolicited-commercial-communicationsucc (its "3 days" is stale) and TRAI press note https://www.trai.gov.in/sites/default/files/2024-09/Press_rel._for_1909.pdf ("appending the telephone number/SMS header and date of receipt").
- Appeal within 15 days if unhappy (3rd Amendment). Caller-ID apps may not blanket-tag 140xx/1600xx/1601xx. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2311989

## Number series
- 140xx: promotional calls.
- 1600xx: service/transactional calls from BFSI (RBI/SEBI/PFRDA/IRDAI regulated) and government. Commercial banks by 1 Jan 2026; large NBFCs, payments and small finance banks 1 Feb 2026; other NBFCs, co-op banks, RRBs 1 Mar 2026; MFs/AMCs, PFRDA, insurers 15 Feb 2026; stockbrokers 15 Mar 2026. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2191647 , https://www.pib.gov.in/PressReleasePage.aspx?PRID=2205350
- 1601xx: service/transactional calls from other sectors; no promotional use. Phase I (10 Aug 2026) utilities, courier, logistics. Phase II (27 Nov 2026) retail, e-commerce, hospitals, labs, telcos/ISPs, auto, travel, airlines, food and ride apps, LSPs ≥ ₹500 cr, DTH/cable ≥ 1M subs; 180 days to onboard. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2342597
- Commercial calls from ordinary 10-digit numbers = unregistered telemarketer (Sanchar Saathi FAQ; no URL; not used by the site).

## SMS headers
- Suffix -P promotional, -S service, -T transactional, -G government (2nd Amendment, 12 Feb 2025). Effective 6 May 2025 (Medium, secondary only).
- Structure `XY-ABCDEF-S`: the -S suffix is sourced (`pib_tcccpr_2025`); the meaning of the X and Y letters (operator, service area) has **no official URL**, so the site shows them raw and does not name them (K-018). Lookup: https://smsheader.trai.gov.in/

## Sanchar Saathi (DoT)
- Chakshu, suspected fraud call/SMS/WhatsApp: https://sancharsaathi.gov.in/sfc/ "Report within 30 days for action". Attempted fraud only; lost money → 1930 / cybercrime.gov.in. Crowd-sourced analysis, not individual action.
- International call showing +91: https://sancharsaathi.gov.in/InternationalCall/ReportIntCall.jsp or 1963 / 1800110420.
- Mobile connections in your name (TAFCOP): https://tafcop.sancharsaathi.gov.in/telecomUser/ (limit 9; 6 in J&K, Assam, NE).
- Genuine bank helplines (High, re-checked 25 Dec 2026): DoT search of each bank/FI's official number, toll-free and WhatsApp number: https://sancharsaathi.gov.in/FinancialInstitutions/fiHome.jsp
- IMEI check: SMS `KYM <IMEI>` to 14422 (no URL; not used by the site).
- Chakshu categories: investment/trading; DoT/TRAI impersonation; police/CBI/customs/Aadhaar/RBI impersonation; posing as relative/friend; KYC/payment for bank, electricity, gas, insurance; fake customer care; job/gift/lottery/loan offers; IVR/robo calls; sextortion; suspicious links.

## Money lost
- Call 1930 and report at https://cybercrime.gov.in (CFCFRMS). Report immediately ("golden hours", no official minute count). Also call the bank's official helpline. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2301973
- UPI PIN is needed to send money, never to receive it (`pib_money_lost_2026`).

## Digital arrest
- No such thing in law; no agency interrogates or demands money on phone/video call. "Stop – Think – Take Action", then 1930 / cybercrime.gov.in. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2068606 , https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2020570

## RBI liability for unauthorised electronic transactions
- Till 31 Dec 2026 (RBI 6 Jul 2017): third-party breach reported within 3 working days = zero; 4–7 working days = capped (₹5k/₹10k/₹25k by account type); later = bank policy. Customer negligence = customer liable until reported. https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=11040
- From 1 Jan 2027 (RBI/2026-27/167, 24 Jun 2026, commercial banks): third-party breach reported within 5 calendar days = zero. New one-time relief for own-negligence losses ≤ ₹50,000: 85% of net loss, cap ₹25,000, once per lifetime, needs report to 1930/NCRP and bank within 5 calendar days. Bank decides in 45 days (domestic). https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13543
- Bank at fault (both rules): zero liability when the fraud, negligence or deficiency is on the bank's part, whether or not the customer reported it (2017 para 6(i); 2027 para 76L). Customer negligence: the customer bears the loss until reporting (2017 para 7(i); 2027 para 76N, with the one-time relief).
- Counting, 2017 rule (re-read 25 Dec 2026): days run from the date the customer **receives the bank's communication** about the transaction; that date is excluded; working days follow the **working schedule of the customer's home branch** (no fixed weekday list). It applies to scheduled commercial banks (including RRBs), small finance banks and payments banks.
- Counting, 2027 rule (re-read 25 Dec 2026): applies to electronic banking transactions **on or after 1 Jan 2027** (so the transaction date picks the rule, not the report date). Zero liability for third-party breach reported to the bank within 5 calendar days **from the date of its occurrence**; later = bank policy. Covers commercial banks **other than** small finance banks, payments banks, RRBs and local area banks. One-time relief (para 76T): individual or sole proprietor, gross loss up to ₹50,000, loss from customer negligence, 85% of net loss or ₹25,000 whichever is less, once in a lifetime, bank finds it bona fide, reported to NCRP/1930 **and** the bank within 5 calendar days of occurrence; only for transactions up to one year from 1 Jan 2027 (para 76U). Bank responds within 45 calendar days (domestic) or 60 (cross-border).
- Banks never ask for password, PIN, OTP, CVV. https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=49986
- RBI BE(A)WARE booklet: https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf

## Bank websites on `.bank.in` (RBI circular, read 25 Dec 2026)
- RBI/2025-26/28, CO.DIT.DCD.No.S81/01-71-110/2025-26, 22 April 2025, "Migration to '.bank.in' domain": addressed to all commercial banks, all primary (urban) co-operative banks, all state co-operative banks and district central co-operative banks. The exclusive `.bank.in` domain for banks "to combat the increased instances of fraud in digital payments"; IDRBT, authorised by NIXI under MeitY, is the exclusive registrar; "All banks are advised to commence the migration of their existing domains to the '.bank.in' domain and complete the process at the earliest and in any case, not later than October 31, 2025." https://www.rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=12837 — **High** (primary source, read in full).
- The circular's first paragraph also names a `fin.in` domain (for the financial sector); it sets no rule or date for it. **Not used.**
- Whether banks have moved, or which have not: secondary sources only. **Not stated** by the site.
- Rule pack use (india-depth, K-085 to K-087): `linkSigns.bank_link_not_bank_in` (medium) when a message names a bank (`claimWords`) and has a link whose host is not `bank.in` or a subdomain of it. Its text says only what the circular says and that a non-`.bank.in` link alone does not show it is fake.
## Rule pack map (Task 0, 25 Dec 2026)
Every URL below returned HTTP 200 on 25 Dec 2026 and was read for the words quoted. Short source ids are the ones the Rule pack uses.

| id | Source | Says |
|---|---|---|
| `pib_chakshu_categories_2026` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2223779 (DoT, 5 Feb 2026) | Chakshu categories: fake customer care; IVR/robo calls; impersonation as DoT/TRAI; impersonation as police, CBI, customs, Aadhaar, RBI etc; impersonation as relative/friend; investment, stock market and trading; KYC and payment related to bank/electricity/gas/insurance; malicious link/website; online job/lottery/gifts/loan offers; sextortion. Chakshu is for attempted fraud; money lost goes to I4C; "rather than acting on individual reported suspected fraud communications, DoT uses the crowd sourced data" to find misuse. |
| `chakshu` | https://sancharsaathi.gov.in/sfc/ | Report within 30 days for action; examples bank account/wallet/SIM/gas/electricity/KYC update, impersonation as government official, sextortion; lost money → 1930 / cybercrime.gov.in |
| `pib_digital_arrest_2024` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2020570 (MHA, 14 May 2024) | Criminals pose as police, CBI, Narcotics, RBI, **Enforcement Directorate**; say a **parcel** with illegal goods, drugs or fake passports was sent to/for the victim; or a **near or dear one** is in their custody; demand money; "digital arrest" over Skype/video; report on 1930 / cybercrime.gov.in |
| `pib_spoofed_calls_2024` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2067113 (DoT, 22 Oct 2024) | International spoofed calls showing +91 numbers; used for DoT/TRAI disconnection threats, digital arrest, drugs in courier, police impersonation |
| `pib_dot_disconnection_2024` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2020557 (DoT, 14 May 2024) | Fake calls threatening to disconnect mobile numbers; DoT/TRAI authorise no one to call for this; WhatsApp calls from foreign numbers (like +92) impersonating officials; report at Chakshu, or 1930 if a victim |
| `pib_trai_disconnection_2025` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2119782 (TRAI, 7 Apr 2025) | TRAI does not contact customers about disconnection; any such call/message claiming TRAI is a potential fraud; disconnection for billing/KYC is done by the operator |
| `pib_task_jobs_2023` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=1982936 (MHA, 6 Dec 2023) | Organised investment / **task-based part-time job** frauds; websites blocked |
| `rbi_safe_digital_2020` | https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=49986 (RBI, 22 Jun 2020) | Fraudsters lure users on pretexts such as completing KYC and impersonate banks and payment system operators; do not share ATM/card details or password, PIN, OTP, CVV, UPI-PIN with anyone; "banks and other payment systems operators never ask for details such as password, PIN, OTP, CVV number" |
| `pib_1600_rbi_2025` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2191647 (TRAI, 19 Nov 2025) | 1600 series assigned for BFSI and Government organisations; **mandate** dates only for RBI-, SEBI-, PFRDA-regulated entities; entities "continuing to use **standard 10-digit numbers** for service and transactional calls" must shift to 1600 |
| `pib_1600_irdai_2025` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2205350 (TRAI, 17 Dec 2025) | IRDAI-regulated insurers: 1600 by 15 Feb 2026 |
| `rbi_bank_in_2025` | https://www.rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=12837 (RBI, 22 Apr 2025) | Banks to migrate their domains to the exclusive `.bank.in` domain not later than 31 Oct 2025, to combat fraud in digital payments; addressed to commercial, primary (urban) co-operative, state co-operative and district central co-operative banks |
| `pib_1601_2026` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2342597 (TRAI, 27 Nov 2026) | 1601 series for sectors other than BFSI and government, exclusively for service and transactional voice calls |
| `pib_tcccpr_2025` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2102413 (TRAI, 12 Feb 2025) | "the 140 series will continue to be used for promotional calls", 1600 for transactional and service calls; normal 10-digit numbers restricted for telemarketing; 7-day complaint window; complaints against **unregistered senders** need no prior DND preference; minimum data: complainant number, sender number/header, date, brief; operators must show spam-complaint options "in their mobile App and Web portal"; headers suffixed -P/-S/-T/-G |
| `trai_ucc_faq` | https://www.trai.gov.in/faqcategory/unsolicited-commercial-communicationsucc | 1909 SMS format |
| `trai_header_lookup` | https://smsheader.trai.gov.in/ | Header lookup |
| `intl_call_report` | https://sancharsaathi.gov.in/InternationalCall/ReportIntCall.jsp | Report incoming international call with Indian number; or call 1963 / 1800110420 |
| `tafcop` | https://tafcop.sancharsaathi.gov.in/telecomUser/ | Mobile connections in your name |
| `bank_helplines` | https://sancharsaathi.gov.in/FinancialInstitutions/fiHome.jsp | Official bank/FI numbers |
| `ncrp` | https://cybercrime.gov.in/ | National Cyber Crime Reporting Portal |
| `pib_money_lost_2026` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2301973 (PIB Kohima workshop, 21 Aug 2026) | Report financial cyber fraud at once through the "National Cyber Crime Helpline 1930" and the National Cyber Crime Reporting Portal; contact the bank "through its official helpline"; in sextortion or online blackmail, do not pay or engage, preserve evidence and report; "a UPI PIN is required to send money, not to receive it" |
| `pib_digital_arrest_pm_2024` | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2068606 (PM, Mann Ki Baat, 27 Oct 2024) | Digital-arrest fraudsters impersonate police, CBI, Narcotics, RBI; "no investigative agency … inquires like this through a phone call or a video call"; "there is no system like digital arrest in the law"; Stop – Think – Take Action; dial 1930, report on cybercrime.gov.in |
| `rbi_2017` | https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=11040 | 2017 liability rule, counting and caps (below) |
| `rbi_2026_167` | https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13543 | 2027 liability rule and relief |
| `trai_numbering_cp_2024` | https://www.trai.gov.in/sites/default/files/2024-09/CP_06062024_0.pdf (TRAI consultation paper, file dated 6 Jun 2024) | Mobile numbers already exist in levels 6 and 7 (codes "60", "70"), and TRAI recommended (DoT accepted) using levels 2, 3, 4 and 6 for mobile; level 1 holds short codes, and some codes moved to free-phone numbers starting with "1800" |
| `trai_3rd_amendment_2026` | https://www.trai.gov.in/sites/default/files/2026-09/Regulation_18092026.pdf | 1909 BLOCK codes (not used by the site yet) |

**Sign families (Req 1.4) → sources** (the id is the Rule pack `signs[].id`)
| id | Family | Kept? | Source ids |
|---|---|---|---|
| `impersonation` | Digital arrest / impersonation of police, CBI, ED, customs, TRAI, DoT, RBI | Kept | `pib_digital_arrest_2024`, `pib_digital_arrest_pm_2024`, `pib_chakshu_categories_2026` |
| `kyc_block` | KYC or account block | Kept | `rbi_safe_digital_2020`, `pib_chakshu_categories_2026` |
| `disconnection` | Electricity, gas or SIM disconnection | Kept | `pib_dot_disconnection_2024`, `pib_trai_disconnection_2025`, `pib_chakshu_categories_2026` |
| `parcel` | Courier or parcel with illegal items | Kept | `pib_digital_arrest_2024`, `pib_spoofed_calls_2024` |
| `request_credentials` | Request for OTP, PIN, CVV or password | Kept | `rbi_safe_digital_2020` |
| — | Screen-sharing or remote-access app | **Dropped** (K-015) | Only media reports of an I4C social-media advisory (Dec 2025); RBI booklet blocked to scripts |
| `investment` | Investment or trading group | Kept | `pib_chakshu_categories_2026`, `pib_task_jobs_2023` |
| `job_offer` | Job offer, incl. task-based part-time jobs | Kept, partner trigger | `pib_chakshu_categories_2026`, `pib_task_jobs_2023` |
| `lottery_gift` | Lottery, gift or prize | Kept | `pib_chakshu_categories_2026` |
| `loan_offer` | Loan offer | Kept | `pib_chakshu_categories_2026` |
| `sextortion` | Sextortion | Kept | `pib_chakshu_categories_2026`, `pib_money_lost_2026` |
| `relative_emergency` | Relative or friend in an emergency asking for money | Kept | `pib_digital_arrest_2024`, `pib_chakshu_categories_2026` |
| `suspicious_link` | Suspicious link | Kept | `pib_chakshu_categories_2026` |

**Sender facts**
- Number classes: `promo_140` from `pib_tcccpr_2025`; `bfsi_1600` from `pib_1600_rbi_2025`; `service_1601` from `pib_1601_2026`. `ordinary_mobile` has **no clean source**: mobile numbers are not tied to fixed first digits (`trai_numbering_cp_2024`: mobile in levels 6 and 7 already, levels 2, 3, 4 and 6 planned). The sourced class is **`ten_digit`**, a standard 10-digit Indian number (mobile or landline; an STD landline written with 0, such as 011…, counts), from `pib_1600_rbi_2025` and `pib_tcccpr_2025` ("normal 10-digit numbers") (K-016). Bare numbers starting with 1 (such as 1800 free-phone numbers) are level-1 numbers (`trai_numbering_cp_2024`) and go to `other_number` unless they are a series (140/1600/1601) or a listed short code (K-020). `international` (a country code other than +91): `pib_dot_disconnection_2024`, `pib_spoofed_calls_2024`.
- Short codes and fixed numbers used: 1909 (`trai_ucc_faq`), 1930 (`pib_money_lost_2026`, also `pib_digital_arrest_2024`), 1963 and 1800110420 (`intl_call_report`). 14422 is not used (no URL recorded).
- 1600 Sign: BFSI claims only, worded as "banks, insurers, mutual funds, qualified stockbrokers and the other entities named in TRAI's 1600 directions" (`pib_1600_rbi_2025`, `pib_1600_irdai_2025`); other SEBI intermediaries may move voluntarily. The series is open to government, but no source requires government service calls to use it (K-017).
- -P Sign alert words: KYC (`rbi_safe_digital_2020`, `pib_chakshu_categories_2026`), OTP/PIN/CVV/password (`rbi_safe_digital_2020`), disconnection/block (`pib_dot_disconnection_2024`, `pib_trai_disconnection_2025`). Header suffix meanings: `pib_tcccpr_2025`. A KYC/OTP/disconnection alert is a service or transactional message, so a -P header on one is a mismatch.
- 1909 DND condition: complaints about unregistered senders do not need a DND preference first (`pib_tcccpr_2025`). The source does not state the rule for registered senders, so the site says only the sourced half.

**Counting conventions**: 1909 ("within 7 days of receiving spam"), Chakshu fraud reports ("Report within 30 days for action"; the same page gives 30 days for spam reported through Chakshu, separate from 1909's 7 days) and RBI 2027 ("within five calendar days from the date of its occurrence") do not say whether the first day counts. Not stated → day 1 = incident date (K-011).

**RBI 2017 caps (Table 1, `rbi_2017`)**: customer liability for a 4–7 working-day delay is the transaction value or the cap, whichever is lower. ₹5,000: BSBD accounts. ₹10,000: all other savings accounts; pre-paid payment instruments and gift cards; current/cash credit/overdraft accounts of MSMEs; current/CC/OD accounts of individuals with annual average balance (365 days before the fraud) or limit up to ₹25 lakh; credit cards with limit up to ₹5 lakh. ₹25,000: all other current/CC/OD accounts; credit cards with limit above ₹5 lakh. Beyond 7 working days: bank's board-approved policy.

**Still Medium**: header-suffix start date (6 May 2025, secondary sources only); the site does not state it.

## Not verified
Gazette date of 3rd Amendment; pre-amendment DND keywords; DND app name; header-suffix start date; RRB, small finance bank and payments bank rules from 1 Jan 2027 (the 2027 directions exclude them); official golden-hour length.
