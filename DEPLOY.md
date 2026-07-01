# העלאת האתר לאינטרנט (חינם) — GitHub + Supabase + Vercel

מדריך צעד-אחר-צעד. כל השירותים בעלי מסלול חינמי. יש לבצע כל שלב לפי הסדר.

חשוב: כרגע לאתר **אין הגנת התחברות משתמשים אישית** — הוספתי הגנת סיסמה
משותפת אחת לכל האתר (ר' שלב 5), כדי שברגע שהאתר יעלה לאינטרנט לא כל אחד
עם הקישור יוכל לראות/לערוך את הנתונים הכספיים. שמרו על הסיסמה בסוד.

---

## שלב 1: יצירת פרויקט Supabase (בסיס הנתונים + אחסון קבצים)

1. היכנסו ל-https://supabase.com והרשמו/היכנסו (חינם).
2. **New project** → בחרו שם (למשל `amrei-baruch`), בחרו סיסמה חזקה ל-DB
   (שמרו אותה בצד!), בחרו אזור קרוב (למשל Europe/Frankfurt), לחצו **Create
   new project**. יקח דקה-שתיים עד שהפרויקט מוכן.
3. בתפריט הצד: **Project Settings → Database**. תחת "Connection string"
   תראו שתי אפשרויות:
   - **Direct connection** (פורט 5432) — נשתמש בזה בתור `DIRECT_URL`.
   - **Connection pooling** במצב **Transaction** (פורט 6543) — נשתמש בזה
     בתור `DATABASE_URL`. ודאו שהכתובת מכילה `?pgbouncer=true` בסוף (אם לא,
     הוסיפו בעצמכם).
   בשני המקרים יש להחליף את `[YOUR-PASSWORD]` בסיסמה שיצרתם בשלב 2.
4. בתפריט הצד: **Project Settings → API**. העתיקו:
   - **Project URL** → זה יהיה `SUPABASE_URL`.
   - **service_role secret** (לא ה-anon key!) → זה יהיה
     `SUPABASE_SERVICE_ROLE_KEY`. **זהו מפתח סודי** — לא לחשוף בצד הלקוח,
     רק בשרת.
5. צרו bucket לאחסון תמונות חשבוניות: **Storage** בתפריט הצד → **New
   bucket** → שם: `invoices` → סמנו **Public bucket** → **Create bucket**.

## שלב 2: הרצת המיגרציה (יצירת הטבלאות ב-DB)

בקובץ [server/.env](server/.env) הדביקו את הערכים שקיבלתם בשלב 1:

```
DATABASE_URL="postgresql://postgres:הסיסמה@...pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:הסיסמה@...supabase.co:5432/postgres"
SUPABASE_URL="https://xxxxx.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="..."
APP_PASSWORD="בחרו סיסמה לכניסה לאתר"
```

לאחר מכן בטרמינל:

```
cd server
npx prisma migrate dev --name init
npm run seed
```

זה יוצר את כל הטבלאות ב-Supabase וטוען את קטגוריות ברירת המחדל. אפשר
לוודא בלשונית **Table Editor** ב-Supabase שהטבלאות נוצרו.

## שלב 3: יצירת ריפו ב-GitHub

1. ב-https://github.com/new צרו ריפו חדש (מומלץ **Private**, כי מדובר
   בנתונים כספיים). אל תסמנו "Add README" (יש לנו כבר קבצים).
2. בטרמינל, מהתיקייה הראשית של הפרויקט:

```
git add -A
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO-NAME.git
git push -u origin main
```

(תתבקשו להתחבר ל-GitHub בדפדפן בפעם הראשונה — זה תקין.)

## שלב 4: פריסת השרת (Backend) ל-Vercel

1. ב-https://vercel.com הרשמו/היכנסו עם חשבון ה-GitHub שלכם.
2. **Add New → Project** → בחרו את הריפו שיצרתם.
3. חשוב: תחת **Root Directory** לחצו Edit ובחרו את התיקייה `server`.
4. תחת **Environment Variables** הוסיפו את כל המשתנים מקובץ
   `server/.env` (DATABASE_URL, DIRECT_URL, SUPABASE_URL,
   SUPABASE_SERVICE_ROLE_KEY, APP_PASSWORD) — בדיוק כמו שהם ב-`.env`.
5. לחצו **Deploy**. בסיום, Vercel ייתן כתובת כמו
   `https://amrei-baruch-server.vercel.app` — **שמרו אותה**, נצטרך אותה
   בשלב הבא.
6. בדיקה מהירה: פתחו בדפדפן `https://<הכתובת-שקיבלתם>/api/categories` —
   אמור להחזיר JSON עם הקטגוריות (או שגיאת 401 אם הגדרתם APP_PASSWORD —
   זה תקין ומעיד שהשרת עובד).

## שלב 5: פריסת האתר (Frontend) ל-Vercel

1. שוב **Add New → Project** באותו חשבון Vercel → אותו ריפו.
2. תחת **Root Directory** בחרו הפעם את התיקייה `client`.
3. תחת **Environment Variables** הוסיפו:
   ```
   VITE_API_BASE_URL=https://amrei-baruch-server.vercel.app
   ```
   (הכתובת מהשלב הקודם, **בלי** לוכסן בסוף).
4. לחצו **Deploy**. בסיום תקבלו כתובת כמו
   `https://amrei-baruch.vercel.app` — זו הכתובת של האתר עצמו, זו שתשתפו
   עם חברי הקהילה.
5. פתחו את הכתובת, הזינו את הסיסמה (`APP_PASSWORD` שהגדרתם), ובדקו שהכל
   עובד: הוספת אדם, הוספת הכנסה, העלאת חשבונית, הדוחות.

## שלב 6 (אופציונלי): דומיין משלכם

אם בעתיד תרצו דומיין אמיתי (למשל `amrei-baruch.org`), אפשר לרכוש אותו
ולחבר אותו לפרויקט ה-frontend ב-Vercel דרך **Settings → Domains**. אין
צורך בזה כרגע — הכתובת החינמית של Vercel עובדת מצוין.

## עדכונים עתידיים

בכל פעם שתרצו לשנות משהו באתר: תבצעו את השינוי, ואז:

```
git add -A
git commit -m "תיאור השינוי"
git push
```

Vercel יבנה ויפרוס אוטומטית את שני הפרויקטים (server + client) מחדש תוך
דקה-שתיים.

## גיבויים

הנתונים נשמרים ב-Supabase Postgres, שמגבה אוטומטית, אבל מומלץ מדי פעם
לייצא גיבוי ידני: **Database → Backups** בפרויקט ה-Supabase.
