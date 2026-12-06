# Premium ko'rinishi: alohida route

Premiumga oid matnlar va modul tanlash ekrani **hamma foydalanuvchiga ham
ko'rsatilmaydi**. Qaror serverda qabul qilinadi, ilova faqat natijani oladi.

---

## Nega serverda

Shart ikkita ma'lumotga tayanadi va ikkalasi ham faqat serverda bor:

- **hozirgi so'rov IP'si** qaysi davlatdan
- **oxirgi 3 ta kirish** qaysi davlatlardan bo'lgani

Ilova o'zi IP'ni aniqlasa, foydalanuvchi VPN bilan yoki so'rovni o'zgartirib
osongina aylanib o'tadi. Shuning uchun ilova hech narsa hisoblamaydi —
`true` yoki `false` oladi va shunga bo'ysunadi.

---

## Endpoint

```http
GET /mobile/premium/visibility
Authorization: Bearer <access_token>
```

**200 OK**

```json
{
  "show_premium": true,
  "country": "UZ",
  "reason": "ok"
}
```

| Maydon | Tavsif |
|--------|--------|
| `show_premium` | Asosiy natija. Ilova shunga qarab premium UI'ni ko'rsatadi yoki yashiradi. |
| `country` | Hozirgi so'rov IP'sidagi davlat kodi (ISO-3166 alpha-2). Faqat log va qo'llab-quvvatlash uchun. |
| `reason` | Nega `false` bo'lgani. Ilova ko'rsatmaydi, lekin xatoliklarni topishda yordam beradi. |

### `reason` qiymatlari

| Qiymat | Ma'nosi |
|--------|---------|
| `ok` | Ko'rsatiladi |
| `foreign_ip` | Hozirgi kirish O'zbekistondan emas |
| `recent_foreign_login` | Oxirgi 3 ta kirish ichida chet el bor |
| `insufficient_history` | Kirishlar soni 3 tadan kam (pastdagi savolga qarang) |

---

## Server mantiqi

```
country = geoip(request_ip)
last3   = oxirgi 3 ta kirishning davlatlari

show_premium = (country == "UZ") AND (last3 ning hammasi "UZ")
```

### Hal qilinishi kerak: yangi foydalanuvchi

Yangi ro'yxatdan o'tgan odamda kirishlar tarixi **3 tadan kam**. Agar qoida
qat'iy "oxirgi 3 tasi ham UZ" bo'lsa, **yangi haqiqiy foydalanuvchi hech qachon
premium sotib ololmaydi** — bu daromadni yo'qotadi.

Ikki yechim:

1. **Bor bo'lganini tekshirish** — 1 ta kirish bo'lsa shuni, 2 ta bo'lsa
   ikkisini. Hammasi UZ bo'lsa — ko'rsatiladi. *(Tavsiya qilaman.)*
2. **3 tagacha kutish** — yangi foydalanuvchi 3 marta kirmaguncha premium
   ko'rinmaydi.

Qaysi birini tanlaysiz?

### Kirish nima hisoblanadi

"Kirish" deganda nima tushuniladi — aniqlashtirish kerak:

- faqat `otp/confirm` (yangi sessiya ochilishi), yoki
- har bir `refresh` ham, yoki
- har qanday autentifikatsiyalangan so'rov

Men **birinchisini** tavsiya qilaman: sessiya ochilishi. Aks holda bir kun
chet elda internetga ulangan odam darhol "chet elliklar" ro'yxatiga tushadi.

---

## Ilova nima qiladi

- Ilova ishga tushganda va fonga chiqib qaytganda bir marta chaqiradi.
- Natijani qurilmada saqlaydi.
- **So'rov muvaffaqiyatsiz bo'lsa** — saqlangan oxirgi qiymatni ishlatadi.
  Saqlangani bo'lmasa — **ko'rsatmaydi** (ehtiyot tomoni).
- `show_premium: false` bo'lsa quyidagilar yashiriladi:
  - Premium ekraniga olib boradigan barcha tugmalar
  - Kurs sahifasidagi "♛ Premiumini olish"
  - Profildagi premium bloki
  - `target.type: "premium"` bo'lgan bannerlar

Kurs va darslar **o'z holicha qoladi** — faqat sotib olish taklifi yashiriladi.

---

## ⚠️ App Store xavfi

Buni qurishdan oldin bilib qo'ying: Apple ilovani odatda **AQSh'dan** tekshiradi,
ya'ni retsenzent `show_premium: false` oladi va premiumni umuman ko'rmaydi.

Apple qoidasi **2.3.1** aynan shuni taqiqlaydi:

> "Don't include any hidden or undocumented features in your app; your app's
> features should be clear to end users and App Review."

Aniqlansa — ilova olib tashlanishi yoki developer akkaunti bloklanishi mumkin.

**Qanday himoyalanish mumkin:** agar sabab texnik bo'lsa (Click to'lov tizimi
faqat O'zbekistonda ishlaydi, chet eldan to'lov amalga oshmaydi), buni
**App Review Notes'da ochiq yozing** va retsenzentga O'zbekiston IP'si bilan
sinash uchun yo'riqnoma bering. Ochiq aytilgan cheklov "yashirin funksiya"
hisoblanmaydi.

Bu qaror sizniki — men faqat xavfni ko'rsatdim.

---

## Nega `/app-route` ga qo'shilmadi

Mavjud `GET /mobile/app-route` konfiguratsiyasi **keshlanadi va hamma uchun
bir xil**. Bu esa **har bir foydalanuvchi uchun alohida** hisoblanadi va
IP'ga bog'liq, ya'ni keshlanmasligi kerak. Shuning uchun alohida route.

---

## Tekshirish

```bash
curl https://dev.imedteam.uz/mobile/premium/visibility \
  -H "Authorization: Bearer <token>"
```

Chet el IP'si bilan `show_premium: false` va tegishli `reason` qaytishi kerak.
