import { afterEach, describe, expect, it } from 'vitest';
import { enqueueScorePatch, getQueuedPatch, readScoreQueue, removeScorePatch, SCORE_QUEUE_KEY } from './offlineQueue';

describe('offlineQueue', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('queues, merges, reads, and removes score patches per match', () => {
    expect(readScoreQueue()).toEqual([]);
    enqueueScorePatch('m1', { score_a: 10, score_b: 8 });
    enqueueScorePatch('m1', { score_a: 12 });
    enqueueScorePatch('m2', { status: 'live' });

    expect(readScoreQueue()).toHaveLength(2);
    expect(getQueuedPatch('m1')?.patch).toEqual({ score_a: 12, score_b: 8 });
    expect(getQueuedPatch('m2')?.patch).toEqual({ status: 'live' });

    removeScorePatch('m1');
    expect(getQueuedPatch('m1')).toBeUndefined();
    expect(readScoreQueue()).toHaveLength(1);

    removeScorePatch('m2');
    expect(window.localStorage.getItem(SCORE_QUEUE_KEY)).toBeNull();
  });

  it('recovers gracefully from corrupt storage JSON', () => {
    window.localStorage.setItem(SCORE_QUEUE_KEY, '{broken');
    expect(readScoreQueue()).toEqual([]);
  });
});
