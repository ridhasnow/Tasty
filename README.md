# Tasty Dalloul

واجهة كتالوغ لمحل حلويات وكراب بـ React وFirebase.

## إعداد Render

أضف متغيرات Firebase من Firebase Web App:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_ADMIN_PASSWORD`

ابنِ الموقع بنشر متغيرات البيئة، وبعدها افتح `/admin` واستخدم قيمة `VITE_ADMIN_PASSWORD`.

## Firebase

فعّل Cloud Firestore وانشر `firestore.rules`. فعّل Firebase Storage وانشر `storage.rules` إذا تحب رفع صور من لوحة الإدارة.

الحماية الحالية بالواجهة فقط؛ لا تستعملها لحفظ معلومات حساسة أو خاصة.

## تشغيل محلي

```bash
npm install
npm run dev
```
