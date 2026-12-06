# Soal-ha baraye owner (Milestone 2: B doshman-ha, B2 rah-yabi — 2026-12-06)

Javab-ha ro har ja rahat-tarid benevisid: zir-e har soal, ya too chat.

## 1. Merge-e PR-e playtests (B)
Link-haye bazi faghat ba'd az merge-e PR-e playtests kar mikonan (link-e PR too gozaresh hast).

1. Khodam merge mikonam.
2. Be Claude ejaze midam merge kone.
3. Felan na.

Javab:

## 2. Se nesakhe-ye BLINKSTRIKE (roo gooshi, posht-e ham, har kodoom ta moj-e 4 ya bishtar)
Seda va tasvir dar har se **yeksan** ast; faghat raftar-e doshman-ha fargh dare.

- A) baseline (mesl-e ghabl): .../blinkstrike-encounters-baseline/
- B) minimal (doshman-ha roo ham nemioftan, va roo ham sakhte nemishan; baghie mesl-e ghabl):
  .../blinkstrike-encounters-minimal/
- C) redesigned (B + doshman-e drifter va brute avval cheshmak mizanan (hoshdar), ba'd hamle mikonan; faghat 2 ta ba ham;
  bargkhordan be doshman-i ke montazer-e, aziyat nemikone): .../blinkstrike-encounters-redesigned/

Baraye **har nesakhe** az 10 emtiaz bedid (10 = aali):

| Soal | A | B | C |
|---|---|---|---|
| a) Harekat-e doshman-ha (tabi'i, bedoon-e larzesh?) | | | |
| b) Khanayi: mifahmid koja chi hast? doshman-ha roo ham nistan? | | | |
| c) Ensaf: koshte shodan taghsir-e khodetoon bood? | | | |
| d) Hamle ghabl az zarbe ma'loom-e? (hoshdar) | | | |
| e) Vaght-e vakonesh (jakhali dadan) kafi-e? | | | |
| f) Lezzat-e zadan-e doshman | | | |
| g) Pishraft: ta koja reside-id (moj-e chand)? | | | |
| h) Azar / narahati (10 = hich narahati nadarid) | | | |
| i) Tanavo'-e doshman-ha | | | |
| j) Kolli | | | |

Yek jomle: kodoom ro bishtar doost dashtid va chera?

Javab:

## 3. PR-e engine (B)
1. Ba'd az javab-e soal-e 2 merge beshe.
2. Hamin alan merge beshe.
3. Felan na.

Javab:

## 4. Ghadam-e ba'di
1. Rah-yabi (pathfinding) baraye doshman-haye bozorg az shekaf-haye barik (gozaresh, bakhsh 8).
2. Bakhsh-e C: amoozesh-e bazi (onboarding).
3. Bargasht be seda (audio 3/10).
4. Bakhsh-e D: effect-haye tasviri-e herfe'i (zarbe-ye shamshir, halghe-ye zarbe, sayeh-e harekat), ba ide-haye
   Effekseer, vali sakhte shode too khod-e Bazisaz (list-e kamel: `docs/roadmap/capability-adoption.md`).
5. Chiz-e dige (benevisid).

Javab:

## 5. Tahghigh-e 8 engine (Phaser, Godot, Nez, Defold, Box2D, Effekseer, Bevy, HaxeFlixel)
Az inha faghat 2 chiz alan too B rafte (tirandaz az posht-e divar nemizane; boss bazi ro kond nemikone). Baghie
too list-e kar-haye ba'di-e. Aya tartib-e list (`docs/roadmap/capability-adoption.md`) ok-e?
1. Bale, hamin tartib.
2. Na, avval in (benevisid kodoom).

Javab:

## 6. Baznegari-ye nahayi-e B (hardening) — 2026-12-05
Eshkal-haye B dorost shod (jozeiat: `REPORT-FOR-CODEX-M2B.md`, bakhsh-e "Final review"). PR-e engine #5 hanooz merge
nashode. Che konim?
1. Reviewer (Codex/ChatGPT) baznegari kone, ba'd ba ejaze-ye shoma merge beshe.
2. Hamin alan ejaze-ye merge midid.
3. Felan na (benevisid chera).

Javab:

## 7. B2 (rah-yabi-ye doshman-haye bozorg) — budje-ye sor'at
Shart-e ghabli "hadde aksar 10 % kond-tar" ghabel-e andaze-giri nist (alan zaman-e rah-yabi joda andaze nemishe).
Pishnahad: bazi-haye ghadimi 0 % taghir; doshman-haye jadid hadde aksar 0.5 ms dar har frame baraye 100 doshman
(`docs/milestones/b2-navigation-plan.md`, bakhsh 5).
1. Ghabool.
2. Na, in budje (benevisid).

Javab:

## 8. B2 (rah-yabi be andaze-ye doshman) — demo ro bazi konid — 2026-12-06
Bazi-ye "Narrow Ways" too repo-ye playtests (pooshe-ye `narrow-ways-navigation`). Link-e github.io faghat ba'd az
merge-e PR-e playtests kar mikone. Ta oon moghe, file-e `narrow-ways-navigation-web.zip` ro az PR dar biarid va
`index.html` ro baz konid. Chi mibinid?

1. Doshman-haye bozorg (banafsh) hamishe az rah-e pahn miran va hichvaght too divar gir nemikonan.
2. Ye ja gir kardan ya ajib harekat kardan (benevisid koja).
3. Hanooz bazi nakardam.

## 9. B2 — sor'at
Do hadaf kami rad shod (gozaresh-e B2, bakhsh-e 7). Doshman-ha vaghti donbal-e bazikon-e dar hal-e harekat-an:
0.52–0.60 ms be jaye 0.5. Va vaghti dar baz-o-baste mishe, ye laheze kond mishe (6–16 ms ba 100 doshman). Baraye
bazi-haye mamooli moshkeli nist, vali:

1. Ghabool. Baraye ba'dan (backlog 1b), vaghti bazi-i dar-e ziyad dasht. **Pishnahad-e man.**
2. Ghabl az merge dorostesh kon.

## 10. B2 — merge
1. Reviewer (Codex/ChatGPT) baznegari kone, ba'd ba ejaze-ye shoma merge beshe. **Pishnahad-e man.**
2. Hamin alan ejaze-ye merge midid.
3. Felan na (benevisid chera).

## 11. Ghadam-e ba'di ba'd az B2
1. C: amoozesh-e bazi (onboarding) ba `sequence`. **Pishnahad-e man** (tebgh-e tasmim-e ghabli-ye shoma).
2. Avval dorost kardan-e kond-shodan-e dar-ha (backlog 1b) va check-e meghdar-ha (1c).
3. Chiz-e dige (benevisid).

