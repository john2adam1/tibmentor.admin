# Auth: mobil ilova uchun kerakli API

TibMentor redizaynidan keyin kirish **faqat telefon raqam + SMS kod** orqali.
Bu hujjat backenddan nima kerakligini belgilaydi.

- Baza manzil: `https://<host>/mobile`
- Barcha javoblar JSON.
- Xatolar `{"message": "..."}` ko'rinishida.

---

## Qisqacha: nima o'zgarishi kerak

| # | O'zgarish | Zarurat |
|---|-----------|---------|
| 1 | `otp/send` va `otp/confirm` `type: "sms"` ni qabul qilsin | **Majburiy** — ilova shusiz umuman ishlamaydi |
| 2 | `otp/confirm` javobiga `is_new_user` qo'shilsin | Kuchli tavsiya — har kirishda bitta ortiqcha so'rovni yo'q qiladi |
| 3 | `otp/send` javobiga `resend_after_sec` qo'shilsin | Tavsiya — taymer ikki tomonda bir xil bo'ladi |

Yangi endpoint yozish **shart emas**: `/auth/user/otp/send`, `/auth/user/otp/confirm`
va `/auth/user/refresh` allaqachon mavjud.

### Hozirgi to'siq

```
POST /mobile/auth/user/otp/send
{ "identifier": "+998901234567", "type": "sms" }

→ 400 { "message": "invalid type, must be 'email' or 'telegram'" }
```

Bu `dev.imedteam.uz` da tekshirildi. Prodda ham shunday.

---

## 1. Kod yuborish

```http
POST /mobile/auth/user/otp/send
Content-Type: application/json

{
  "identifier": "+998901234567",
  "type": "sms"
}
```

**200 OK**

```json
{
  "message": "code sent",
  "resend_after_sec": 60,
  "expires_in_sec": 120
}
```

| Maydon | Nima uchun |
|--------|-----------|
| `resend_after_sec` | "Qayta yuborish: 0:59" taymeri shundan quriladi. Kelmasa ilova 60 ni ishlatadi. |
| `expires_in_sec` | Kod muddati. Ixtiyoriy, hozircha ilova ko'rsatmaydi. |

**Xatolar**

| Kod | `message` | Qachon |
|-----|-----------|--------|
| 400 | `invalid phone number` | Raqam E.164 formatida emas |
| 429 | `too many requests` | Cooldown tugamagan — qayta yuborish erta |
| 429 | `daily limit reached` | Sutkalik SMS limiti tugagan |

---

## 2. Kodni tasdiqlash

```http
POST /mobile/auth/user/otp/confirm
Content-Type: application/json

{
  "confirmation_code": "482193",
  "identifier": "+998901234567",
  "type": "sms"
}
```

**200 OK**

```json
{
  "access_token": "...",
  "refresh_token": "...",
  "is_new_user": true
}
```

### `is_new_user` nega kerak

Prototipda kirishdan keyin **"Keling, tanishamiz"** (Ism / Familiya) ekrani bor,
lekin u faqat **birinchi marta** chiqishi kerak.

Hozir ilova buni bilish uchun `GET /mobile/user/get/profile` ni chaqirib
`name` bo'shligini tekshiradi — ya'ni **har bir kirishda ortiqcha so'rov** va
kirish sekinroq. `is_new_user` kelsa, bu yo'qoladi.

`false` bo'lsa — to'g'ridan-to'g'ri bosh sahifa.

**Xatolar**

| Kod | `message` | Qachon |
|-----|-----------|--------|
| 400 | `invalid code` | Kod noto'g'ri |
| 400 | `code expired` | Muddati tugagan |
| 429 | `too many attempts` | 3–5 marta xato kiritilgan; kod bekor qilinsin, yangisini so'rash kerak |

---

## 3. Token yangilash — o'zgarishsiz

```http
POST /mobile/auth/user/refresh
{ "refresh_token": "..." }

→ { "access_token": "...", "refresh_token": "..." }
```

Ishlab turibdi, tegish shart emas. Ilovada `UnauthorizedInterceptor` har `401`
da shuni chaqiradi; muvaffaqiyatsiz bo'lsa foydalanuvchi kirish ekraniga
qaytariladi.

---

## 4. Ism saqlash — o'zgarishsiz

"Keling, tanishamiz" ekrani mavjud endpointga yuboradi:

```http
PUT /mobile/user/update/profile
Content-Type: multipart/form-data

name=Madina Rahimova
```

Backendda alohida familiya maydoni yo'q, shuning uchun ilova "Ism" va
"Familiya" ni bitta `name` ga birlashtiradi.

Agar ikkalasi alohida kerak bo'lsa (masalan saralash yoki rasmiy hujjatlar
uchun) — `first_name` / `last_name` qo'shilishi kerak. Bu profil modelini
o'zgartiradi, shuning uchun alohida qaror.

---

## 5. `id` va `role` — kerak emas

Hozirgi `otp/confirm` javobi `id` va `role` ni ham qaytaradi. Ilova ularni
`SharedPreferences` ga yozadi, lekin **hech qayerda o'qimaydi**:

- `TokenStorage.getUserId()` — e'lon qilingan, chaqirilmaydi
- `TokenStorage.getUserRole()` — chaqirilmaydi
- `AuthSuccessState.userId` / `.role` — to'ldiriladi, o'qilmaydi

Ustiga-ustak, ikkalasi **JWT ichida allaqachon bor**:

```json
{ "exp": ..., "role": "user", "session_id": "...", "user_id": "..." }
```

Foydalanuvchi haqidagi ma'lumot kerak bo'lganda ilova `GET /mobile/user/get/profile`
ni chaqiradi — u yerda `is_ustoz`, `is_premium`, `packages` kabi haqiqatan
kerakli maydonlar bor.

**Xulosa:** yangi javobga ularni qo'shish shart emas. Eski ilova versiyalari
buzilmasligi uchun qoldirilsa ham zarari yo'q.

---

## Kelishuvlar

| Narsa | Qiymat |
|-------|--------|
| `identifier` formati | Doim E.164: `+998901234567`. Bo'shliq, qavs, defis yo'q. Ilova shunday yuboradi. |
| Kod uzunligi | **6 raqam**. Ilovadagi maydon 6 katakka mo'ljallangan. |
| Kod muddati | Tavsiya: 2 daqiqa |
| Qayta yuborish oralig'i | Tavsiya: 60 soniya |

### SMS matni

```
TibMentor kodingiz: 482193. Uni hech kimga bermang.
```

**Muhim:** iOS va Android SMS'dan kodni avtomatik to'ldiradi
(`autofillHints: oneTimeCode`). Buning ishlashi uchun matnda **koddan oldin
boshqa son bo'lmasligi** kerak. Masalan "TibMentor 2.0 kodingiz: 482193"
deyilsa, tizim `2` ni kod deb olishi mumkin.

---

## Eski turlar nima bo'ladi

`email` va `telegram` turlari ilovada endi ishlatilmaydi. Lekin **darhol
o'chirmaslikni tavsiya qilaman**: Store'dagi eski versiyalar hali ularga
tayanadi. Yangi versiya yetarlicha tarqalgach olib tashlash mumkin.

---

## Google / Apple

Bu hujjatda yo'q — ular loyiha doirasidan chiqarildi.

Agar keyinroq qaytarilsa, quyidagilar kerak bo'ladi:

- `POST /mobile/auth/user/google` — `{ "id_token": "..." }`, server Google'da tekshiradi
- `POST /mobile/auth/user/apple` — `{ "identity_token": "...", "authorization_code": "..." }`
- Firebase loyihasida Google provayderi yoqilishi (hozir `google-services.json`
  da `oauth_client` bo'sh)
- Apple Developer portalida "Sign in with Apple" capability

---

## Tekshirish uchun

Backend tayyor bo'lgach:

```bash
curl -X POST https://dev.imedteam.uz/mobile/auth/user/otp/send \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"+998901234567","type":"sms"}'
```

Javob `200` bo'lsa va SMS kelsa — ilova tomoni tayyor, qo'shimcha o'zgarish
kerak emas.
