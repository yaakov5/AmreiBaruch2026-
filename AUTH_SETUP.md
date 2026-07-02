# הגדרת התחברות (Google + אימייל/סיסמה)

המערכת משתמשת ב-Supabase Auth. התחברות עם אימייל/סיסמה עובדת מיד. התחברות
עם Google דורשת הגדרה חד-פעמית (למטה). בכל מקרה, רק כתובות אימייל מאושרות
יכולות להיכנס (ALLOWED_EMAILS).

## 1. רשימת המורשים (ALLOWED_EMAILS)

בפרויקט השרת ב-Vercel (amrei-baruch-api) → Settings → Environment Variables →
המשתנה `ALLOWED_EMAILS`. ערך = כתובות מופרדות בפסיק, למשל:

```
yakov@gmail.com,gabbai@gmail.com,treasurer@gmail.com
```

רק כתובות אלו יוכלו להיכנס (בין אם דרך Google ובין אם דרך אימייל/סיסמה).
לאחר שינוי הערך צריך Redeploy לשרת.

## 2. משתני סביבה של האתר (Frontend)

בפרויקט האתר ב-Vercel (amreibaruch) → Settings → Environment Variables:

```
VITE_API_BASE_URL   = https://amrei-baruch-api.vercel.app
VITE_SUPABASE_URL   = https://ggobbeeaeryxeyarabom.supabase.co
VITE_SUPABASE_ANON_KEY = <anon public key מ-Supabase: Project Settings > API>
```

## 3. הגדרת "התחברות עם Google"

### א. Google Cloud Console
1. https://console.cloud.google.com → צור/בחר פרויקט.
2. "APIs & Services" → "OAuth consent screen" → External → מלא שם אפליקציה,
   אימייל תמיכה, שמור. (אפשר להשאיר במצב Testing ולהוסיף את המשתמשים
   המורשים כ-Test users, או ללחוץ Publish.)
3. "APIs & Services" → "Credentials" → Create Credentials → OAuth client ID →
   Application type: **Web application**.
4. תחת **Authorized redirect URIs** הוסף בדיוק:
   ```
   https://ggobbeeaeryxeyarabom.supabase.co/auth/v1/callback
   ```
5. שמור. העתק את **Client ID** ו-**Client secret**.

### ב. Supabase
1. בפרויקט Supabase → Authentication → Providers → **Google** → Enable.
2. הדבק את ה-Client ID וה-Client secret מהשלב הקודם. שמור.
3. Authentication → URL Configuration:
   - **Site URL**: כתובת האתר, למשל `https://amreibaruch.vercel.app`
   - **Redirect URLs**: הוסף את אותה כתובת (וגם `http://localhost:5173`
     לפיתוח מקומי).

לאחר מכן כפתור "התחברות עם Google" יעבוד. משתמש שאינו ברשימת ALLOWED_EMAILS
יראה הודעה שאין לו הרשאה.

## הוספת/הסרת משתמשים בעתיד
פשוט עדכן את `ALLOWED_EMAILS` בפרויקט השרת ב-Vercel ובצע Redeploy. אין צורך
ליצור סיסמאות — מי שנכנס עם Google לא צריך סיסמה כלל.
