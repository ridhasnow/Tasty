# Tasty Dalloul

واجهة كتالوغ حلويات وكراب تونسية باستخدام React وFirebase.

## تشغيل محلي

```bash
npm install
npm run dev
```

- الموقع: `http://localhost:5173/`
- لوحة الإدارة التجريبية: `http://localhost:5173/admin`
- أنشئ `.env` بالاعتماد على `.env.example`.

من غير Firebase، الموقع يستخدم بيانات تجريبية محفوظة في المتصفح. للإعدادات، ضع Firebase Web Config في متغيرات البيئة، ثم أعد تشغيل التطبيق.

## النشر على Render

اربط GitHub repository في Render كـ **Static Site**. ملف `render.yaml` يضبط أمر البناء ومجلد النشر وإعادة توجيه المسارات. أضف متغيرات Firebase في إعدادات Render عند استعمال Firebase.

## تنبيه أمان مهم قبل الإطلاق

هذا إصدار واجهة تجريبية، موش جاهز لتخزين معلومات الحرفاء الحقيقية. كلمة مرور `VITE_ADMIN_PASSWORD` تدخل في ملفات JavaScript العامة ويمكن كشفها؛ هي مجرد قفل للواجهة وليست حماية. قبل استعماله فعلياً، يلزم إضافة Firebase Authentication للإدارة، وقواعد Firestore وStorage تمنع القراءة والكتابة غير المصرّح بها. لا تفعّل Firebase ببيانات حقيقية قبل تأمين هذه الصلاحيات.
