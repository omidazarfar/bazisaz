# Soal-ha baraye owner (Milestone 2 — C final 2 va barresi-e hafeze — 2026-12-07)

Javab-ha ro har ja rahat-tarid benevisid: zir-e har soal, ya too chat. Faghat soal-haye **baz** inja hastan.

## 1. Spark Courier C2 ro bazi kardid? (C final 2, 2026-12-06)
- C2 (javab-e nazar-e shoma rooye C): vaghti kart-e amoozesh rooye safhe-st, **bazi mi-iste**; dokme-ye zard-e
  **Continue** va dokme-ye **Skip** dakhel-e khod-e kart hastan. Bad az Continue, nobat-e shomast ("Your turn!").
  https://omidazarfar.github.io/bazisaz-playtests/spark-courier-c2/  (montasher shode; PR #9 merge shod)
- Age ghablan bazi kardid, amoozesh dobare neshoon dade nemishe; dar ye panjere-ye "private/incognito" baz konid.
- Lotfan yek bar **aheste** bazi konid: rooye har kart chand sanie bemoonid, bad Continue bezanid.

Baraye har soal 1 ta 5 (1 = aslan, 5 = kamelan). Hadaf-e pishnahadi **4 az 5** baraye soal-haye 1, 3, 4 va 5 e
(pishnahad-e ma, na natije; hanooz kesi bazi nakarde):

1. Tooneshtid matn ro **bekhoonid bedoon-e inke bebazid** (jun az dast nadid)?
2. Dokme-ye **Continue** vazeh bood (midoonestid chi kar kone)?
3. Dokme-ye **Skip** ro **didid**?
4. Har chiz-e tazeh (zap, PULSE, dar, Core) **ghabl az inke lazemesh dashte bashid** tozih dade shod?
5. **Hadaf**-e bazi vazeh bood (6 jaraghe → dar → Core → nabood kardan-esh)?
6. Raftan az **khoondan be tamrin** ("Your turn!") tabi'i bood?

Har chiz-e dige (matn-e azad): chi gij-konande bood? chi ro dost dashtid? (Age dastgah ro begid, mesl-e "iPhone 13" ya
"Android", komak mikone.)

Javab:

## 2. Merge-e engine PR #7 (be-rooz shode 2026-12-07: barresi-e hafeze tamoom shod)
Playtests PR #9 (C2) merge shode va C2 montasher shode. Faghat engine PR
https://github.com/omidazarfar/bazisaz/pull/7 draft mund.

- **Che kardim:** hafeze ra az nazar-e "ghaib shodan-e kart-e amoozesh" barresi kardim. Ellat peyda va eslah shod:
  - 1000 kart: 65 MB → 1.8 MB;
  - bazi-e vaghei: 12.5 MB → 2.1 MB, va sabet mimune.
- Chizi dar bazi-ha avaz nashode ke shoma bebinid.

Gozine-ha:

1. Ba'd az inke C2 ro bazi kardid (§1), va reviewer (Codex/ChatGPT) Part IV ro did, ba ejaze-ye shoma merge
   beshe. **Pishnahad-e man.**
2. Hamin alan ejaze-ye merge midid.
3. Felan na (benevisid chera).

Javab:

## 3. Ghadam-e badi
1. Aval natije-ye bazi-e shoma ba C2; age soal-haye 1, 3, 4, 5 be 4/5 naresid, ye eslah-e kootah. **Pishnahad-e man.**
2. Bastan-e C va raftan be D (effect-ha va hes-e zarbe).
3. Chiz-e dige (benevisid).

Javab:

---

## Javab dade shode (tarikhche; jozeiat dar `PROJECT-STATE.md`)
- Spark Courier C (C final): fahm-e hadaf **3/5**, nazdiki-e matn be chiz **4/5**, motevajjeh shodan be avaz shodan-e
  ghadam **4/5**, marhale-ye dovvom **4/5**, dars-e be-moghe baraye chiz-haye tazeh **2/5**, Skip/kontrol **1/5**
  (miangin-e tozihi 3.0/5). Nazar-e shoma (kalame be kalame): "من اسکیپی ندیدم که بزنم، اما موقع آموزش بازی استاپ
  نمیشه، باید استاپ بشه که متن رو بخونم، موقع اموزش شکست خوردم چون داشتم متن رو میخوندم، اما بهتر بود و اوکیه".
  Dastgah va ghadami ke toosh bakhtid gofte nashode. Javab: C final 2 (Spark Courier C2).
- Playtests PR #8 (C): ChatGPT merge kard (`55237cc`); C montasher shod.
- Spark Courier A va B (C, avvalin nesakhe): fahm-e hadaf **A = 1/5, B = 1/5**; 7 soal-e dige emtiaz dade nashod;
  hich kodoom tarjih dade nashod. Nazar-e shoma (kalame be kalame): "The A doesn'thave any tutorial at all, so nothing
  from that, but the tutorial on B was not that good, it was ok at pointing and showing something, but the text must
  come near the pointing area, I didn't notice that the text is changing. Also it just was the guide for level1, I
  didn'tknow what to do in next level, for new things it must say something". Javab: C final (Spark Courier C).
- Merge-e PR-haye B (engine #5, playtests #5): anjam shod (2026-12-06, `011f6b7`).
- Se nesakhe-ye BLINKSTRIKE: A ta moj-e 3, B ta moj-e 3, C ta moj-e 5; C tarjih dade shod; emtiaz-e adadi dade nashod.
- Ghadam-e bad az B: B2 rah-yabi, bad C (amoozesh / onboarding). Seda (A3) felan motavaghef.
- Tahghigh-e 8 engine: dar `PROJECT-STATE.md` sabt va donbal mishe.
- Budje-ye sor'at-e B2 (0.5 ms baraye 100 doshman): dar dastoor-e B2 amade.
- Enteshar-e demo-ye Narrow Ways: playtests #6 merge shod (`90fe2bf`).
- Ghadam-e bad az B2: C (onboarding / `sequence`); eslah-e check-e amount ghabl az C (anjam shod).
- Narrow Ways, sor'at-e rah-yabi va merge-e PR #6 (B2): merge shod ba ejaze-ye owner (`624221191b`); C shoroo shod.
