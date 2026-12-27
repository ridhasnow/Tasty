# Tasty Dalloul

واجهة كتالوغ حلويات تونسية بـ React وFirebase. الحريف يعمل حساب برقم الهاتف فقط؛ ما فماش كلمة سر ولا SMS. الرقم موش متحقق من ملكيته: أي شخص يعرف الرقم ينجم يفتح الحساب المرتبط بيه.

## إعداد Firebase قبل النشر

1. في Firebase Authentication فعّل **Email/Password** للإدارة فقط، وأنشئ حساب الإدارة بالبريد اللي تملكه.
2. انسخ البريد نفسه مكان `REPLACE_WITH_ADMIN_EMAIL` في `firestore.rules` و`storage.rules`.
3. انشر القواعد من Firebase Console: **Firestore → Rules** انسخ محتوى `firestore.rules` واضغط **Publish**. في **Storage → Rules** انشر `storage.rules` بعد تفعيل Storage إذا تحب ترفع صور المنتجات.
4. في Render → **Environment** أضف متغيرات Firebase من Web Config:
   `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
5. أضف `VITE_ADMIN_EMAIL` بنفس بريد الإدارة، ثم اعمل Deploy جديد.
6. افتح `/admin` وسجّل بالبريد وكلمة سر حساب الإدارة. أول دخول يبعث رسالة تأكيد للبريد؛ أكّدها وعاود الدخول. بعد الدخول الأوّل، الكاتالوغ والموصلين التجريبيين يتسجّلوا في Firestore.

`firebase.json` موجود للنشر بالقواعد عبر Firebase CLI، أو انشر الملفات يدويًا من Console حسب الخطوة 3. لا تنشر القواعد قبل استبدال البريد التجريبي.

## صلاحيات البيانات

- الزوار يقرؤوا الكاتالوغ والموصلين.
- الزائر ينجم ينشئ حساب، ويبحث على حساب واحد بمعرفة رقم الهاتف؛ ما ينجمش يطلب قائمة الحرفاء أو يعدّل نقاط الولاء.
- قراءة قائمة الحرفاء، تعديلها، إدارة المنتجات والموصلين ورفع الصور تتطلب بريد الإدارة الموثّق.

بما إن الدخول للحريف بالهاتف فقط ومن غير إثبات ملكيته، اعتبر معلومات الحساب غير خاصة ولا تخزّن معلومات حساسة. ما تحطّش كلمة سر الإدارة في `VITE_` أو في كود الواجهة.

## تشغيل محلي

```bash
npm install
npm run dev
```

انسخ `.env.example` إلى `.env` وعمّر الإعدادات. من غير Firebase، التطبيق يشتغل ببيانات محلية تجريبية فقط.
