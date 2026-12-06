# Soal-ha baraye owner (Milestone 2 — B2 rah-yabi, baznegari-ye nahayi — 2026-12-06)

Javab-ha ro har ja rahat-tarid benevisid: zir-e har soal, ya too chat. Faghat soal-haye **baz** inja hastan.
Soal-haye ghabli javab gereftan; list-eshoon payin-e (bakhsh-e "Javab dade shode").

## 1. Demo-ye "Narrow Ways" ro bazi kardid?
Link: https://omidazarfar.github.io/bazisaz-playtests/narrow-ways-navigation/
(Doshman-haye bozorg-e banafsh nabayad az shekaf-haye barik rad beshan ya too divar gir konan.)

1. Bale, doshman-ha dorost raftar mikonan.
2. Ye ja gir kard ya ajib harekat kard (benevisid koja).
3. Hanooz bazi nakardam.

Javab:

## 2. Sor'at-e rah-yabi (bedehi-ye sor'at)
Eslah-haye imani (check-e dobare-ye masir ba'd az hol dadan-e doshman) kami hazine daran. Masalan ba 100 doshman:
0.48 ms dar har frame (ghablan 0.34; hadaf 0.5). Ba 300 doshman-e donbal-e bazikon-e motaharek: hodood-e 2 ms
(ghablan 1.25). Dar baz-o-baste shodan, bad-tarin frame behtar shod (16 → 7.5 ms). Roo gooshi andaze gerefte nashode.
(Gozaresh: `docs/milestones/b2-navigation-report.md` bakhsh-e 17.11.)

1. Ghabool. Behine-sazi baraye ba'dan (backlog 1b), vaghti bazi-i ba doshman-e kheyli ziyad dashtim. **Pishnahad-e man.**
2. Ghabl az merge sari'-tar kon.

Javab:

## 3. Merge-e PR-e engine #6 (B2 + eslah-ha)
Link: https://github.com/omidazarfar/bazisaz/pull/6 . Eslah-e check-e "amount" (`{"var":...}`) ye commit-e joda-ye
(`73d3c1d`) ke mishe joda baznegari kard.

1. Reviewer (Codex/ChatGPT) baznegari kone, ba'd ba ejaze-ye shoma merge beshe. **Pishnahad-e man.**
2. Hamin alan ejaze-ye merge midid.
3. Felan na (benevisid chera).

Javab:

---

## Javab dade shode (tarikhche; jozeiat dar `PROJECT-STATE.md`)
- Merge-e PR-haye B (engine #5, playtests #5): anjam shod (2026-12-06, `011f6b7`).
- Se nesakhe-ye BLINKSTRIKE: A ta moj-e 3, B ta moj-e 3, C ta moj-e 5; C tarjih dade shod; emtiaz-e adadi dade nashod.
- Ghadam-e ba'd az B: B2 rah-yabi, ba'd C (amoozesh / onboarding). Seda (A3) felan motavaghef.
- Tahghigh-e 8 engine: dar `PROJECT-STATE.md` sabt va donbal mishe.
- Budje-ye sor'at-e B2 (0.5 ms baraye 100 doshman): dar dastoor-e B2 amade.
- Enteshar-e demo-ye Narrow Ways: playtests #6 merge shod (`90fe2bf`).
- Ghadam-e ba'd az B2: C (onboarding / `sequence`); eslah-e check-e amount ghabl az C (anjam shod, montazer-e baznegari).
