# مدرستي (Madrasati) — منصة دروس الدعم عن بعد في الجزائر

منصة جزائرية مينيماليست تربط التلاميذ وأولياء الأمور بالأساتذة الموثقين في جميع المواد الـ 19 للمقرر الدراسي الجزائري، باللغات الثلاث (العربية RTL، الفرنسية، والإنجليزية)، مع حماية أمنية وخصوصية للمستفيدين.

## التشغيل المحلي الآمن
```powershell
python server.py
```
ثم افتح `http://localhost:8765`.

### حساب صاحب الموقع (Owner / Admin) التجريبي
- **البريد**: `admin@gmail.com`
- **كلمة المرور**: `Admin@2026!`
*(يُنصح بتغيير كلمة المرور فورًا قبل الإطلاق العام).*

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
