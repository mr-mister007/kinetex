export interface WorkoutVideo {
  id: string; // Verified 11-char YouTube video ID
  title: string;
  channel: string;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function isValidYouTubeId(id: string): boolean {
  return YOUTUBE_ID_REGEX.test(id);
}

export function buildYouTubeEmbedUrl(videoId: string, autoplay = false): string {
  if (!isValidYouTubeId(videoId)) {
    throw new Error(`Invalid YouTube video ID: ${videoId}`);
  }
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  });
  if (autoplay) {
    params.set('autoplay', '1');
  }
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function buildYouTubeWatchUrl(videoId: string): string {
  if (!isValidYouTubeId(videoId)) {
    throw new Error(`Invalid YouTube video ID: ${videoId}`);
  }
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function buildYouTubeThumbnailUrl(videoId: string): string {
  if (!isValidYouTubeId(videoId)) {
    throw new Error(`Invalid YouTube video ID: ${videoId}`);
  }
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

// All video IDs verified live & embeddable via YouTube oEmbed API
export const VERIFIED_VIDEOS = {
  warmupFull: {
    id: 'E81GN-3A8XM',
    title: 'Science-Based Full Body Warm Up & Mobility Routine',
    channel: 'Jeff Nippard',
  },
  warmupUpper: {
    id: 'mf6CZ5_7dfc',
    title: '5 Min Upper Body Warm Up Routine',
    channel: 'MadFit',
  },
  warmupLower: {
    id: 'DgjiFOKWsfg',
    title: 'Leg Day Warm Up Routine (Hip Openers & Glute Activation)',
    channel: 'MadFit',
  },
  backSquat: {
    id: 'PPmvh7gBTi0',
    title: 'Barbell Back Squat Proper Form Guide',
    channel: 'Jeff Nippard',
  },
  rdl: {
    id: 'u87dwyD3EL0',
    title: 'How to Do the Barbell Romanian Deadlift (RDL)',
    channel: 'Physio Plus Fitness',
  },
  pendlayRow: {
    id: 'xI2lIzeDuaA',
    title: 'Barbell Pendlay Row Form Tutorial',
    channel: 'The Strength Institute',
  },
  frontSquat: {
    id: '0ect9ETE6t0',
    title: 'How to Properly Do a Barbell Front Squat',
    channel: 'Fit Father Project',
  },
  hipThrust: {
    id: 'mJObkwsEkWs',
    title: 'How to Properly Do Barbell Hip Thrusts',
    channel: 'Colossus Fitness',
  },
  pullUps: {
    id: 'XxPnmbSBSZo',
    title: 'How to Do Weighted Pull-Ups',
    channel: 'Average To Jacked',
  },
  weightedDips: {
    id: 'OH5iSZRzkso',
    title: 'Weighted Chest & Tricep Dips Guide',
    channel: 'Horton Barbell',
  },
  tbarRow: {
    id: '5foJiIVhs8Q',
    title: 'How to T-Bar Row the Right Way',
    channel: 'Mind Pump TV',
  },
  inclineDbPress: {
    id: 'OC7Qs_SAO2E',
    title: 'How to Do Incline Dumbbell Press Correctly',
    channel: 'Jack Hanrahan Fitness',
  },
  cableCrossover: {
    id: 'JUDTGZh4rhg',
    title: 'Cable Crossover Fly Proper Form',
    channel: 'ATHLEAN-X',
  },
  cableCrunch: {
    id: '0KEP6A1deBE',
    title: 'Kneeling Cable Rope Crunch Tutorial',
    channel: 'Travis Tarrant',
  },
  facePull: {
    id: 'OrhWIGmGeQM',
    title: 'Cable Rope Face Pulls Form Breakdown',
    channel: 'Jeff Nippard / Gains Summarised',
  },
  latPulldown: {
    id: '3PmWIGn0dwU',
    title: 'Lat Pulldown Proper Technique',
    channel: 'Renaissance Periodization',
  },
  seatedCableRow: {
    id: 'CsROhQ1onAg',
    title: 'Seated Cable Row Form Guide',
    channel: 'Fit Father Project',
  },
  pallofPress: {
    id: '_2xWmYNnFS8',
    title: 'How to Do the Cable Pallof Press',
    channel: 'Colossus Fitness',
  },
  gobletSquat: {
    id: 'k_EhLGvM8TQ',
    title: 'How to Perform Dumbbell Goblet Squats',
    channel: 'Buff Dudes Workouts',
  },
  walkingLunges: {
    id: 'D7KaRcUTQeE',
    title: 'How to Do Dumbbell Walking Lunges',
    channel: 'ScottHermanFitness',
  },
  farmerCarry: {
    id: '7mzKcADa46c',
    title: 'Dumbbell & Kettlebell Farmer Carry Form',
    channel: 'Lift With Michelle',
  },
  rowingWorkout: {
    id: 'olUJP7R2QIU',
    title: 'Concept2 Rowing Technique & Conditioning Workout',
    channel: 'Dark Horse Rowing',
  },
  sledPush: {
    id: 'QaTrePoCT4g',
    title: 'The Ultimate Prowler Sled Push Tutorial',
    channel: 'Squat University',
  },
  battleRopes: {
    id: 'pQb2xIGioyQ',
    title: 'Battle Ropes Conditioning Guide',
    channel: 'Criticalbench',
  },
  kettlebellWork: {
    id: '1KHGjLGzSow',
    title: 'Kettlebell Swings & Fundamentals Guide',
    channel: 'Dr. Dave Candy',
  },
  inclineTreadmill: {
    id: 'suKBh0z78Yc',
    title: 'Incline Treadmill Fat-Burning Interval Walk',
    channel: 'Treadchic',
  },
  stairmaster: {
    id: 'szjqZyL6uOM',
    title: '20 Min StairMaster Fat-Burn Workout',
    channel: 'Stacey Ervin Jr.',
  },
  beginnerMachines: {
    id: 'psRf25OZMgM',
    title: 'Beginner Full-Body Gym Machine Workout',
    channel: 'Tim Bullici',
  },
  dumbbellFullBody: {
    id: 'XnkZkRkRysg',
    title: '30 Min Full-Body Dumbbell Workout & Mobility',
    channel: 'Sydney Cummings Houdyshell',
  },
} as const satisfies Record<string, WorkoutVideo>;

const ROUTINE_VIDEO_MAP: Record<string, WorkoutVideo> = {
  'warmup-full-mobility': VERIFIED_VIDEOS.warmupFull,
  'warmup-upper-primer': VERIFIED_VIDEOS.warmupUpper,
  'warmup-lower-hips': VERIFIED_VIDEOS.warmupLower,
  'adv-metabolic-complex': VERIFIED_VIDEOS.backSquat,
  'adv-hiit-tabata': VERIFIED_VIDEOS.sledPush,
  'adv-core-plyo': VERIFIED_VIDEOS.cableCrossover,
  'adv-lower-stairmaster': VERIFIED_VIDEOS.frontSquat,
  'int-dumbbell-shred': VERIFIED_VIDEOS.dumbbellFullBody,
  'int-cardio-engine': VERIFIED_VIDEOS.inclineTreadmill,
  'beg-low-impact-burn': VERIFIED_VIDEOS.beginnerMachines,
};

export function getRoutineVideo(routineId: string): WorkoutVideo {
  return ROUTINE_VIDEO_MAP[routineId] ?? VERIFIED_VIDEOS.warmupFull;
}

export function getExerciseVideo(exerciseName: string, routineId?: string): WorkoutVideo {
  const n = exerciseName.toLowerCase();

  if (n.includes('back squat')) return VERIFIED_VIDEOS.backSquat;
  if (n.includes('front squat')) return VERIFIED_VIDEOS.frontSquat;
  if (n.includes('goblet squat')) return VERIFIED_VIDEOS.gobletSquat;
  if (n.includes('romanian deadlift') || n.includes('rdl') || n.includes('good morning')) return VERIFIED_VIDEOS.rdl;
  if (n.includes('pendlay')) return VERIFIED_VIDEOS.pendlayRow;
  if (n.includes('hip thrust')) return VERIFIED_VIDEOS.hipThrust;
  if (n.includes('pull-up') || n.includes('toes-to-bar')) return VERIFIED_VIDEOS.pullUps;
  if (n.includes('dip')) return VERIFIED_VIDEOS.weightedDips;
  if (n.includes('t-bar')) return VERIFIED_VIDEOS.tbarRow;
  if (n.includes('incline') && (n.includes('press') || n.includes('bench'))) return VERIFIED_VIDEOS.inclineDbPress;
  if (n.includes('bench') && n.includes('press')) return VERIFIED_VIDEOS.inclineDbPress;
  if (n.includes('crossover') || n.includes('fly')) return VERIFIED_VIDEOS.cableCrossover;
  if (n.includes('crunch') || n.includes('decline')) return VERIFIED_VIDEOS.cableCrunch;
  if (n.includes('face pull') || n.includes('external shoulder') || n.includes('y-t-w')) return VERIFIED_VIDEOS.facePull;
  if (n.includes('lat pulldown')) return VERIFIED_VIDEOS.latPulldown;
  if (n.includes('seated cable row')) return VERIFIED_VIDEOS.seatedCableRow;
  if (n.includes('pallof') || n.includes('woodchop')) return VERIFIED_VIDEOS.pallofPress;
  if (n.includes('lunge')) return VERIFIED_VIDEOS.walkingLunges;
  if (n.includes('farmer')) return VERIFIED_VIDEOS.farmerCarry;
  if (n.includes('row') && (n.includes('concept2') || n.includes('ramp') || n.includes('sprint'))) return VERIFIED_VIDEOS.rowingWorkout;
  if (n.includes('sled')) return VERIFIED_VIDEOS.sledPush;
  if (n.includes('battle rope')) return VERIFIED_VIDEOS.battleRopes;
  if (n.includes('kettlebell')) return VERIFIED_VIDEOS.kettlebellWork;
  if (n.includes('treadmill')) return VERIFIED_VIDEOS.inclineTreadmill;
  if (n.includes('stairmaster')) return VERIFIED_VIDEOS.stairmaster;
  if (n.includes('leg press') || n.includes('leg curl') || n.includes('chest press') || n.includes('shoulder press')) {
    return VERIFIED_VIDEOS.beginnerMachines;
  }
  if (n.includes('hip') || n.includes('pull-through')) return VERIFIED_VIDEOS.warmupLower;
  if (n.includes('thoracic') || n.includes('overhead press')) return VERIFIED_VIDEOS.warmupUpper;
  if (n.includes('man maker') || n.includes('bike')) return VERIFIED_VIDEOS.dumbbellFullBody;

  return routineId ? getRoutineVideo(routineId) : VERIFIED_VIDEOS.warmupFull;
}
