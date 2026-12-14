import { voiceSupported } from './voice';

export function getModes(settings) {
  const canTalk = voiceSupported();
  return {
    standard: { label: 'Standard', blurb: `${settings.roundLength} problems. Take your time.`, color: '#00897B' },
    speed: { label: 'Speed', blurb: `How many can you get in ${settings.speedSeconds} seconds?`, color: '#E53935' },
    choice: { label: 'Multiple Choice', blurb: 'Tap the right answer.', color: '#3949AB' },
    listen: {
      label: '🎧 Listen',
      blurb: canTalk ? 'I say the problem. You say the answer.' : 'I say the problem. You type the answer.',
      color: '#6D4C41',
    },
  };
}
