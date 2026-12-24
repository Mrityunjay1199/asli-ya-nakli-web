# Verified facts (checked 25 Dec 2026, official sources)

Only state these in the product. Re-check anything marked Medium before relying on it.

## Spam / commercial calls and SMS (TRAI TCCCPR 2018, amended 12 Feb 2025, 18 Sep 2026, 4 Nov 2026)
- DND: register by SMS or call to 1909, TRAI DND app, operator app/site, Sanchar Saathi Chakshu-UCC. Categories 1–8: banking/insurance/financial, real estate, education, health, consumer goods/auto, communication/broadcasting/entertainment/IT, tourism/leisure, food/beverages.
- 3rd Amendment SMS codes to 1909: `BLOCK PROMO` (all promotional; not service/transactional/government), `BLOCK 1`–`BLOCK 8`, `UNBLOCK ALL`, `UNBLOCK 91`–`98`. USSD `*1909*50#`, `*1909*1#`–`*8#`, `*#1909*90#`. Start date depends on Gazette date (not confirmed). Source: https://www.trai.gov.in/sites/default/files/2026-09/Regulation_18092026.pdf
- Complaint window: 7 days (since 12 Feb 2025; was 3). Needs your number, sender number/header, date, short description. Unregistered senders: complain without DND. Late = "report", no direct action. TRAI's own FAQ pages still say 3 days (stale). https://www.pib.gov.in/PressReleasePage.aspx?PRID=2102413
- SMS complaint format (Medium, from TRAI FAQ): forward to 1909 as `The UCC, XXXXXXXXXX, dd/mm/yy`.
- Appeal within 15 days if unhappy (3rd Amendment). Caller-ID apps may not blanket-tag 140xx/1600xx/1601xx. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2311989

## Number series
- 140xx: promotional calls.
- 1600xx: service/transactional calls from BFSI (RBI/SEBI/PFRDA/IRDAI regulated) and government. Commercial banks by 1 Jan 2026; large NBFCs, payments and small finance banks 1 Feb 2026; other NBFCs, co-op banks, RRBs 1 Mar 2026; MFs/AMCs, PFRDA, insurers 15 Feb 2026; stockbrokers 15 Mar 2026. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2191647 , https://www.pib.gov.in/PressReleasePage.aspx?PRID=2205350
- 1601xx: service/transactional calls from other sectors; no promotional use. Phase I (10 Aug 2026) utilities, courier, logistics. Phase II (27 Nov 2026) retail, e-commerce, hospitals, labs, telcos/ISPs, auto, travel, airlines, food and ride apps, LSPs ≥ ₹500 cr, DTH/cable ≥ 1M subs; 180 days to onboard. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2342597
- Commercial calls from ordinary 10-digit numbers = unregistered telemarketer (Sanchar Saathi FAQ).

## SMS headers
- Suffix -P promotional, -S service, -T transactional, -G government (2nd Amendment, 12 Feb 2025). Effective 6 May 2025 (Medium, secondary only).
- Structure `XY-ABCDEF-S`: X operator (A Airtel, J Jio, ...), Y service area, ABCDEF sender. Lookup: https://smsheader.trai.gov.in/

## Sanchar Saathi (DoT)
- Chakshu, suspected fraud call/SMS/WhatsApp: https://sancharsaathi.gov.in/sfc/ "Report within 30 days for action". Attempted fraud only; lost money → 1930 / cybercrime.gov.in. Crowd-sourced analysis, not individual action.
- International call showing +91: https://sancharsaathi.gov.in/InternationalCall/ReportIntCall.jsp or 1963 / 1800110420.
- Mobile connections in your name (TAFCOP): https://tafcop.sancharsaathi.gov.in/telecomUser/ (limit 9; 6 in J&K, Assam, NE).
- Genuine bank helplines (Medium): https://sancharsaathi.gov.in/FinancialInstitutions/fiHome.jsp
- IMEI check: SMS `KYM <IMEI>` to 14422.
- Chakshu categories: investment/trading; DoT/TRAI impersonation; police/CBI/customs/Aadhaar/RBI impersonation; posing as relative/friend; KYC/payment for bank, electricity, gas, insurance; fake customer care; job/gift/lottery/loan offers; IVR/robo calls; sextortion; suspicious links.

## Money lost
- Call 1930 and report at https://cybercrime.gov.in (CFCFRMS). Report immediately ("golden hours", no official minute count). Also call the bank's official helpline. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2301973
- UPI PIN is needed to send money, never to receive it.

## Digital arrest
- No such thing in law; no agency interrogates or demands money on phone/video call. "Stop – Think – Take Action", then 1930 / cybercrime.gov.in. https://www.pib.gov.in/PressReleasePage.aspx?PRID=2068606 , https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2020570

## RBI liability for unauthorised electronic transactions
- Till 31 Dec 2026 (RBI 6 Jul 2017): third-party breach reported within 3 working days = zero; 4–7 working days = capped (₹5k/₹10k/₹25k by account type); later = bank policy. Customer negligence = customer liable until reported. https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=11040
- From 1 Jan 2027 (RBI/2026-27/167, 24 Jun 2026, commercial banks): third-party breach reported within 5 calendar days = zero. New one-time relief for own-negligence losses ≤ ₹50,000: 85% of net loss, cap ₹25,000, once per lifetime, needs report to 1930/NCRP and bank within 5 calendar days. Bank decides in 45 days (domestic). https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13543
- Counting, 2017 rule (re-read 26 Dec 2026): days run from the date the customer **receives the bank's communication** about the transaction; that date is excluded; working days follow the **working schedule of the customer's home branch** (no fixed weekday list). It applies to scheduled commercial banks (including RRBs), small finance banks and payments banks.
- Counting, 2027 rule (re-read 26 Dec 2026): applies to electronic banking transactions **on or after 1 Jan 2027** (so the transaction date picks the rule, not the report date). Zero liability for third-party breach reported to the bank within 5 calendar days **from the date of its occurrence**; later = bank policy. Covers commercial banks **other than** small finance banks, payments banks, RRBs and local area banks. One-time relief (para 76T): individual or sole proprietor, gross loss up to ₹50,000, loss from customer negligence, 85% of net loss or ₹25,000 whichever is less, once in a lifetime, bank finds it bona fide, reported to NCRP/1930 **and** the bank within 5 calendar days of occurrence; only for transactions up to one year from 1 Jan 2027 (para 76U). Bank responds within 45 calendar days (domestic) or 60 (cross-border).
- Banks never ask for password, PIN, OTP, CVV. https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=49986
- RBI BE(A)WARE booklet: https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf

## Not verified
Gazette date of 3rd Amendment; pre-amendment DND keywords; DND app name; header-suffix start date; RRB, small finance bank and payments bank rules from 1 Jan 2027 (the 2027 directions exclude them); official golden-hour length.
