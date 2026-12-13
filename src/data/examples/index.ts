import { phases } from '../roadmapData.ts';
import { basics, basicsVideos } from './basics.ts';
import { language, languageVideos } from './language.ts';
import { advanced, advancedVideos } from './advanced.ts';

export const examples = { ...basics, ...language, ...advanced };
export const lectures = [...basicsVideos, ...languageVideos, ...advancedVideos].map(video => ({
  ...video, format: 'Video' as const, key: video.phaseId,
  phase: phases.find(phase => phase.id === video.phaseId)!,
}));
