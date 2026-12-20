// The exercise bank: free weights and body weight (barbell, dumbbells,
// kettlebell), in the CrossFit style, grouped by muscle or by kind. Every
// exercise is shown by its professional English name; its Hebrew name is not
// shown, and is used only for the search. Used when adding an exercise to a
// program. A coach can type a new name; it is then saved to that coach's bank
// (CustomExercise) in the group they choose.

export type BankExercise = {
  name: string; // shown
  he: string; // the Hebrew name, for the search only
};

export type MuscleGroupExercises = {
  group: string;
  exercises: BankExercise[];
};

export const EXERCISE_BANK: MuscleGroupExercises[] = [
  {
    group: "חזה",
    exercises: [
      { name: "Barbell Bench Press", he: "לחיצת חזה – מוט" },
      { name: "Barbell Incline Bench Press", he: "לחיצת חזה בשיפוע חיובי – מוט" },
      { name: "Dumbbell Bench Press", he: "לחיצת חזה – דאמבלים" },
      { name: "Dumbbell Incline Bench Press", he: "לחיצת חזה בשיפוע חיובי – דאמבלים" },
      { name: "Dumbbell Floor Press", he: "לחיצת חזה מהרצפה – דאמבלים" },
      { name: "Dumbbell Fly", he: "פרפר – דאמבלים" },
      { name: "Dumbbell Incline Fly", he: "פרפר בשיפוע חיובי – דאמבלים" },
      { name: "Dumbbell Pullover", he: "פולאובר – דאמבל" },
      { name: "Push-Up", he: "שכיבות סמיכה – משקל גוף" },
      { name: "Decline Push-Up", he: "שכיבות סמיכה עם רגליים מוגבהות – משקל גוף" },
      { name: "Ring Push-Up", he: "שכיבות סמיכה – טבעות" },
      { name: "Dip", he: "מקבילים – משקל גוף" },
    ],
  },
  {
    group: "גב",
    exercises: [
      { name: "Barbell Deadlift", he: "דדליפט – מוט" },
      { name: "Barbell Bent-Over Row", he: "חתירה בכפיפה – מוט" },
      { name: "Pendlay Row", he: "חתירת פנדליי – מוט" },
      { name: "Dumbbell Bent-Over Row", he: "חתירה בכפיפה – דאמבלים" },
      { name: "Single-Arm Dumbbell Row", he: "חתירה חד-ידית – דאמבל" },
      { name: "Dumbbell Chest-Supported Row", he: "חתירה בשכיבה על ספסל משופע – דאמבלים" },
      { name: "Dumbbell Renegade Row", he: "חתירה בתמיכה (רנגייד) – דאמבלים" },
      { name: "Kettlebell Row", he: "חתירה – קטלבל" },
      { name: "Pull-Up", he: "מתח – משקל גוף" },
      { name: "Chin-Up", he: "מתח באחיזה הפוכה – משקל גוף" },
      { name: "Weighted Pull-Up", he: "מתח עם תוספת משקל – חגורת משקולות" },
      { name: "Ring Row", he: "חתירה הפוכה – טבעות" },
      { name: "Barbell Shrug", he: "שראגס – מוט" },
      { name: "Dumbbell Shrug", he: "שראגס – דאמבלים" },
      { name: "Superman", he: "סופרמן – משקל גוף" },
    ],
  },
  {
    group: "כתפיים",
    exercises: [
      { name: "Barbell Strict Press", he: "לחיצת כתפיים בעמידה – מוט" },
      { name: "Barbell Push Press", he: "פוש פרס – מוט" },
      { name: "Dumbbell Seated Shoulder Press", he: "לחיצת כתפיים בישיבה – דאמבלים" },
      { name: "Dumbbell Standing Shoulder Press", he: "לחיצת כתפיים בעמידה – דאמבלים" },
      { name: "Arnold Press", he: "לחיצת ארנולד – דאמבלים" },
      { name: "Kettlebell Overhead Press", he: "לחיצת כתפיים – קטלבל" },
      { name: "Dumbbell Lateral Raise", he: "הרחקה לצדדים – דאמבלים" },
      { name: "Dumbbell Front Raise", he: "הרמה קדמית – דאמבלים" },
      { name: "Dumbbell Reverse Fly", he: "פרפר הפוך בכפיפה – דאמבלים" },
      { name: "Barbell Upright Row", he: "חתירה אנכית – מוט" },
      { name: "Kettlebell Upright Row", he: "חתירה אנכית – קטלבל" },
    ],
  },
  {
    group: "יד קדמית",
    exercises: [
      { name: "Barbell Curl", he: "כפיפת מרפקים – מוט" },
      { name: "EZ-Bar Curl", he: "כפיפת מרפקים – מוט מעוקל" },
      { name: "Barbell Reverse Curl", he: "כפיפת מרפקים באחיזה הפוכה – מוט" },
      { name: "Dumbbell Curl", he: "כפיפת מרפקים – דאמבלים" },
      { name: "Dumbbell Hammer Curl", he: "כפיפת פטיש – דאמבלים" },
      { name: "Dumbbell Concentration Curl", he: "כפיפה מרוכזת – דאמבל" },
      { name: "Dumbbell Incline Curl", he: "כפיפת מרפקים על ספסל משופע – דאמבלים" },
      { name: "Kettlebell Curl", he: "כפיפת מרפקים – קטלבל" },
    ],
  },
  {
    group: "יד אחורית",
    exercises: [
      { name: "Barbell Close-Grip Bench Press", he: "לחיצת חזה צרה – מוט" },
      { name: "EZ-Bar Skull Crusher", he: "לחיצה צרפתית בשכיבה – מוט מעוקל" },
      { name: "Dumbbell Skull Crusher", he: "לחיצה צרפתית בשכיבה – דאמבלים" },
      { name: "Dumbbell Overhead Triceps Extension", he: "פשיטת מרפקים מעל הראש – דאמבל" },
      { name: "Kettlebell Overhead Triceps Extension", he: "פשיטת מרפקים מעל הראש – קטלבל" },
      { name: "Dumbbell Triceps Kickback", he: "פשיטת מרפק בכפיפה (קיקבק) – דאמבל" },
      { name: "Diamond Push-Up", he: "שכיבות סמיכה צרות – משקל גוף" },
      { name: "Bench Dip", he: "מקבילים על ספסל – משקל גוף" },
    ],
  },
  {
    group: "רגליים",
    exercises: [
      { name: "Barbell Back Squat", he: "סקוואט אחורי – מוט" },
      { name: "Barbell Front Squat", he: "סקוואט קדמי – מוט" },
      { name: "Barbell Overhead Squat", he: "סקוואט מעל הראש – מוט" },
      { name: "Dumbbell Squat", he: "סקוואט – דאמבלים" },
      { name: "Dumbbell Goblet Squat", he: "סקוואט גביע – דאמבל" },
      { name: "Kettlebell Goblet Squat", he: "סקוואט גביע – קטלבל" },
      { name: "Double Kettlebell Front Squat", he: "סקוואט קדמי – קטלבלים" },
      { name: "Dumbbell Bulgarian Split Squat", he: "סקוואט בולגרי – דאמבלים" },
      { name: "Air Squat", he: "סקוואט – משקל גוף" },
      { name: "Jump Squat", he: "סקוואט קפיצה – משקל גוף" },
      { name: "Pistol Squat", he: "סקוואט על רגל אחת (פיסטול) – משקל גוף" },
      { name: "Dumbbell Forward Lunge", he: "לאנג' קדמי – דאמבלים" },
      { name: "Dumbbell Reverse Lunge", he: "לאנג' אחורי – דאמבלים" },
      { name: "Barbell Reverse Lunge", he: "לאנג' אחורי – מוט" },
      { name: "Dumbbell Walking Lunge", he: "לאנג' בהליכה – דאמבלים" },
      { name: "Kettlebell Lateral Lunge", he: "לאנג' צידי – קטלבל" },
      { name: "Dumbbell Step-Up", he: "עלייה על ספסל – דאמבלים" },
      { name: "Barbell Calf Raise", he: "הרמות עקבים – מוט" },
      { name: "Dumbbell Calf Raise", he: "הרמות עקבים – דאמבלים" },
    ],
  },
  {
    group: "ישבן וירך אחורית",
    exercises: [
      { name: "Barbell Romanian Deadlift", he: "דדליפט רומני – מוט" },
      { name: "Dumbbell Romanian Deadlift", he: "דדליפט רומני – דאמבלים" },
      { name: "Single-Leg Dumbbell Romanian Deadlift", he: "דדליפט רומני על רגל אחת – דאמבל" },
      { name: "Barbell Sumo Deadlift", he: "דדליפט סומו – מוט" },
      { name: "Kettlebell Sumo Deadlift High Pull", he: "דדליפט סומו עם חתירה גבוהה – קטלבל" },
      { name: "Dumbbell Deadlift", he: "דדליפט – דאמבלים" },
      { name: "Kettlebell Deadlift", he: "דדליפט – קטלבל" },
      { name: "Barbell Good Morning", he: "בוקר טוב – מוט" },
      { name: "Barbell Hip Thrust", he: "היפ ת'ראסט – מוט" },
      { name: "Glute Bridge", he: "גשר ישבן – משקל גוף" },
      { name: "Single-Leg Glute Bridge", he: "גשר ישבן על רגל אחת – משקל גוף" },
    ],
  },
  {
    group: "בטן וליבה",
    exercises: [
      { name: "Crunch", he: "כפיפות בטן – משקל גוף" },
      { name: "Sit-Up", he: "סיט-אפ – משקל גוף" },
      { name: "V-Up", he: "כפיפות V – משקל גוף" },
      { name: "Hollow Hold", he: "החזקת סירה (הולו) – משקל גוף" },
      { name: "Plank", he: "פלאנק – משקל גוף" },
      { name: "Side Plank", he: "פלאנק צידי – משקל גוף" },
      { name: "Mountain Climber", he: "מטפס הרים – משקל גוף" },
      { name: "Dead Bug", he: "חרק מת (דד באג) – משקל גוף" },
      { name: "Lying Leg Raise", he: "הרמות רגליים בשכיבה – משקל גוף" },
      { name: "Hanging Knee Raise", he: "הרמות ברכיים בתלייה – מתח" },
      { name: "Medicine Ball Russian Twist", he: "טוויסט רוסי – כדור כוח" },
      { name: "Dumbbell Woodchopper", he: "חוטב עצים – דאמבל" },
      { name: "Barbell Rollout", he: "גלגול בטן – מוט" },
    ],
  },
  {
    group: "הרמות אולימפיות",
    exercises: [
      { name: "Barbell Squat Clean", he: "קלין – מוט" },
      { name: "Barbell Power Clean", he: "פאוור קלין – מוט" },
      { name: "Barbell Hang Clean", he: "האנג קלין – מוט" },
      { name: "Barbell Squat Snatch", he: "סנאץ' – מוט" },
      { name: "Barbell Power Snatch", he: "פאוור סנאץ' – מוט" },
      { name: "Barbell Clean and Jerk", he: "קלין וג'רק – מוט" },
      { name: "Barbell Push Jerk", he: "פוש ג'רק – מוט" },
      { name: "Barbell Split Jerk", he: "ספליט ג'רק – מוט" },
      { name: "Barbell Thruster", he: "ת'ראסטר – מוט" },
      { name: "Dumbbell Clean", he: "קלין – דאמבלים" },
      { name: "Dumbbell Snatch", he: "סנאץ' – דאמבל" },
      { name: "Dumbbell Thruster", he: "ת'ראסטר – דאמבלים" },
      { name: "Kettlebell Clean", he: "קלין – קטלבל" },
      { name: "Kettlebell Snatch", he: "סנאץ' – קטלבל" },
    ],
  },
  {
    group: "התעמלות ומשקל גוף",
    exercises: [
      { name: "Kipping Pull-Up", he: "מתח קיפינג – מתח" },
      { name: "Chest-to-Bar Pull-Up", he: "מתח חזה למוט – מתח" },
      { name: "Toes-to-Bar", he: "בהונות למוט – מתח" },
      { name: "Bar Muscle-Up", he: "מאסל אפ – מתח" },
      { name: "Ring Muscle-Up", he: "מאסל אפ – טבעות" },
      { name: "Ring Dip", he: "מקבילים – טבעות" },
      { name: "Rope Climb", he: "טיפוס חבל – חבל" },
      { name: "Handstand Push-Up", he: "שכיבות סמיכה בעמידת ידיים – משקל גוף" },
      { name: "Handstand Walk", he: "הליכה בעמידת ידיים – משקל גוף" },
      { name: "L-Sit", he: "ישיבת L – משקל גוף" },
      { name: "Burpee", he: "ברפי – משקל גוף" },
      { name: "Box Jump", he: "קפיצה לקופסה – קופסה" },
      { name: "Single-Under", he: "קפיצות בחבל – חבל קפיצה" },
      { name: "Double-Under", he: "דאבל אנדר – חבל קפיצה" },
    ],
  },
  {
    group: "כל הגוף",
    exercises: [
      { name: "Kettlebell Russian Swing", he: "סווינג רוסי – קטלבל" },
      { name: "Kettlebell American Swing", he: "סווינג אמריקאי – קטלבל" },
      { name: "Kettlebell Turkish Get-Up", he: "טורקיש גט אפ – קטלבל" },
      { name: "Kettlebell Farmer's Carry", he: "הליכת איכר – קטלבלים" },
      { name: "Dumbbell Farmer's Carry", he: "הליכת איכר – דאמבלים" },
      { name: "Kettlebell Waiter Walk", he: "הליכת מלצר – קטלבל" },
      { name: "Wall Ball", he: "וול בול – כדור כוח" },
      { name: "Slam Ball", he: "הטחת כדור (סלאם בול) – כדור כוח" },
      { name: "Bear Crawl", he: "זחילת דוב – משקל גוף" },
    ],
  },
];

export const EXERCISE_GROUPS = EXERCISE_BANK.map((g) => g.group);

/** Whether a name is one of the bank's (shown) names. */
export function isBankName(name: string): boolean {
  return EXERCISE_BANK.some((g) => g.exercises.some((e) => e.name === name));
}

/** The shortest search text that shows suggestions. */
export const MIN_SEARCH = 2;

/**
 * Whether an exercise matches a search: the text appears in its English name
 * or its Hebrew name, ignoring upper/lower case, dashes and extra spaces.
 */
export function matchesSearch(search: string, names: (string | undefined)[]): boolean {
  const q = normalize(search);
  if (!q) return true;
  return names.some((n) => n !== undefined && normalize(n).includes(q));
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[-–]/g, " ").replace(/\s+/g, " ").trim();
}

/** Words that point to a group when a coach types a new exercise. */
const GROUP_WORDS: Record<string, string[]> = {
  "חזה": ["חזה", "פרפר", "שכיבות סמיכה", "פולאובר", "bench", "chest", "fly", "push-up", "push up", "pullover"],
  "גב": ["גב", "חתירה", "מתח", "שראגס", "טרפז", "פולי", "row", "pull-up", "pull up", "chin", "shrug", "lat", "back ext"],
  "כתפיים": ["כתף", "כתפיים", "הרחקה", "הרמה קדמית", "ארנולד", "shoulder", "lateral raise", "front raise", "overhead press", "strict press", "arnold"],
  "יד קדמית": ["יד קדמית", "בייספס", "ביצפס", "כפיפת מרפק", "פטיש", "curl", "bicep"],
  "יד אחורית": ["יד אחורית", "טרייספס", "טריצפס", "פשיטת מרפק", "צרפתית", "tricep", "skull", "kickback", "dip"],
  "רגליים": ["רגל", "סקוואט", "לאנג'", "ירך קדמית", "עקבים", "תאומים", "squat", "lunge", "step-up", "calf", "leg press"],
  "ישבן וירך אחורית": ["ישבן", "ירך אחורית", "רומני", "גשר", "ת'ראסט", "glute", "hip thrust", "romanian", "rdl", "hamstring", "good morning", "deadlift"],
  "בטן וליבה": ["בטן", "ליבה", "פלאנק", "סיט-אפ", "סיט אפ", "טוויסט", "plank", "crunch", "sit-up", "sit up", "hollow", "twist", "core", "abs"],
  "הרמות אולימפיות": ["קלין", "סנאץ'", "ג'רק", "אולימפי", "clean", "snatch", "jerk", "thruster"],
  "התעמלות ומשקל גוף": ["טבעות", "קיפינג", "מאסל", "עמידת ידיים", "ברפי", "קופסה", "חבל", "ring", "kipping", "muscle-up", "handstand", "burpee", "box", "rope", "toes"],
  "כל הגוף": ["סווינג", "קטלבל", "כדור", "הליכת", "זחילת", "swing", "kettlebell", "ball", "carry", "crawl", "get-up"],
};

/**
 * A first guess of the group of a new exercise: by words such as "סקוואט" or
 * "חזה" (or "squat", "chest"), or else by the words it shares with exercises
 * in the bank.
 */
export function guessGroup(name: string): string {
  const text = name.trim().toLowerCase();
  for (const [group, words] of Object.entries(GROUP_WORDS)) {
    if (words.some((w) => text.includes(w))) return group;
  }
  const words = text.split(/[\s–-]+/).filter((w) => w.length >= 3);
  let best = EXERCISE_GROUPS[0];
  let bestScore = 0;
  for (const { group, exercises } of EXERCISE_BANK) {
    const score = exercises.filter((e) => words.some((w) => e.name.toLowerCase().includes(w) || e.he.includes(w))).length;
    if (score > bestScore) {
      best = group;
      bestScore = score;
    }
  }
  return best;
}
