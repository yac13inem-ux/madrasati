# مدرستي (Madrasati) — منصة دروس الدعم عن بعد في الجزائر

منصة جزائرية مينيماليست تربط التلاميذ وأولياء الأمور بالأساتذة الموثقين في جميع المواد الـ 19 للمقرر الدراسي الجزائري، باللغات الثلاث (العربية RTL، الفرنسية، والإنجليزية)، مع حماية أمنية وخصوصية للمستفيدين.

## التشغيل المحلي الآمن
```powershell
python server.py
```
ثم افتح `http://localhost:8765`.

### حساب الأدمن (Owner / Admin)
لا توجد بيانات أدمن افتراضية في الكود. اضبط في متغيرات بيئة الخادم/Vercel فقط:
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH` بصيغة scrypt `salt$hash` (الأفضل)، أو `ADMIN_PASSWORD` كسرّ خادمي مؤقت أثناء الترحيل
- `SESSION_SECRET` بقيمة عشوائية طويلة

لا تضع أيّاً منها في GitHub أو الواجهة. تغيير كلمة مرور الأدمن يتم بتدوير متغير البيئة ثم إعادة النشر.

## الرفع على GitHub ثم Vercel ثم ربط النطاق (Domain)
1. **إنشاء مستودع على GitHub** ورفع الملفات:
   ```powershell
   git init
   git add .
   git commit -m "Initial Madrasati platform"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/madrasati.git
   git push -u origin main
   ```
2. **النشر على Vercel للتجربة**:
   - ادخل إلى [vercel.com](https://vercel.com) → **Add New Project** → اختر مستودع `madrasati` من GitHub → اضغط **Deploy**.
   - ملف `vercel.json` يضبط ترويسات الحماية تلقائيًا للواجهة الثابتة.
   - *ملاحظة تقنية*: عند الانتقال من التجربة إلى الإنتاج الفعلي، اربط الواجهة بقاعدة بيانات سحابية (مثل Supabase / Vercel Postgres) أو استضف `server.py` على خادم دائم لأن استضافة Vercel الثابتة لا تحفظ ملف `madrasati.db` المحلي.
3. **اعتماد النطاق الخاص (Custom Domain)**:
   - من لوحة المشروع في Vercel → **Settings** → **Domains** → أضف نطاقك (مثل `madrasati.dz` أو `madrasati.com`) واتبع سجلات `DNS` (`A` / `CNAME`) التي يعرضها Vercel.


## Implemented locally (no paid services, 12 Serverless Functions)
- Teacher verification: private ID/diploma document metadata, admin approve/reject/revoke with audit reason; badge only after review.
- One free trial per student/teacher; dated availability calendar with atomic anti-double-booking.
- Post-lesson reviews (completed bookings only), complaints to admin, admin receipts/commissions (10% after teacher free month)/complaint resolution.
- BAC/BEM sections by subject and all 58 wilayas.
- Child protection: guardian name/WhatsApp/consent required for minors at registration and booking; contact details are not public.
- WhatsApp is link-only (`wa.me` reminder links after booking); no WhatsApp API or paid messaging.
