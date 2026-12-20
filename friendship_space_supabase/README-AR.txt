Friendship Space — نسخة Supabase

تم تحويل واجهة المشروع من Firebase إلى Supabase مع الحفاظ على التصميم الحالي.

المحتويات:
- public/index.html: واجهة الموقع.
- public/app.js: تسجيل الدخول والدردشة والألبوم والرسائل والتحديات عبر Supabase.
- supabase-setup.sql: جداول notes و challenges وسياساتها.
- vercel.json: إعدادات نشر ثابتة على Vercel.

قبل النشر:
1) تأكدي أن مخطط Supabase الأساسي والجداول spaces/memberships/messages/photos/invitations/activities وسياسات RLS السابقة موجودة.
2) شغّلي supabase-setup.sql مرة واحدة في Supabase SQL Editor.
3) تأكدي من وجود حسابي البريدين في Authentication > Users ومن وجود عضويتيهما في memberships.
4) من Authentication > URL Configuration أضيفي رابط النشر النهائي إلى Site URL و Redirect URLs عند تفعيله.
5) انشري مجلد المشروع بحيث يكون public هو مجلد الموقع (أو ارفعي محتويات public كموقع static)، ثم اختبري الحسابين.

تنبيه: استخدمي فقط Publishable key في المتصفح. لا تضعي secret/service_role key في أي ملف أو مستودع.
