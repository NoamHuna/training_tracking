# מעקב אימונים

אפליקציית ווב למאמנים אישיים: מתאמנים, תוכניות אימון חודשיות, רישום אימונים ומעקב.

## מדריך סביבת העבודה

### התמונה הכללית
האפליקציה בנויה ב-**Next.js** (מסכים ושרת באותו פרויקט), והנתונים נשמרים במסד **PostgreSQL**.
במחשב הכול רץ בתוך **Docker**: תוכנה שמריצה "קופסאות" שבכל אחת כבר מותקן כל מה שצריך. כך לא צריך להתקין PostgreSQL או חבילות, ולא להסתבך עם גרסאות.

### מה מתקינים פעם אחת
- **Docker Desktop** (מ-docker.com).
- **Git**.
- **Node.js 22**: רק להרצת הבדיקות לפני push (`npm run lint` ודומיו).

### בפעם הראשונה
```bash
git clone https://github.com/NoamHuna/training_tracking.git
cd training_tracking
cp .env.example .env
npm install
docker compose up
```

כשמופיע `open http://localhost:3100`, האפליקציה מוכנה.

### כניסה למערכת והמנהל הראשון (פעם אחת)
אין סיסמאות: מקלידים מייל ומקבלים קוד. את המנהל הראשון מוסיפים בפקודה, בחלון טרמינל נוסף:

```bash
docker compose exec app npm run make-admin -- you@example.com "Your Name"
```

נכנסים עם המייל הזה. **בפיתוח הקוד לא נשלח במייל**: הוא מופיע בחלון של Docker בשורה `sign-in code 123456`.
אחר כך המנהל מוסיף מאמנים במסך "משתמשים" (מהתפריט ☰).

### עבודה יומיומית
```bash
git pull
docker compose up
```

פותחים http://localhost:3100. כל שינוי בקוד מופיע מיד. עוצרים עם Ctrl+C. הנתונים נשמרים בין הפעלות.

### שינוי במבנה מסד הנתונים
המבנה מוגדר ב-`prisma/schema.prisma`. אחרי שינוי בו יוצרים **migration**: קובץ שמתאר את השינוי, כדי שכל מסד (אצלך, בשרת) יתעדכן באותה צורה:

```bash
docker compose exec app npx prisma migrate dev --name short-description
```

### איך מכניסים שינוי
1. כל שינוי ב-branch משלו, לא ישר ב-`main`.
2. לפני ששולחים, מריצים את הבדיקות:

```bash
npm run lint
npm run typecheck
npm run build
```

3. שולחים את ה-branch ל-GitHub ופותחים **Pull Request**.
4. ב-GitHub רצות אותן בדיקות לבד, וגם בדיקה שה-migrations עובדים על מסד ריק (לשונית **Checks**). כשהן ירוקות, ממזגים.

### השרת
האתר: https://tracktaining.duckdns.org/ . רץ על שרת Oracle Cloud עם Docker (`docker-compose.prod.yml`), עם https אוטומטי וגיבוי יומי של המסד. ההוראות המלאות ב-`deploy/README.md`.

אחרי שממזגים PR, מעדכנים את השרת בפקודה אחת (בשרת):

```bash
cd ~/training_tracking && bash deploy/update.sh
```

### כשמשהו לא עובד
- **`docker compose up` נכשל עם "port is already allocated":** משהו אחר משתמש בפורט 3100 או 5433. עוצרים אותו, או מריצים `docker compose down` ומנסים שוב.
- **התחלה מאפס (מוחק את כל הנתונים המקומיים):**

```bash
docker compose down --volumes
docker compose up --build
```

- **הכול איטי מאוד או נתקע:** הפרויקט בתיקייה שמסונכרנת ל-iCloud (כמו Documents). הפתרון: להעביר אותו לתיקייה שלא מסונכרנת, למשל `~/TrainingTracking`, כמו `~/Expert-System`.

## מבנה התיקיות

| תיקייה / קובץ | מה יש בו |
|---|---|
| `src/app/(app)/` | המסכים אחרי הכניסה |
| `src/app/(auth)/` | מסך הכניסה |
| `src/lib/` | כניסה, מייל, מסד נתונים |
| `src/components/` | רכיבי ממשק משותפים |
| `prisma/` | מבנה מסד הנתונים וה-migrations |
| `docker/`, `docker-compose.yml` | סביבת הפיתוח |
| `Dockerfile`, `docker-compose.prod.yml`, `deploy/` | השרת: האפליקציה, https (Caddy), גיבוי ועדכון |
| `scripts/` | פקודות עזר (המנהל הראשון) |
| `.github/workflows/` | הבדיקה האוטומטית ב-GitHub |
| `CLAUDE.md` | הוראות העבודה לפרויקט |
