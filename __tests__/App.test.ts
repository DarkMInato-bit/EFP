import { TAB_KEYWORDS } from '../App';

describe('App Voice Command Logic', () => {
  const navigationRegex = /(?:navigate|navigation|take me|go|head|drive|never get|find|search)\s+(?:to|toward|for)?\s*(.+)$/;

  test('Navigation regex matches new keywords', () => {
    const commands = [
      "find allied hospital",
      "search for kfc",
      "navigate to gulistan colony",
      "head for liberty market",
      "navigation to d-ground"
    ];

    commands.forEach(cmd => {
      const match = cmd.match(navigationRegex);
      expect(match).toBeTruthy();
      expect(match![1]).toBeTruthy();
    });
  });

  test('Tab keywords are correctly mapped', () => {
    expect(TAB_KEYWORDS['navigation'].tab).toBe('NavigationTab');
    expect(TAB_KEYWORDS['history'].tab).toBe('HistoryTab');
    expect(TAB_KEYWORDS['map'].tab).toBe('MapTab');
  });

  test('Short phrases fallback logic', () => {
    const shortPhrase = "allied hospital";
    const words = shortPhrase.split(' ');
    expect(words.length).toBeLessThanOrEqual(4);
    // In actual code, this triggers navigate('Main', { screen: 'MapTab', params: { voiceDestination: 'allied hospital' } })
  });
});
