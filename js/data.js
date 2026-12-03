/* Campaign content. Provisional educational framework, not a clinical protocol.
   Level standards are conservative starting points: adjust with a coach. */
(function () {
  var WORLDS = [
    { id: 1, name: "Foundation", range: "Roughly 1–3 months" },
    { id: 2, name: "Strength Awakening", range: "Roughly 1–3 months" },
    { id: 3, name: "The Warrior", range: "Roughly 2–4 months" },
    { id: 4, name: "Balance Initiate", range: "Roughly 3–6 months" },
    { id: 5, name: "The Acrobat", range: "Roughly 3–6 months" },
    { id: 6, name: "Planche Initiate", range: "Roughly 4–9 months, highly individual" },
    { id: 7, name: "Advanced Warrior", range: "Roughly 6–12+ months" },
    { id: 8, name: "Planche Apprentice", range: "Roughly 6–12+ months" },
    { id: 9, name: "The Master", range: "Often 1–3+ years" },
    { id: 10, name: "Legendary", range: "Years; not guaranteed" }
  ];

  var FLAG_TEXT = {
    coach: "Coach review recommended before harder work.",
    wrist: "Wrist- or shoulder-loaded. Stop for any sharp or joint pain.",
    safety: "Wall or handstand work: use a safe setup and a planned exit. No improvised supports."
  };

  /* [title, focus, objective, mastery criteria (split by " ; "), regression, flags] */
  var RAW = [
    ["Baseline Explorer", "general", "Establish a safe, submaximal baseline across push, pull, core, legs and easy cardio", "Baseline check completed and logged at submaximal effort ; No pain during the check", "Shorter test with fewer reps", ""],
    ["Controlled Push-up", "push", "Consistent clean push-ups at a suitable variation", "3 sets of 8 clean push-ups ; Stop with 2–3 reps in reserve", "Incline push-up on a stable bench or table", "wrist"],
    ["Bodyline Builder", "core", "Plank and dead-bug control with steady breathing", "3 × 20 s plank with flat back and steady breath ; 8 dead bugs per side", "Plank from knees", ""],
    ["Squat Foundation", "legs", "Controlled bodyweight squat and hip hinge", "3 × 12 squats, heels down, controlled tempo ; 3 × 12 glute bridges", "Squat to a stable chair", ""],
    ["Hang & Scapula", "pull", "Comfortable dead hang and controlled scapular movement", "3 × 20 s dead hang ; 3 × 6 scapular pull-ups, pain-free", "Shorter hangs with feet on a step", "wrist"],
    ["Push-up Volume", "push", "Repeatable submaximal sets without form breakdown", "3 × 12 clean push-ups across two sessions ; No drop in form across sets", "Previous level's incline", "wrist"],
    ["Pulling Foundation", "pull", "Scapular and assisted pull-up pathway, grip and control", "3 × 3 slow negatives (3 s lowering) ; Clean assisted pull-ups with a stable setup", "Scapular pulls with feet on a stable step", "wrist"],
    ["Hollow-body Foundation", "core", "Controlled hollow tuck or regression", "3 × 15 s hollow tuck, lower back pressed into the floor", "Hollow tuck with knees bent", ""],
    ["Full-body Consistency", "general", "Three strength sessions a week with easy movement and manageable soreness", "Three weeks of planned sessions completed ; No pain flags logged", "Reduce to two sessions a week", ""],
    ["Foundation Checkpoint", "general", "Repeatable technique and recovery across two sessions", "All World 1 standards met in two separate sessions", "Repeat the level", ""],
    ["Diamond Push-up Preparation", "push", "Close-grip strength with a regression", "3 × 8 clean close-hand incline push-ups", "Wider incline", "wrist"],
    ["Strict Pull-up Builder", "pull", "Clean pull-up volume, never forced to failure", "3 × 2 strict pull-ups with a controlled 3 s lowering", "Negatives from the top position", "wrist"],
    ["Decline Push-up Introduction", "push", "Decline push-ups only once standard push-ups are controlled", "3 × 8 decline push-ups at a low height, clean", "Standard push-ups", "wrist"],
    ["Chin-up Builder", "pull", "Controlled supinated pulling", "3 × 2 strict chin-ups with no swing", "Chin-up negatives", "wrist"],
    ["Hanging Knee Raise", "core", "Controlled hanging knee raise without swinging", "3 × 8 knee raises, no swing", "Lying knee raises", ""],
    ["Push-up Range & Tempo", "push", "Full range with controlled lowering", "3 × 10 push-ups, chest to floor, 3 s lowering", "Shorter range", "wrist"],
    ["Pull-up Volume Milestone", "pull", "Repeatable strict reps across sets", "4 × 3 strict pull-ups with the same quality each set", "Previous level", "wrist"],
    ["Pike Push-up Foundation", "push", "Pike variation with shoulder tolerance", "3 × 6 floor pike push-ups, no shoulder pain", "Less elevated feet", "wrist"],
    ["Hollow-body Hold", "core", "Consistent bracing and breathing", "3 × 25 s hollow hold, ribs down", "Shorter holds", ""],
    ["Strength Checkpoint", "general", "Balanced push, pull and core basics", "All World 2 standards met in two separate sessions", "Repeat the level", ""],
    ["Diamond Push-up", "push", "Close-grip push-up once wrist and elbow comfort is established", "3 × 8 clean diamond push-ups", "Diamond incline", "wrist"],
    ["Chest-to-bar Preparation", "pull", "Strict pull-up mechanics and range", "3 × 4 strict pull-ups, chest moving toward the bar", "Pull-ups to chin height", "wrist"],
    ["Decline Push-up Mastery", "push", "Controlled decline reps", "3 × 10 decline push-ups at the same tempo", "Lower decline", "wrist"],
    ["Hanging Leg Raise Preparation", "core", "Bent-knee raise with pelvic control", "3 × 6 bent-knee raises, no swinging", "Knee raise from Level 15", ""],
    ["Pike Push-up Progression", "push", "Increase range and angle gradually", "3 × 8 pike push-ups with higher feet", "Level 18", "wrist"],
    ["Assisted Archer Push-up", "push", "Wide-stance push-up with hand assistance, balanced", "3 × 5 each side with assistance, hips square", "Wider standard push-up", "wrist"],
    ["Pull-up Strength", "pull", "Controlled sets with pauses", "3 × 5 strict pull-ups with a 1 s pause at the bottom", "Previous level", "wrist"],
    ["Hollow-body Rocking Preparation", "core", "Rocking, only if the static hollow is solid", "3 × 10 rocks keeping a flat back", "Static hollow", ""],
    ["Single-leg Squat Foundation", "legs", "Supported split squat before pistol work", "3 × 8 each leg, supported split squat, stable", "Reverse lunge", ""],
    ["Warrior Checkpoint", "general", "Strength, control and conditioning", "All World 3 standards met in two separate sessions", "Repeat the level", ""],
    ["Wrist & Shoulder Preparation", "planche", "Pain-free wrist loading, shoulder flexion and scapular control", "2 min comfortable wrist prep ; 3 × 8 scapular push-ups, no pain", "Shorter prep, no end-range stretching", "wrist"],
    ["Pike Hold", "handstand", "Pike support hold on the floor", "3 × 20 s pike hold, straight arms, shoulders active", "Shorter hold on an elevated surface", "wrist"],
    ["Wall Walk Preparation", "handstand", "Partial wall walk with a planned exit", "5 × 3 partial wall-walk reps with a planned exit", "Pike push-ups at the wall", "safety"],
    ["Wall Walk", "handstand", "Controlled wall walk, not maximal", "3 × 3 controlled wall walks with a clean exit", "Level 33", "safety"],
    ["Chest-to-wall Handstand Entry", "handstand", "Entries only in a safe space with exit practice", "3 × 3 controlled entries with a spotter or clear space", "Partial wall walks", "safety coach"],
    ["Wall Handstand Alignment", "handstand", "Short, quality holds with no fatigue grinding", "3 × 15 s wall handstand holds, aligned", "Shorter holds", "safety"],
    ["Handstand Weight Shifts", "handstand", "Small controlled shifts with wall support", "3 × 10 small weight shifts, controlled", "Shallower shifts", "safety"],
    ["L-sit Support Preparation", "core", "Support hold on the floor or stable blocks", "3 × 10 s L-sit support on a stable surface", "Tuck support", ""],
    ["Tuck L-sit Preparation", "core", "Compressed tuck support and leg lifts", "3 × 10 s tuck L-sit support, hips over hands", "Tuck with knees bent", "wrist"],
    ["Balance Checkpoint", "general", "Safe wall handstand practice and core control", "All World 4 standards met in two separate sessions", "Repeat the level", "safety"],
    ["Wall Handstand Hold", "handstand", "Consistent alignment and a controlled exit", "3 × 20 s holds, three controlled exits", "Level 36", "safety"],
    ["Pike Push-up Strength", "push", "Controlled shoulder pressing", "3 × 8 pike push-ups, controlled", "Level 25", "wrist"],
    ["Hanging Knee Raise Mastery", "core", "No swinging, controlled pelvic curl", "3 × 10 clean knee raises", "Level 15", ""],
    ["Tuck L-sit", "core", "Short clean holds with support as needed", "3 × 15 s tuck L-sit", "Level 39", "wrist"],
    ["L-sit Leg Extension", "core", "One leg at a time", "3 × 8 each leg extension with stable hips", "Tuck L-sit", "wrist"],
    ["Archer Push-up Preparation", "push", "Elevated or assisted archer", "3 × 6 each side, incline archer", "Level 26", "wrist"],
    ["Pull-up Range Mastery", "pull", "Strict full-range reps", "4 × 4 strict full-range pull-ups, dead hang to chin", "Level 27", "wrist"],
    ["Freestanding Balance Preparation", "handstand", "Wall-supported toe pulls, only if safe", "3 × 10 wall-supported toe pulls, controlled", "Wall shifts", "safety"],
    ["One-arm Push-up Base", "push", "Staggered stance and an elevated one-arm incline", "3 × 5 each arm on an elevated incline, hips square", "Higher incline", "wrist"],
    ["Acrobat Checkpoint", "general", "Handstand, core and unilateral foundations", "All World 5 standards met in two separate sessions", "Repeat the level", "safety"],
    ["Planche-Specific Readiness", "planche", "Pain-free wrist extension, straight-arm tolerance and scapular control", "Pain-free wrist extension ; 20 s scapular protraction hold ; No symptoms afterwards", "Stop planche work and build prerequisites", "wrist coach"],
    ["Planche Lean Introduction", "planche", "A very small lean with elbows locked but not hyperextended", "3 × 5 s lean at a very small angle, pain-free", "Wall lean", "wrist coach"],
    ["Planche Lean Control", "planche", "A repeatable, measured lean", "3 × 8 s holds at the same lean, pain-free", "Level 52", "wrist coach"],
    ["Frog Stand", "planche", "Knees supported on the arms, with a safe setup", "3 × 5 s frog stands on a soft surface", "Frog lean", "coach"],
    ["Frog Stand Control", "planche", "Stable short holds and a safe dismount", "3 × 8 s frog stands with a safe dismount", "Level 54", "coach"],
    ["Pseudo-planche Push-up Regression", "planche", "Small lean and limited range", "3 × 6 pseudo-planche push-ups at low range, pain-free", "Incline version", "wrist coach"],
    ["Planche Lean Strength", "planche", "Tiny increments in forward lean", "3 × 8 s lean at a slightly greater angle, pain-free", "Level 53", "wrist coach"],
    ["Tuck Planche Support Preparation", "planche", "Protraction and compression drills", "3 × 10 protraction and compression drills, no unsupported hold", "Level 56", "coach"],
    ["Tuck Planche Entry Assessment", "planche", "Only with prerequisite strength and coaching", "Coach-reviewed assessment ; May remain in preparation", "Remain on Level 58", "coach"],
    ["Planche Foundation Checkpoint", "planche", "Stable lean, protraction, tolerance and recovery", "All World 6 standards met in two sessions, coach-reviewed", "Repeat the level", "coach"],
    ["Assisted One-arm Push-up", "push", "Elevated assistance and anti-rotation control", "3 × 5 each arm, assisted, hips square", "Higher elevation", "wrist"],
    ["Archer Push-up", "push", "Only after assisted progression and shoulder control", "3 × 5 each side, clean archer", "Level 46", "wrist"],
    ["Advanced Pike Push-up", "push", "Controlled range with shoulder preparation", "3 × 8 deep pike push-ups, controlled", "Level 42", "wrist"],
    ["Freestanding Handstand Attempts", "handstand", "Low-volume attempts with a safe exit and a spotter", "5 × 5 s attempts with a clean exit, spotter present", "Wall holds", "coach safety"],
    ["Tuck Planche Preparation Plus", "planche", "Stronger tuck compression and support", "3 × 10 s tuck support holds, pain-free", "Level 58", "coach wrist"],
    ["Tuck Planche (assisted or brief)", "planche", "Only if prerequisites pass", "Coach-approved brief tuck hold, 3 × 3 s", "Level 65", "coach wrist"],
    ["Tuck Planche Repeatability", "planche", "Short, clean holds with no strain", "3 × 5 s clean tuck holds across two sessions", "Level 66", "coach wrist"],
    ["One-arm Push-up Progression", "push", "Lower the incline gradually, both sides", "3 × 3 each arm, balanced", "Level 61", "wrist"],
    ["Handstand Balance Development", "handstand", "Short, controlled attempts", "5 × 5 s controlled balance with clean exits", "Level 36", "safety"],
    ["Advanced Foundation Checkpoint", "general", "Repeatable control with no joint symptoms", "All World 7 standards met in two separate sessions", "Repeat the level", "coach"],
    ["Tuck Planche Consolidation", "planche", "Repeatable, controlled holds", "3 × 5 s tuck holds across two sessions", "Level 67", "coach wrist"],
    ["Advanced Tuck Preparation", "planche", "Small hip-opening increments", "3 × 8 s advanced tuck preparation holds, pain-free", "Level 71", "coach wrist"],
    ["Advanced Tuck Planche (assisted or partial)", "planche", "Strict readiness and coaching support", "Coach-approved 3 × 3 s partial advanced tuck", "Level 72", "coach wrist"],
    ["Advanced Tuck Repeatability", "planche", "Form maintained across several short holds", "3 × 3 s clean holds across two sessions", "Level 73", "coach wrist"],
    ["One-arm Push-up (assisted)", "push", "Lower assistance gradually", "3 × 3 each arm with low assistance, no twisting", "Level 68", "wrist"],
    ["Freestanding Handstand Hold", "handstand", "Reliable balance and a safe exit", "3 × 5 s freestanding holds with a reliable exit", "Level 64", "coach safety"],
    ["Straddle Compression Preparation", "legs", "Hip mobility and compression, not max attempts", "3 × 10 compression drills, pain-free", "Level 58", ""],
    ["Planche Lean Advanced Control", "planche", "Measured increments, only if joints stay comfortable", "3 × 8 s leans at an advanced angle, pain-free", "Level 57", "coach wrist"],
    ["Advanced Tuck Skill Assessment", "planche", "Form and repeatability, not hold duration", "Coach-reviewed form assessment", "Level 74", "coach"],
    ["Planche Apprentice Checkpoint", "planche", "Consolidation, recovery and coach review", "All World 8 standards met in two sessions, coach-reviewed", "Repeat the level", "coach"],
    ["Straddle Planche Preparation", "planche", "High straight-arm strength prerequisites", "Coach-reviewed prerequisite list passed", "Level 80", "coach wrist"],
    ["Spot-assisted Straddle Entry", "planche", "Optional equipment only, never required", "Coach-approved 3 × 3 s spotted entries", "Level 81", "coach wrist"],
    ["Straddle Planche Intro", "planche", "Prerequisites and coaching in place", "Coach-approved brief straddle intro hold", "Level 82", "coach wrist"],
    ["Straddle Planche Control", "planche", "Very short, clean holds", "3 × 3 s clean holds with a coach present", "Level 83", "coach wrist"],
    ["Straddle Planche Repeatability", "planche", "Quality and recovery, not hold-time ego", "Clean holds across two sessions, coach-reviewed", "Level 84", "coach wrist"],
    ["One-arm Push-up (full)", "push", "Only after symmetrical assistance progression", "3 × 1 clean rep each arm", "Level 75", "wrist"],
    ["Advanced Handstand Skill", "handstand", "Optional handstand push-up prerequisites", "Wall handstand 30 s and controlled entries pass", "Level 76", "coach safety"],
    ["Planche Shape Refinement", "planche", "Scapula, elbows, hips and bodyline", "Coach feedback on shape across two sessions", "Level 85", "coach"],
    ["Straddle Planche Assessment", "planche", "Coach-reviewed, never unsupervised maximal", "Coach-reviewed assessment", "Level 88", "coach"],
    ["Master Checkpoint", "general", "Advanced control, or remain on a prerequisite level", "All World 9 standards met in two separate sessions", "Repeat the level", "coach"],
    ["Full Planche Prerequisite Audit", "planche", "Straight-arm strength, joint health and coach review", "Coach-reviewed audit complete", "Level 90", "coach"],
    ["Full Planche Assisted Preparation", "planche", "Experienced coaching, low volume", "Coach-approved low-volume preparation", "Level 91", "coach"],
    ["Full Planche Entry Preparation", "planche", "No unsupported maximal attempts", "Coach-approved entry drills", "Level 92", "coach"],
    ["Full Planche Exposure", "planche", "Assisted or partial, only if a coach approves", "Coach-approved exposure", "Level 93", "coach"],
    ["Full Planche Shape Control", "planche", "Safe form with assistance", "Coach-approved shape control", "Level 94", "coach"],
    ["Full Planche First Hold Attempt", "planche", "Only after all prerequisites and coach approval", "Coach-approved first attempt, no pain", "Level 95", "coach"],
    ["Full Planche Repeatability", "planche", "Repeatable, valid holds with no pain", "Clean holds across two sessions, coach-reviewed", "Level 96", "coach"],
    ["Full Planche Consolidation", "planche", "Gradual consistency", "Consistent practice across four weeks", "Level 97", "coach"],
    ["Full Planche Mastery Assessment", "planche", "Independent review of form and safety", "Independent review passed", "Level 98", "coach"],
    ["Full Planche", "planche", "A technically valid full planche, if achieved", "Technically valid hold, coach-verified", "Level 99", "coach"]
  ];

  var LEVELS = RAW.map(function (r, i) {
    return {
      id: i + 1,
      world: Math.floor(i / 10) + 1,
      title: r[0],
      focus: r[1],
      objective: r[2],
      mastery: r[3].split(" ; "),
      regression: r[4],
      flags: r[5] ? r[5].split(" ") : []
    };
  });

  /* Shared technique cues per skill focus (general coaching cues). */
  var CUES = {
    push: ["Hands under shoulders, fingers spread", "Brace the body into one straight line", "Lower with control, elbows about 45° from the torso", "Press the floor away; keep the shoulders from shrugging"],
    pull: ["Start from a dead hang, pull the shoulder blades down first", "Keep the ribs down; avoid kicking or swinging", "Lower slowly; the negative counts as training", "Stop before grip or elbow pain builds"],
    core: ["Ribs down, pelvis tucked; breathe out as you work", "Lower back stays pressed to the floor or stays controlled", "No swinging, no arching", "Shorter, cleaner holds beat long, sloppy ones"],
    legs: ["Heels stay flat; knees track over the toes", "Sit back and down with a neutral spine", "Drive through the whole foot", "Pause briefly at the bottom when you can control it"],
    balance: ["Brace before you lift", "Make small, slow adjustments", "Keep your eyes on a fixed point", "Exit early rather than falling out"],
    handstand: ["Stack the wrists, shoulders and hips", "Push tall through the shoulders; hollow the body", "Use the wall for support, not for pushing off", "Plan the exit before you start"],
    planche: ["Protract the shoulder blades; keep elbows straight but not locked", "Lean forward slowly and in small steps", "Keep the wrists comfortable; stop for any sharp pain", "Hold in short, clean sets; no maximal attempts"],
    general: ["Choose a variation you can control", "Log what you did honestly", "Rest between sessions", "Sleep and recovery are part of the training"]
  };

  var FOCUS_NAME = {
    push: "Push", pull: "Pull", core: "Core", legs: "Legs", balance: "Balance",
    handstand: "Handstand", planche: "Planche", general: "General"
  };

  /* Weekly template keyed by JS getDay() (0 = Sunday). */
  var WEEK = {
    0: { type: "rest", title: "Rest or gentle movement", minutes: 0, note: "Rest is part of the plan." },
    1: { type: "strength", title: "Full-body strength", minutes: 22, note: "About 20–25 minutes, two or three sets, stopping with reps in reserve." },
    2: { type: "walk", title: "Easy walk", minutes: 7, note: "Conversational pace. Easy walks are part of the plan." },
    3: { type: "strength", title: "Full-body strength", minutes: 22, note: "About 20–25 minutes, two or three sets, stopping with reps in reserve." },
    4: { type: "walk", title: "Easy walk", minutes: 7, note: "Conversational pace. Easy walks are part of the plan." },
    5: { type: "strength", title: "Full-body strength", minutes: 22, note: "About 20–25 minutes, two or three sets, stopping with reps in reserve." },
    6: { type: "walk", title: "Easy walk or something enjoyable", minutes: 12, note: "Any gentle activity you enjoy counts." }
  };

  /* Sample main session, adapted to the current level's focus where useful. */
  var TEMPLATE_ENTRIES = [
    { exercise: "Push-up (your current variation)", sets: "2", reps: "", rir: "2–3", form: "clean" },
    { exercise: "Bodyweight squat", sets: "2", reps: "10–15", rir: "2–3", form: "clean" },
    { exercise: "Pull-up or scapular pull-up", sets: "2", reps: "", rir: "2–3", form: "clean" },
    { exercise: "Glute bridge", sets: "2", reps: "12–15", rir: "2–3", form: "clean" },
    { exercise: "Dead bug (each side)", sets: "2", reps: "8", rir: "", form: "clean" },
    { exercise: "Plank", sets: "2", reps: "15–20 s", rir: "", form: "clean" }
  ];

  var WARMUP = ["March in place, 45 seconds", "Arm circles, 30 seconds", "Hip circles, 30 seconds", "10 easy squats", "Gentle shoulder movements"];

  /* Technique library: educational cues only, no demonstration videos. */
  var LIBRARY = [
    { name: "Push-up", focus: "push", cues: CUES.push, errors: "Sagging hips, flared elbows, half range, going to failure." },
    { name: "Plank", focus: "core", cues: ["Forearms or hands under the shoulders", "Squeeze glutes, keep the ribs down", "Breathe steadily; hold the line"], errors: "Hips sagging or piking, holding the breath, holding past clean form." },
    { name: "Dead bug", focus: "core", cues: ["Lower back pressed down", "Move opposite arm and leg slowly", "Exhale as you extend"], errors: "Lower back arching as the legs move." },
    { name: "Dead hang & scapular pull", focus: "pull", cues: ["Relax into a hang, then gently pull the shoulders down", "Keep the elbows straight in scapular moves"], errors: "Shrugging into the ears; rushing the movement." },
    { name: "Pull-up (strict)", focus: "pull", cues: CUES.pull, errors: "Swinging, half reps, dropping without control." },
    { name: "Wall handstand", focus: "handstand", cues: CUES.handstand, errors: "Arching the lower back, locking out with the head forward, holding too long." },
    { name: "L-sit / tuck L-sit", focus: "core", cues: ["Hands on stable surfaces only", "Press the shoulders down away from the ears", "Start with a tuck and extend only when controlled"], errors: "Shoulders creeping up; trying on unstable chairs or furniture." },
    { name: "Planche lean (prep)", focus: "planche", cues: CUES.planche, errors: "Wrist or elbow pain, locked-out hyperextended elbows, leaning too far too soon." }
  ];

  /* Sources, grouped by evidence tier. Creator and community items are labelled as such. */
  var RESOURCES = {
    official: {
      label: "Official, medical and peer-reviewed",
      note: "Highest confidence. Use these for safety and age-appropriate guidance.",
      items: [
        { title: "WHO physical activity and sedentary behaviour guidelines", url: "https://www.ncbi.nlm.nih.gov/books/NBK566046/", desc: "Ages 5–17: an average of 60 minutes a day over the week, as a longer-term target." },
        { title: "CDC child and adolescent activity guidance", url: "https://www.cdc.gov/physical-activity-basics/guidelines/children.html", desc: "Government summary for ages 6–17, including muscle- and bone-strengthening activity." },
        { title: "CDC sleep guidance for schools", url: "https://www.cdc.gov/healthy-schools/sleep/index.html", desc: "Ages 13–18: 8–10 hours per 24 hours." },
        { title: "AAP: Resistance Training for Children and Adolescents", url: "https://publications.aap.org/pediatrics/article/145/6/e20201011/76942/Resistance-Training-for-Children-and-Adolescents", desc: "Clinical report supporting well-designed youth resistance training. Reaffirmed November 2024." },
        { title: "Indian Academy of Pediatrics growth charts", url: "https://www.iapindia.org/IAP-GROWTH-CHARTS/", desc: "India-specific growth references. Interpretation needs a clinician." },
        { title: "IAP revised childhood obesity guidelines (2023)", url: "https://pubmed.ncbi.nlm.nih.gov/38087786/", desc: "BMI-for-age for ages 5–18 and the limits of BMI as a body-composition measure." },
        { title: "NIDDK: Helping Your Child Who Is Overweight", url: "https://www.niddk.nih.gov/health-information/weight-management/helping-your-child-who-is-overweight", desc: "Growth matters. Avoid unsupervised weight-loss plans; talk to a healthcare professional." },
        { title: "Canadian Society for Exercise Physiology youth resistance training position paper", url: "https://pubmed.ncbi.nlm.nih.gov/18461111/", desc: "Peer-reviewed. Gradual progression, nonconsecutive sessions and qualified instruction." }
      ]
    },
    creator: {
      label: "Creator education (not clinical evidence)",
      note: "Useful for demonstrations and ideas. Verify high-risk progressions with a qualified coach.",
      items: [
        { title: "Yellow Dude (official site)", url: "https://yellowdude.co/", desc: "Calisthenics education and books." },
        { title: "Yellow Dude on YouTube", url: "https://www.youtube.com/@yellowdude_co", desc: "Exercise demonstrations and progression ideas." },
        { title: "Yellow Dude calisthenics articles", url: "https://yellowdude.co/blogs/calisthenics", desc: "General articles on technique and programming." }
      ]
    },
    community: {
      label: "Community (anecdotes, not evidence)",
      note: "Lived experience and troubleshooting only. Check anything before you act on it.",
      items: [
        { title: "r/bodyweightfitness", url: "https://www.reddit.com/r/bodyweightfitness/", desc: "Bodyweight training discussion. Posts can be inaccurate or extreme." },
        { title: "r/Fitness", url: "https://www.reddit.com/r/Fitness/", desc: "General fitness discussion. Not a source of safety guidance." }
      ]
    }
  };

  window.CAMPAIGN_DATA = {
    WORLDS: WORLDS, LEVELS: LEVELS, FLAG_TEXT: FLAG_TEXT, CUES: CUES,
    FOCUS_NAME: FOCUS_NAME, WEEK: WEEK, TEMPLATE_ENTRIES: TEMPLATE_ENTRIES,
    WARMUP: WARMUP, LIBRARY: LIBRARY, RESOURCES: RESOURCES
  };
})();
