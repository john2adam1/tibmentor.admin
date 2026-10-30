# TibMentor TZ — T-01 … T-17

Bu hujjat 17 ta yangilanishni tartib bilan yozadi. Admin panel ishlarida shu fayl va `TIBMENTOR_ADMIN_API.md` asos bo‘ladi.

- **Yo‘l xaritasi / prototip (Canva):** [https://claude.ai/artifact/TKMm3YQ29z4G5kfXqWkVvm](https://claude.ai/artifact/TKMm3YQ29z4G5kfXqWkVvm)
- **Admin API:** `TIBMENTOR_ADMIN_API.md`
- **Eski iMed TZ:** `TZ.md` (o‘zgartirmang; yangi ishlar shu faylda)

Har bir TZ yonida prototipdagi yo‘l xaritasi bor. Interaktiv prototipda ilovani telefondagidek ko‘rish mumkin.

---

## Qisqa: admin panelga nima tegishli

| TZ | Admin? | Holat (shu repo) |
|----|--------|------------------|
| T-01 Nom | Qisman (branding) | Qilinmagan |
| T-02 Logo | Qisman (branding) | Qilinmagan |
| T-03 Dizayn | Yo‘q (asosan ilova). Admin restyle — alohida | Qilinmagan |
| T-04 Kirish vaqti | Ha | Qilingan |
| T-05 24 soat push | Yo‘q (backend) | — |
| T-06 Audio + faqat joylangan kontent | Audio — ha. Bo‘sh bo‘lim — ilova | Audio qilingan |
| T-07 Testni ilovada ishlash | Yo‘q (ilova/user web) | — |
| T-08 Admin test qo‘shish | Ha | Qilingan |
| T-09 Test yashil/qizil | Yo‘q | — |
| T-10 Test yakuni | Yo‘q | — |
| T-11 Tariflar → Premium | Ha (sozlama, buyurtma) | Asosiy qismi qilingan |
| T-12 Premium + Click | Admin: narx. Click — ilova | Narx sahifasi qilingan |
| T-13 Home layout | Yo‘q | — |
| T-14 Reyting | Yo‘q (asosan ilova) | — |
| T-15 Profil | Yo‘q (asosan ilova). Admin user da premium/ustoz ko‘rinadi | User maydonlari qilingan |
| T-16 Ustoz unvoni | Ha | Qilingan |
| T-17 Xabarnomani admin yuboradi | Ha | Qilingan |

---

## Asos hujjatdagi 13 ta talab

### T-01. Ilova nomi — TibMentor
«iMed Team» nomi barcha joylarda bir xil yozilgan **TibMentor** ga almashtiriladi.

**Admin:** login, sidebar, `title`, brauzer tab.

### T-02. Yangi logotip
Qizil dumaloq logo o‘rniga yangi TibUstoz/TibMentor logotipi barcha qismlarda bitta uslubda.

**Admin:** login va header/sidebar.

### T-03. Ichki dizayn va brend uslubi
Qizil interfeys yangi logo ranglariga mos, yagona premium uslubda qayta ishlanadi.

**Admin:** odatiy holda ilova ishi. Admin panelni to‘liq bo‘yash alohida kelishuv.

### T-04. Admin panelda kirish vaqti
Admin har bir foydalanuvchining ilovaga kirgan sanasi va oxirgi kirgan vaqtini ko‘radi.

- `first_login_at` — birinchi kirish (eski userlarda `created_at` yozilgan)
- `last_seen_at` — oxirgi faollik, ~5 daqiqa; yangilanishdan keyin kirmaganlarda `null`

**API:** `GET /web/user`, `GET /web/user/:id`  
**Ekran:** `/admin/users`

### T-05. Avtomatik push
Ilovaga 24 soat kirmagan foydalanuvchiga: «Bugun hali dars qilmadingiz. Davom etamizmi?»  
Qaytib kirsa, hisob qaytadan boshlanadi.

**Admin ishi yo‘q.** Backend.

### T-06. Faqat joylangan kontent turi
Modulda faqat admin joylagan bo‘lim ko‘rinadi: video, **audio**, hujjat, test. Bo‘sh bo‘lim va bo‘sh ekran bo‘lmaydi.

**Admin:** `type: "audio"` manba. Fayl: `POST /web/file-upload-s3`  
**Ilova:** bo‘sh tabni yashirish.

### T-07. Ilova ichidagi test
Testlar endi PDF emas: foydalanuvchi mavzuni o‘rgangach, testni ilovaning o‘zida ishlaydi.

**Admin ishi yo‘q** (qo‘shish T-08). Eski `sources` dagi `type: "test"` (PDF) bazada qoladi, ilovada ko‘rinmaydi.

### T-08. Admin panelda test qo‘shish
Admin savol va variantlar qo‘shadi, to‘g‘ri javobni belgilaydi. Savol va variantlar soni cheklanmaydi, vaqt ixtiyoriy.

**Qoidalar:**
- Kamida 2 variant, aniq 1 to‘g‘ri javob
- `time_limit_sec` ixtiyoriy; `null` = cheklanmagan
- Excel import: `GET /web/test/import-template`, `POST /web/test/:id/import`

**Ekran:** dars → Testlar → test detail  
**API:** `TIBMENTOR_ADMIN_API.md` §2

### T-09. Test ishlash jarayoni
Variant tanlangan zahoti to‘g‘ri javob yashil, xato qizil.

**Admin ishi yo‘q.** Ilova / user web.

### T-10. Test yakuni
Natija foizda. Ikki tugma: «Keyingi mavzuga o‘tish», «Testni qayta ishlash».

**Admin ishi yo‘q.** Ilova / user web.

### T-11. Tariflarni olib tashlash
1, 3, 6, 12 oylik alohida tariflar olib tashlanadi, o‘rniga bitta oylik Premium.

Eski tariflar bazadan o‘chirilmaydi: oldin sotib olganlar muddati tugaguncha ishlatadi. Yangi sotuv faqat Premium.

**Admin:** `/admin/premium` — `price`, `duration_months`. `price = 0` bo‘lsa sotib bo‘lmaydi.

### T-12. Premium tizimi
Ilovada PREMIUM tugmasi. Foydalanuvchi har oy Click orqali to‘laydi, barcha kurslar ochiladi.

**Admin:** narx sozlash (T-11). Buyurtmada `order_type: premium` — jadvalda «Premium».  
**Click UI:** ilova / user web.

**API:** `GET/PUT /web/premium/settings`

### T-13. Home bo‘limlari
Bo‘limlar kichik ikonkalar bilan vertikal ro‘yxatda, pastga suriladi. Gorizontal katta ikonkalar yo‘q.

**Admin ishi yo‘q.**

---

## Keyin qo‘shilgan 4 ta talab

### T-14. Reyting
Reyting yangi dizaynga o‘tadi. Test natijalari bo‘yicha alohida reyting. Foydalanuvchi o‘z o‘rnini doim ko‘radi.

**Admin ishi yo‘q** (mavjud `/admin/users/rating` boshqa narsa). Asosan ilova.

### T-15. Profil
Profil yangi dizayn. Premium holati, test natijalari tarixi, ustozlar uchun «Ustoz» belgisi.

**Admin:** user detail da `is_premium`, `premium_until`, `is_ustoz`. Profil UI — ilova.

### T-16. Ustoz unvoni
Admin kontent yaratgan foydalanuvchiga «Ustoz» beradi. Berilishi bilan barcha kurslar doimiy ochiladi.

`false` — unvon olinadi. Bu `teachers` (o‘qituvchilar) dan alohida: ustoz oddiy ilova foydalanuvchisi.

**API:** `PUT /web/user/:id/ustoz` `{ "is_ustoz": true }`  
**Ekran:** `/admin/users`

### T-17. Xabarnomani admin yuboradi
Kurs, modul, dars, manba, fan yoki banner qo‘shilganda/o‘zgarganda avtomatik push ketmaydi. Yangilash tugagach admin bitta xabarnoma yozib yuboradi: `POST /web/notification`.

T-05 eslatmasi avtomatik, admin aralashmaydi.

**Ekran:** `/admin/notifications`

---

## Ish tartibi (admin)

1. T-08 testlar — dars sahifasida tekshirish, Excel import  
2. T-04 / T-16 user jadvali va Ustoz switch  
3. T-11 / T-12 premium sozlama va buyurtmalar  
4. T-06 audio manba  
5. T-17 xabarnoma eslatmasi  
6. T-01 / T-02 nom va logo (qolgan)

Lokal API: `.env` dagi `NEXT_PUBLIC_API_URL` (dev). Server deploy: prod URL.
