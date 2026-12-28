// The exercise bank: free weights and body weight (barbell, dumbbells,
// kettlebell), in the CrossFit style, grouped by muscle or by kind. Every
// exercise is shown by its professional English name; its Hebrew name is not
// shown, and is used only for the search. Used when adding an exercise to a
// program. A coach can type a new name; it is then saved to that coach's bank
// (CustomExercise) in the group they choose.

import type { CountKind } from "@prisma/client";

export type BankExercise = {
  name: string; // shown
  he: string; // the Hebrew name, for the search only
  // How the exercise is counted: weight and reps, reps alone, seconds alone
  // (a hold), or weight and seconds (a carry). See src/lib/counting.ts.
  count: CountKind;
  // What is shown as x+x: the weight (two dumbbells or kettlebells), the reps
  // or seconds (each side works separately), or both.
  pair?: "weight" | "reps" | "both";
};

export type MuscleGroupExercises = {
  group: string;
  exercises: BankExercise[];
};

export const EXERCISE_BANK: MuscleGroupExercises[] = [
  {
    group: "חזה",
    exercises: [
      { name: "Barbell Bench Press", he: "לחיצת חזה – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Incline Bench Press", he: "לחיצת חזה בשיפוע חיובי – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Bench Press", he: "לחיצת חזה – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Incline Bench Press", he: "לחיצת חזה בשיפוע חיובי – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Floor Press", he: "לחיצת חזה מהרצפה – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Fly", he: "פרפר – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Incline Fly", he: "פרפר בשיפוע חיובי – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Pullover", he: "פולאובר – דאמבל", count: "WEIGHT_REPS" },
      { name: "Push-Up", he: "שכיבות סמיכה – משקל גוף", count: "REPS" },
      { name: "Decline Push-Up", he: "שכיבות סמיכה עם רגליים מוגבהות – משקל גוף", count: "REPS" },
      { name: "Ring Push-Up", he: "שכיבות סמיכה – טבעות", count: "REPS" },
      { name: "Dip", he: "מקבילים – משקל גוף", count: "REPS" },
    ],
  },
  {
    group: "גב",
    exercises: [
      { name: "Barbell Deadlift", he: "דדליפט – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Bent-Over Row", he: "חתירה בכפיפה – מוט", count: "WEIGHT_REPS" },
      { name: "Pendlay Row", he: "חתירת פנדליי – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Bent-Over Row", he: "חתירה בכפיפה – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Single-Arm Dumbbell Row", he: "חתירה חד-ידית – דאמבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Dumbbell Chest-Supported Row", he: "חתירה בשכיבה על ספסל משופע – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Renegade Row", he: "חתירה בתמיכה (רנגייד) – דאמבלים", count: "WEIGHT_REPS", pair: "both" },
      { name: "Kettlebell Row", he: "חתירה – קטלבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Pull-Up", he: "מתח – משקל גוף", count: "REPS" },
      { name: "Chin-Up", he: "מתח באחיזה הפוכה – משקל גוף", count: "REPS" },
      { name: "Weighted Pull-Up", he: "מתח עם תוספת משקל – חגורת משקולות", count: "WEIGHT_REPS" },
      { name: "Ring Row", he: "חתירה הפוכה – טבעות", count: "REPS" },
      { name: "Barbell Shrug", he: "שראגס – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Shrug", he: "שראגס – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Superman", he: "סופרמן – משקל גוף", count: "REPS" },
    ],
  },
  {
    group: "כתפיים",
    exercises: [
      { name: "Barbell Strict Press", he: "לחיצת כתפיים בעמידה – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Push Press", he: "פוש פרס – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Seated Shoulder Press", he: "לחיצת כתפיים בישיבה – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Standing Shoulder Press", he: "לחיצת כתפיים בעמידה – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Arnold Press", he: "לחיצת ארנולד – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Kettlebell Overhead Press", he: "לחיצת כתפיים – קטלבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Dumbbell Lateral Raise", he: "הרחקה לצדדים – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Front Raise", he: "הרמה קדמית – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Reverse Fly", he: "פרפר הפוך בכפיפה – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Barbell Upright Row", he: "חתירה אנכית – מוט", count: "WEIGHT_REPS" },
      { name: "Kettlebell Upright Row", he: "חתירה אנכית – קטלבל", count: "WEIGHT_REPS" },
    ],
  },
  {
    group: "יד קדמית",
    exercises: [
      { name: "Barbell Curl", he: "כפיפת מרפקים – מוט", count: "WEIGHT_REPS" },
      { name: "EZ-Bar Curl", he: "כפיפת מרפקים – מוט מעוקל", count: "WEIGHT_REPS" },
      { name: "Barbell Reverse Curl", he: "כפיפת מרפקים באחיזה הפוכה – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Curl", he: "כפיפת מרפקים – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Hammer Curl", he: "כפיפת פטיש – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Concentration Curl", he: "כפיפה מרוכזת – דאמבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Dumbbell Incline Curl", he: "כפיפת מרפקים על ספסל משופע – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Kettlebell Curl", he: "כפיפת מרפקים – קטלבל", count: "WEIGHT_REPS" },
    ],
  },
  {
    group: "יד אחורית",
    exercises: [
      { name: "Barbell Close-Grip Bench Press", he: "לחיצת חזה צרה – מוט", count: "WEIGHT_REPS" },
      { name: "EZ-Bar Skull Crusher", he: "לחיצה צרפתית בשכיבה – מוט מעוקל", count: "WEIGHT_REPS" },
      { name: "Dumbbell Skull Crusher", he: "לחיצה צרפתית בשכיבה – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Overhead Triceps Extension", he: "פשיטת מרפקים מעל הראש – דאמבל", count: "WEIGHT_REPS" },
      { name: "Kettlebell Overhead Triceps Extension", he: "פשיטת מרפקים מעל הראש – קטלבל", count: "WEIGHT_REPS" },
      { name: "Dumbbell Triceps Kickback", he: "פשיטת מרפק בכפיפה (קיקבק) – דאמבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Diamond Push-Up", he: "שכיבות סמיכה צרות – משקל גוף", count: "REPS" },
      { name: "Bench Dip", he: "מקבילים על ספסל – משקל גוף", count: "REPS" },
    ],
  },
  {
    group: "רגליים",
    exercises: [
      { name: "Barbell Back Squat", he: "סקוואט אחורי – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Front Squat", he: "סקוואט קדמי – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Overhead Squat", he: "סקוואט מעל הראש – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Squat", he: "סקוואט – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Goblet Squat", he: "סקוואט גביע – דאמבל", count: "WEIGHT_REPS" },
      { name: "Kettlebell Goblet Squat", he: "סקוואט גביע – קטלבל", count: "WEIGHT_REPS" },
      { name: "Double Kettlebell Front Squat", he: "סקוואט קדמי – קטלבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Bulgarian Split Squat", he: "סקוואט בולגרי – דאמבלים", count: "WEIGHT_REPS", pair: "both" },
      { name: "Air Squat", he: "סקוואט – משקל גוף", count: "REPS" },
      { name: "Jump Squat", he: "סקוואט קפיצה – משקל גוף", count: "REPS" },
      { name: "Pistol Squat", he: "סקוואט על רגל אחת (פיסטול) – משקל גוף", count: "REPS", pair: "reps" },
      { name: "Dumbbell Forward Lunge", he: "לאנג' קדמי – דאמבלים", count: "WEIGHT_REPS", pair: "both" },
      { name: "Dumbbell Reverse Lunge", he: "לאנג' אחורי – דאמבלים", count: "WEIGHT_REPS", pair: "both" },
      { name: "Barbell Reverse Lunge", he: "לאנג' אחורי – מוט", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Dumbbell Walking Lunge", he: "לאנג' בהליכה – דאמבלים", count: "WEIGHT_REPS", pair: "both" },
      { name: "Kettlebell Lateral Lunge", he: "לאנג' צידי – קטלבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Dumbbell Step-Up", he: "עלייה על ספסל – דאמבלים", count: "WEIGHT_REPS", pair: "both" },
      { name: "Barbell Calf Raise", he: "הרמות עקבים – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Calf Raise", he: "הרמות עקבים – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
    ],
  },
  {
    group: "ישבן וירך אחורית",
    exercises: [
      { name: "Barbell Romanian Deadlift", he: "דדליפט רומני – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Romanian Deadlift", he: "דדליפט רומני – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Single-Leg Dumbbell Romanian Deadlift", he: "דדליפט רומני על רגל אחת – דאמבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Barbell Sumo Deadlift", he: "דדליפט סומו – מוט", count: "WEIGHT_REPS" },
      { name: "Kettlebell Sumo Deadlift High Pull", he: "דדליפט סומו עם חתירה גבוהה – קטלבל", count: "WEIGHT_REPS" },
      { name: "Dumbbell Deadlift", he: "דדליפט – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Kettlebell Deadlift", he: "דדליפט – קטלבל", count: "WEIGHT_REPS" },
      { name: "Barbell Good Morning", he: "בוקר טוב – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Hip Thrust", he: "היפ ת'ראסט – מוט", count: "WEIGHT_REPS" },
      { name: "Glute Bridge", he: "גשר ישבן – משקל גוף", count: "REPS" },
      { name: "Single-Leg Glute Bridge", he: "גשר ישבן על רגל אחת – משקל גוף", count: "REPS", pair: "reps" },
    ],
  },
  {
    group: "בטן וליבה",
    exercises: [
      { name: "Crunch", he: "כפיפות בטן – משקל גוף", count: "REPS" },
      { name: "Sit-Up", he: "סיט-אפ – משקל גוף", count: "REPS" },
      { name: "V-Up", he: "כפיפות V – משקל גוף", count: "REPS" },
      { name: "Hollow Hold", he: "החזקת סירה (הולו) – משקל גוף", count: "SECONDS" },
      { name: "Plank", he: "פלאנק – משקל גוף", count: "SECONDS" },
      { name: "Side Plank", he: "פלאנק צידי – משקל גוף", count: "SECONDS", pair: "reps" },
      { name: "Mountain Climber", he: "מטפס הרים – משקל גוף", count: "REPS" },
      { name: "Dead Bug", he: "חרק מת (דד באג) – משקל גוף", count: "REPS" },
      { name: "Lying Leg Raise", he: "הרמות רגליים בשכיבה – משקל גוף", count: "REPS" },
      { name: "Hanging Knee Raise", he: "הרמות ברכיים בתלייה – מתח", count: "REPS" },
      { name: "Medicine Ball Russian Twist", he: "טוויסט רוסי – כדור כוח", count: "WEIGHT_REPS" },
      { name: "Dumbbell Woodchopper", he: "חוטב עצים – דאמבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Barbell Rollout", he: "גלגול בטן – מוט", count: "REPS" },
    ],
  },
  {
    group: "הרמות אולימפיות",
    exercises: [
      { name: "Barbell Squat Clean", he: "קלין – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Power Clean", he: "פאוור קלין – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Hang Clean", he: "האנג קלין – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Squat Snatch", he: "סנאץ' – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Power Snatch", he: "פאוור סנאץ' – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Clean and Jerk", he: "קלין וג'רק – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Push Jerk", he: "פוש ג'רק – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Split Jerk", he: "ספליט ג'רק – מוט", count: "WEIGHT_REPS" },
      { name: "Barbell Thruster", he: "ת'ראסטר – מוט", count: "WEIGHT_REPS" },
      { name: "Dumbbell Clean", he: "קלין – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Dumbbell Snatch", he: "סנאץ' – דאמבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Dumbbell Thruster", he: "ת'ראסטר – דאמבלים", count: "WEIGHT_REPS", pair: "weight" },
      { name: "Kettlebell Clean", he: "קלין – קטלבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Kettlebell Snatch", he: "סנאץ' – קטלבל", count: "WEIGHT_REPS", pair: "reps" },
    ],
  },
  {
    group: "התעמלות ומשקל גוף",
    exercises: [
      { name: "Kipping Pull-Up", he: "מתח קיפינג – מתח", count: "REPS" },
      { name: "Chest-to-Bar Pull-Up", he: "מתח חזה למוט – מתח", count: "REPS" },
      { name: "Toes-to-Bar", he: "בהונות למוט – מתח", count: "REPS" },
      { name: "Bar Muscle-Up", he: "מאסל אפ – מתח", count: "REPS" },
      { name: "Ring Muscle-Up", he: "מאסל אפ – טבעות", count: "REPS" },
      { name: "Ring Dip", he: "מקבילים – טבעות", count: "REPS" },
      { name: "Rope Climb", he: "טיפוס חבל – חבל", count: "REPS" },
      { name: "Handstand Push-Up", he: "שכיבות סמיכה בעמידת ידיים – משקל גוף", count: "REPS" },
      { name: "Handstand Walk", he: "הליכה בעמידת ידיים – משקל גוף", count: "SECONDS" },
      { name: "L-Sit", he: "ישיבת L – משקל גוף", count: "SECONDS" },
      { name: "Burpee", he: "ברפי – משקל גוף", count: "REPS" },
      { name: "Box Jump", he: "קפיצה לקופסה – קופסה", count: "REPS" },
      { name: "Single-Under", he: "קפיצות בחבל – חבל קפיצה", count: "REPS" },
      { name: "Double-Under", he: "דאבל אנדר – חבל קפיצה", count: "REPS" },
    ],
  },
  {
    group: "כל הגוף",
    exercises: [
      { name: "Kettlebell Russian Swing", he: "סווינג רוסי – קטלבל", count: "WEIGHT_REPS" },
      { name: "Kettlebell American Swing", he: "סווינג אמריקאי – קטלבל", count: "WEIGHT_REPS" },
      { name: "Kettlebell Turkish Get-Up", he: "טורקיש גט אפ – קטלבל", count: "WEIGHT_REPS", pair: "reps" },
      { name: "Kettlebell Farmer's Carry", he: "הליכת איכר – קטלבלים", count: "WEIGHT_SECONDS", pair: "weight" },
      { name: "Dumbbell Farmer's Carry", he: "הליכת איכר – דאמבלים", count: "WEIGHT_SECONDS", pair: "weight" },
      { name: "Kettlebell Waiter Walk", he: "הליכת מלצר – קטלבל", count: "WEIGHT_SECONDS", pair: "reps" },
      { name: "Wall Ball", he: "וול בול – כדור כוח", count: "WEIGHT_REPS" },
      { name: "Slam Ball", he: "הטחת כדור (סלאם בול) – כדור כוח", count: "WEIGHT_REPS" },
      { name: "Bear Crawl", he: "זחילת דוב – משקל גוף", count: "SECONDS" },
    ],
  },
];

export const EXERCISE_GROUPS = EXERCISE_BANK.map((g) => g.group);

/** Whether a name is one of the bank's (shown) names. */
export function isBankName(name: string): boolean {
  return EXERCISE_BANK.some((g) => g.exercises.some((e) => e.name === name));
}

// Exercises from before the bank moved to English names have the old Hebrew
// names. They are matched to the English name, so they are the same exercise.
const englishByHebrew = new Map(EXERCISE_BANK.flatMap((g) => g.exercises.map((e) => [e.he, e.name] as const)));

/** The name an exercise is known by: its English name when it has the old Hebrew one. */
export function exerciseKey(name: string): string {
  const trimmed = name.trim();
  return englishByHebrew.get(trimmed) ?? trimmed;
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
