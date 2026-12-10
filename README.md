# מעקב אימונים

אפליקציית ווב למאמנים אישיים: מתאמנים, תוכניות אימון חודשיות, רישום אימונים ומעקב.

האתר: http://tracktaining.duckdns.org/

## מדריך סביבת העבודה

### מה מתקינים פעם אחת
- **Node.js 22** (מ-nodejs.org).
- **Git**.

### בפעם הראשונה
מורידים את הקוד ומתקינים את החבילות:

```bash
git clone https://github.com/NoamHuna/training_tracking.git
cd training_tracking
npm install
```

> אם הפרויקט נמצא בתיקייה שמסונכרנת ל-iCloud (כמו Documents), קראו את "כשמשהו לא עובד" למטה.

### עבודה יומיומית
מריצים את האפליקציה במחשב:

```bash
node node_modules/expo/bin/cli start --web
```

ופותחים http://localhost:8081. כל שינוי בקוד מופיע מיד.

### איך מכניסים שינוי
1. כל שינוי נעשה ב-branch משלו, לא ישר ב-`main`.
2. לפני ששולחים, מריצים את שלוש הבדיקות:

```bash
npm run lint
npm run typecheck
npm run build:web
```

3. שולחים את ה-branch ל-GitHub ופותחים **Pull Request**.
4. ב-GitHub רצות אותן בדיקות לבד (לשונית **Checks** ב-PR). כשהן ירוקות, ממזגים.

### בדיקה אוטומטית ב-GitHub
בכל Pull Request ובכל עדכון של `main`, GitHub מתקין את החבילות, בודק סגנון קוד וטיפוסים, ובונה את גרסת הווב (`.github/workflows/ci.yml`). אם משהו נכשל, ה-PR מסומן באדום ואפשר לראות שם מה נכשל.

### העלאה לשרת
האתר רץ על שרת ב-Oracle Cloud עם Nginx. העלאת גרסה חדשה:

```bash
DEPLOY_HOST=ubuntu@<server-ip> npm run deploy
```

המדריך המלא (יצירת השרת, הכנה, https): [deploy/README.md](deploy/README.md).

### כשמשהו לא עובד
- **הכול איטי מאוד או נתקע ("Starting project" ולא ממשיך):** הפרויקט בתיקייה שמסונכרנת ל-iCloud, ו-iCloud העביר קבצי חבילות לענן. הפתרון: תיקיית החבילות בשם ש-iCloud מדלג עליו, עם קישור אליה:

```bash
rm -rf node_modules.nosync && mv node_modules node_modules.nosync && ln -s node_modules.nosync node_modules
```

  צריך להריץ את זה שוב **אחרי כל התקנה של חבילות**, כי ההתקנה מחליפה את הקישור. הפתרון הקבוע: להעביר את הפרויקט לתיקייה שלא מסונכרנת, למשל `~/Projects`.

## מבנה התיקיות

| תיקייה / קובץ | מה יש בו |
|---|---|
| `app/` | המסכים |
| `src/storage.ts` | שמירה וקריאה של הנתונים |
| `src/types.ts` | מבנה הנתונים |
| `src/theme.ts` | צבעים, ריווחים וגופנים |
| `deploy/` | העלאה לשרת |
| `.github/workflows/` | הבדיקה האוטומטית ב-GitHub |
| `CLAUDE.md` | הוראות העבודה לפרויקט |
