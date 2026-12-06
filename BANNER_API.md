# Banner: mobil ilova uchun kerakli API

TibMentor prototipidagi bosh sahifa banneri hozirgi API bilan mos emas.
Bu hujjat farqni va kerakli shartnomani belgilaydi.

- Endpoint: `GET /mobile/banner`
- Baza manzil: `https://<host>/mobile`

---

## Muammo: matn rasm ichida

Hozir backend banner uchun tayyor rasm beradi, matn shu rasmga chizilgan:

```json
{
  "id": "...",
  "title": "LOR-OTOLOGIYA KURSIGA QABUL BOSHLANDI",
  "description": "...",
  "image_url": "https://.../banner_lor.jpg",
  "link_url": "https://t.me/...",
  "order_num": 1
}
```

Ilova esa `title` va `description` ni **umuman ko'rsatmaydi** — faqat
`image_url` ni to'liq kenglikda chizadi. Ya'ni matn rasmga "qotirilgan".

Bu to'rt narsani buzadi:

| Muammo | Nega |
|--------|------|
| **Tarjima qilib bo'lmaydi** | `Accept-Language: ru` kelganda ham o'zbekcha rasm chiqadi. Har til uchun alohida rasm chizish kerak. |
| **Matn xira** | Rasm 2x/3x ekranlarda cho'ziladi; native matn esa doim aniq. |
| **Tungi rejimga moslashmaydi** | Oq fonli rasm qorong'i temada ajralib turadi. |
| **Ekran o'quvchi o'qiy olmaydi** | Ko'zi ojiz foydalanuvchi uchun banner — bo'sh rasm. |

Prototipda matn **native chiziladi**, rasm faqat o'ng tomondagi bezak.

---

## Prototipdagi tuzilma

Prototip manbasidagi banner (aynan):

```js
['bio',                                        // kalit
 'Yangi mavzular',                             // ustki kichik yozuv
 'Biokimyo: fermentlar va metabolizm',         // sarlavha
 '20 ta mavzu →',                              // tugma matni
 'linear-gradient(120deg,#0B1D4F,#1E56D6 60%,#31D0FC)',  // fon
 'mol']                                        // bezak
```

Uchala banner:

| Kalit | Ustki yozuv | Sarlavha | Tugma | Qayerga olib boradi |
|-------|-------------|----------|-------|---------------------|
| `bio` | Yangi mavzular | Biokimyo: fermentlar va metabolizm | 20 ta mavzu → | Kurs |
| `pay` | 3 kun bepul | Premium: barcha modullar bitta obunada | Sinab ko'rish → | Premium ekrani |
| `ekg` | Klinik fanlar | EKG kursi: Ulug'bek Zaylobiddinov bilan | Boshlash → | Kurs |

E'tibor bering: **uchtasi ham ilova ichiga** olib boradi, tashqi havolaga emas.

---

## Kerakli javob

```http
GET /mobile/banner
Accept-Language: uz
```

```json
{
  "data": [
    {
      "id": "uuid",
      "label": "Yangi mavzular",
      "title": "Biokimyo: fermentlar va metabolizm",
      "cta_text": "20 ta mavzu",

      "background": {
        "type": "gradient",
        "colors": ["#0B1D4F", "#1E56D6", "#31D0FC"],
        "angle": 120
      },
      "artwork_url": "https://.../mol.png",

      "target": {
        "type": "course",
        "id": "course-uuid"
      },

      "order_num": 1
    }
  ]
}
```

### Maydonlar

| Maydon | Tavsif |
|--------|--------|
| `label` | Ustki kichik yozuv. Bo'sh bo'lishi mumkin. |
| `title` | Asosiy sarlavha. 2–3 qatorga sig'adigan uzunlik. |
| `cta_text` | Tugma matni. **Strelkasiz** — `→` ni ilova o'zi qo'shadi. |
| `background` | Pastda tushuntirilgan. |
| `artwork_url` | O'ng tomondagi bezak. **Shaffof fonli PNG/SVG**. Bo'sh bo'lsa, ilova faqat gradientni chizadi. |
| `target` | Bosilganda qayerga o'tish. Pastda. |
| `order_num` | Tartib. |

### `background`

Ikki xil bo'lishi mumkin:

```json
{ "type": "gradient", "colors": ["#0B1D4F", "#1E56D6", "#31D0FC"], "angle": 120 }
```

```json
{ "type": "image", "image_url": "https://.../bg.jpg" }
```

`gradient` afzal: fayl yuklanmaydi, har qanday ekranda aniq, matn ustida
kontrast kafolatlangan. 2 yoki 3 rang bo'lishi mumkin.

### `target` — bosilganda nima ochiladi

Hozirgi `link_url` faqat tashqi havolani qoplaydi — foydalanuvchi ilovadan
chiqib ketadi. Prototipdagi uchala banner ham **ilova ichiga** olib boradi,
shuning uchun tur bo'yicha ajratilgan `target` kerak.

Backend faqat ilovada **mavjud** ekranlarni ko'rsata oladi. To'liq ro'yxat:

#### Aniq obyektni ochadiganlar — `id` majburiy

| `type` | `id` nima | Qaysi ekran ochiladi |
|--------|-----------|----------------------|
| `course` | `course_id` | Kurs sahifasi (modullar va darslar ro'yxati) |
| `lesson` | `lesson_id` | Dars sahifasi (video / konspekt / test) |
| `subject` | `subject_id` | Fan ichidagi kurslar ro'yxati |

```json
{ "type": "course", "id": "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90" }
{ "type": "lesson", "id": "be1476b2-62c1-4e8a-9c21-7d4e5f6a8b90" }
```

#### Ilova ichidagi sahifalar — `page` kaliti bo'yicha

| `page` | Ekran |
|--------|-------|
| `home` | Bosh sahifa |
| `my_courses` | Kurslarim |
| `rating` | Reyting |
| `subjects` | Barcha fanlar |
| `free_courses` | Bepul kurslar |
| `notifications` | Bildirishnomalar |
| `profile` | Profil |

```json
{ "type": "page", "page": "free_courses" }
```

Yangi ekran qo'shilganda shu ro'yxatga kalit qo'shiladi — `type` lar soni
o'zgarmaydi.

#### Premium

```json
{ "type": "premium", "id": "subject-uuid" }
```

`id` **ixtiyoriy**: berilsa, Premium ekrani o'sha fan kartochkasi tanlangan
holda ochiladi; berilmasa — ro'yxat boshidan.

#### Tashqi havola

```json
{ "type": "url", "url": "https://t.me/imedteam" }
```

Brauzerda yoki tegishli ilovada ochiladi. Hozirgi `link_url` ning o'rnini
bosadi.

#### Bosilmaydigan

```json
{ "type": "none" }
```

Faqat e'lon uchun — bosilmaydi, tugma matni (`cta_text`) ham ko'rsatilmaydi.

---

### Muhim qoidalar

**Noma'lum `type` yoki `page` kelsa** ilova bannerni bosilmaydigan qilib
ko'rsatadi. Shu tufayli backend yangi tur qo'shsa, Store'dagi eski
versiyalar buzilmaydi — faqat o'sha banner bosilmaydi.

**Obyekt o'chirilgan bo'lsa** (kurs yoki dars `404` qaytarsa) ilova
"Topilmadi" xabarini ko'rsatadi va bosh sahifada qoladi. Shuning uchun
banner o'chirilgan kursga ishora qilib qolmasligi uchun server tekshirsa
yaxshi.

**Yopiq darsga ishora qilsa** (`403 no access`) ilova Premium ekranini
ochadi — bu allaqachon shunday ishlaydi.

**`test` turi hozircha yo'q.** Testni ochish uchun dars konteksti kerak
(test dars ichida yashaydi), shuning uchun test ustiga olib boradigan banner
`lesson` turini ishlatsin — foydalanuvchi dars sahifasidagi "Test" bo'limidan
kiradi.

---

### Push bildirishnomalari bilan bir xil shakl

Push'larda ham `data.type` bor (`payment_success`, `admin_notification`...).
Agar push ham shu `target` shaklini ishlatsa, ilovada **bitta** navigatsiya
kodi bo'ladi:

```json
{ "type": "course", "id": "..." }
```

Hozir push'da `course_id` alohida maydon sifatida kelyapti. Bu majburiy emas,
lekin keyinchalik ikkita turli mantiqni saqlashdan qutqaradi.

---

## Faollik muddati

Bannerlar odatda kampaniya uchun. Hozir API'da muddat yo'q — admin qo'lda
o'chirishi kerak.

```json
{
  "is_active": true,
  "starts_at": "2026-12-01T00:00:00+05:00",
  "ends_at": "2026-12-31T23:59:59+05:00"
}
```

Server **faqat faol bannerlarni** qaytarsa yaxshi — ilova filtrlashi shart
emas. `starts_at` / `ends_at` `null` bo'lishi mumkin (muddatsiz).

---

## Ko'p tillilik

`label`, `title`, `cta_text` — `Accept-Language` bo'yicha tarjima qilinsin
(`uz`, `ru`, `en`). Boshqa endpointlar allaqachon shunday ishlaydi.

Rasm ichidagi matnda bu imkonsiz — asosiy sabab shu.

---

## Alohida masala: "Ilova yangilandi" kartasi

Prototipda banner karuselidan **yuqorida** yana bir blok bor:

> ✨ **Ilova yangilandi**
> Yangi dizayn va SMS, Google yoki Apple orqali tez kirish &nbsp;&nbsp; ✕

Bu banner emas — bu **bir martalik e'lon**: foydalanuvchi ✕ bosib yopadi va
u qaytib chiqmaydi.

Buni banner ro'yxatiga qo'shmaslikni tavsiya qilaman, chunki:

- yopilgani **har bir foydalanuvchi uchun alohida** eslab qolinishi kerak
- banner aylanadi, e'lon esa bitta va tepada turadi

Ikki yo'l:

1. **Ilova tomonida** — matn ilovaga qattiq yoziladi, yopilgani
   `SharedPreferences` da versiya raqami bilan saqlanadi. Backend kerak emas,
   lekin matnni o'zgartirish uchun yangi reliz kerak.
2. **Alohida endpoint** — `GET /mobile/announcement` + `POST /mobile/announcement/:id/dismiss`.
   Moslashuvchan, lekin ko'proq ish.

Agar e'lon kamdan-kam o'zgarsa, 1-variant yetarli. Qaysi birini tanlashni
ayting — ilova tomonini shunga qarab yozaman.

---

## Ilovaga ta'siri

Shartnoma tasdiqlangach men quyidagilarni o'zgartiraman:

- `BannerModel` — yangi maydonlar (`label`, `cta_text`, `background`, `target`)
- `new_banner_carousel.dart` — rasm o'rniga gradient + native matn + bezak
- Bosilganda `launchUrl` o'rniga `target.type` bo'yicha ilova ichida navigatsiya

Hozirgi `title` / `description` / `image_url` / `link_url` maydonlari eski
ilova versiyalari uchun qoldirilsa, hech narsa buzilmaydi.

---

## Ochiq savollar

1. **Bezak rasmlari (`artwork_url`) kim tayyorlaydi?** Prototipda ular SVG
   chizmalar (molekula, sovg'a, EKG to'lqini). Agar dizayner tayyorlamasa,
   ilova ichida kichik to'plam qilib, backend `artwork_key` (`mol`, `gift`,
   `ecg`) yuborishi mumkin — lekin u holda yangi bezak qo'shish uchun reliz kerak.

2. **Gradient ranglarini admin tanlaydimi?** Agar yo'q bo'lsa, backend
   `target.type` ga qarab avtomatik rang bersa ham bo'ladi (kurs — ko'k,
   premium — binafsha).
