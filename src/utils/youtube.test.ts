import test from 'node:test';
import assert from 'node:assert/strict';
import { WORKOUT_ROUTINES } from '../data/seedData';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeThumbnailUrl,
  buildYouTubeWatchUrl,
  getExerciseVideo,
  getRoutineVideo,
  isValidYouTubeId,
} from './youtube';

test('buildYouTubeEmbedUrl validates IDs and builds privacy-enhanced embed URLs', () => {
  assert.equal(isValidYouTubeId('PPmvh7gBTi0'), true);
  assert.equal(isValidYouTubeId('bad'), false);
  assert.equal(isValidYouTubeId('javascript:alert(1)'), false);

  const url = buildYouTubeEmbedUrl('PPmvh7gBTi0', true);
  assert.ok(url.startsWith('https://www.youtube-nocookie.com/embed/PPmvh7gBTi0?'));
  assert.ok(url.includes('autoplay=1'));

  assert.equal(buildYouTubeWatchUrl('PPmvh7gBTi0'), 'https://www.youtube.com/watch?v=PPmvh7gBTi0');
  assert.equal(buildYouTubeThumbnailUrl('PPmvh7gBTi0'), 'https://i.ytimg.com/vi/PPmvh7gBTi0/hqdefault.jpg');

  assert.throws(() => buildYouTubeEmbedUrl('invalid!id'));
});

test('every workout routine and exercise maps to a valid verified YouTube video', () => {
  assert.ok(WORKOUT_ROUTINES.length >= 10);
  for (const routine of WORKOUT_ROUTINES) {
    const routineVideo = getRoutineVideo(routine.id);
    assert.ok(isValidYouTubeId(routineVideo.id), `Invalid video ID for routine ${routine.id}`);
    assert.ok(routineVideo.title.length > 0);
    assert.ok(routineVideo.channel.length > 0);

    for (const ex of routine.exercises) {
      const exVideo = getExerciseVideo(ex.name, routine.id);
      assert.ok(isValidYouTubeId(exVideo.id), `Invalid video ID for exercise ${ex.name}`);
    }
  }
});
