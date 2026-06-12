import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import AppNavigator from "./src/navigation/AppNavigator";
import { ThemeProvider } from "./src/context/ThemeContext";
import { TensorflowProvider } from "./src/context/TensorflowContext";
import VoiceCommandService from "./src/utils/VoiceCommandService";
import { DeviceEventEmitter } from "react-native";
import TTSService from "./src/utils/TTSService";
import { navigationRef, navigate } from "./src/utils/NavigationService";
import { getMetadata } from "./src/database/userDatabase";
import LocationService from "./src/utils/LocationService";
import { WalkthroughProvider } from "./src/context/WalkthroughContext";
import { WalkthroughOverlay } from "./src/components/WalkthroughOverlay";

export const TAB_KEYWORDS: Record<string, { tab: string; phrase: string }> = {
  home: { tab: 'HomeTab', phrase: 'Going home.' },
  map: { tab: 'MapTab', phrase: 'Opening map.' },
  navigation: { tab: 'NavigationTab', phrase: 'Opening navigation.' },
  // NOTE: 'camera' intentionally removed — the word appears in real place names
  // (e.g. "navigate to camera hospital") and was causing false tab switches.
  history: { tab: 'HistoryTab', phrase: 'Opening history.' },
  profile: { tab: 'ProfileTab', phrase: 'Opening your profile.' },
};

const App = () => {
  React.useEffect(() => {
    // Defer both location AND voice service init until AFTER the user has
    // been through the permission screens. Previously LocationService.init
    // ran on app launch and the system permission dialog fired on the
    // splash screen, before the user reached PermissionLocationScreen
    // which is supposed to explain why we need it. Gating both services
    // on the same hasSeenPermissions flag keeps the permission flow
    // consistent — explanation screens first, then system dialogs.
    // @ts-ignore - process is global in tests
    const timer = (typeof process !== 'undefined' && process.env.NODE_ENV === 'test')
      ? null
      : setTimeout(async () => {
        const hasSeenPermissions = await getMetadata(null, "hasSeenPermissions");
        if (hasSeenPermissions === "true") {
          LocationService.init();
          VoiceCommandService.startService();
        }
      }, 500);

    // Listen for wake word/command events if we add them later
    const subscription = DeviceEventEmitter.addListener('onVoiceCommand', (command: string) => {
      console.log('App received voice command:', command);
      if (VoiceCommandService.getIsWalkthroughActive()) {
        console.log('App: Walkthrough is active, ignoring general commands.');
        return;
      }
      handleVoiceCommand(command);
    });

    return () => {
      if (timer) clearTimeout(timer);
      subscription.remove();
      VoiceCommandService.stopService();
    };
  }, []);

  const lastCommandRef = React.useRef({ text: '', time: 0 });

  const handleVoiceCommand = (command: string) => {
    const lowerCommand = command.toLowerCase().trim();
    if (!lowerCommand) return;

    const now = Date.now();

    // Stricter duplicate command prevention (4 seconds)
    if (lowerCommand === lastCommandRef.current.text && now - lastCommandRef.current.time < 4000) {
      console.log('App: Ignoring looping voice command:', lowerCommand);
      return;
    }
    lastCommandRef.current = { text: lowerCommand, time: now };

    if (lowerCommand.includes('help')) {
      const currentRoute = navigationRef.isReady() ? navigationRef.getCurrentRoute() : null;
      const currentScreen = currentRoute ? currentRoute.name : '';
      console.log('App: Help requested for screen:', currentScreen);

      if (currentScreen === 'HomeTab') {
        TTSService.speak("You are on the Dashboard. You can say open map, open navigation, open history, or open profile to navigate. Or, ask me to navigate to a destination directly.");
      } else if (currentScreen === 'MapTab') {
        TTSService.speak("You are on the Guided Map. Say navigate to followed by a destination, like navigate to Allied Hospital. If a route is active, you can also say start navigation to begin guidance.");
      } else if (currentScreen === 'NavigationTab') {
        TTSService.speak("You are on the Live Assistant. Keep your camera facing forward, and I will announce obstacles ahead. You can say open home or open map to return to other screens.");
      } else if (currentScreen === 'HistoryTab') {
        TTSService.speak("You are on your Travel History. Here you can find your past trips. You can say open home or open map to navigate away.");
      } else if (currentScreen === 'ProfileTab') {
        TTSService.speak("You are on the Profile screen. You can say open home to return to the dashboard, or tap replay app tour to hear the guide again.");
      } else {
        TTSService.speak("I can help you navigate. Say open home, open map, open navigation, open history, or open profile to move between screens.");
      }
      return;
    }

    // 0. "start navigation" / "begin navigation" / "let's go now" → tell
    //    MapView to fire its existing Start Navigation flow. Matched BEFORE
    //    the generic tab-keyword loop so "navigation" alone still goes to
    //    the camera tab while "start navigation" launches the route.
    if (
      /\b(start|begin)\b.*\bnavigation\b/.test(lowerCommand) ||
      /\bstart\b.*\b(now|route|going|trip)\b/.test(lowerCommand) ||
      /\b(let'?s|lets)\s+go\b/.test(lowerCommand)
    ) {
      DeviceEventEmitter.emit('startNavigationRequested');
      return;
    }

    // 1. "navigate / go / take me to <place>" — try to extract a destination
    //    phrase. Shortened to allow "navigate <place>" directly.
    //    Added "never get" as a fallback since Vosk often mishears "navigate" as "never get".
    //    Added "navigation" in case Vosk maps "navigate to" to "navigation" due to grammar.
    const navMatch = lowerCommand.match(
      /(?:navigate|navigation|take me|go|head|drive|never get|find|search)\s+(?:to|toward|for)?\s*(.+)$/
    );
    if (navMatch) {
      const place = navMatch[1].trim().replace(/^the\s+/, '');

      // Tab-name short-circuit: "navigate to home" → HomeTab
      // Only match when the *entire* place string equals a tab keyword.
      // Prefix matching (place.startsWith(k + ' ')) was causing commands like
      // "navigate to navigation hospital" to open the NavigationTab instead of
      // geocoding the destination.
      const tabKey = Object.keys(TAB_KEYWORDS).find(k => place === k);
      if (tabKey) {
        const entry = TAB_KEYWORDS[tabKey];
        TTSService.speak(entry.phrase);
        navigate('Main', { screen: entry.tab });
        return;
      }

      // Otherwise: switch to MapTab and tell MapView to geocode + start
      // a route to this place. We pass the destination as a route param
      // so MapView can pick it up even if it's just mounting.
      TTSService.speak(`Finding a route to ${place}.`);
      navigate('Main', {
        screen: 'MapTab',
        params: { voiceDestination: place }
      });
      DeviceEventEmitter.emit('mapVoiceDestination', place);
      return;
    }

    // 2. Bare tab keywords ("open map", "go history", etc.)
    for (const [kw, entry] of Object.entries(TAB_KEYWORDS)) {
      // Avoid matching "navigation to/for/toward" as bare tab switch to camera screen (NavigationTab)
      if (kw === 'navigation' && (lowerCommand.includes('navigation to') || lowerCommand.includes('navigation for') || lowerCommand.includes('navigation toward'))) {
        continue;
      }
      if (lowerCommand.includes(kw)) {
        console.log('App: Switching to tab', entry.tab);
        navigate('Main', { screen: entry.tab });
        return;
      }
    }

    // Fallback: If it's a short phrase and we are in a voice-active state, 
    // treat the entire phrase as a destination.
    if (lowerCommand.split(' ').length <= 4) {
      console.log('App: Assuming pure destination:', lowerCommand);
      navigate('Main', {
        screen: 'MapTab',
        params: { voiceDestination: lowerCommand }
      });
      return;
    }

    console.log('Voice command not recognized for action:', command);
  };

  return (
    <TensorflowProvider>
      <ThemeProvider>
        <NavigationContainer ref={navigationRef}>
          <WalkthroughProvider>
            <AppNavigator />
            <WalkthroughOverlay />
          </WalkthroughProvider>
        </NavigationContainer>
      </ThemeProvider>
    </TensorflowProvider>
  );
};

export default App;