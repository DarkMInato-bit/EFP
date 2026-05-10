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

const App = () => {
  React.useEffect(() => {
    // Start Always Listening Service with a slight delay to ensure app is fully foregrounded
    // Skip in test environment to avoid lingering timers after teardown
    // @ts-ignore - process is global in tests
    const timer = (typeof process !== 'undefined' && process.env.NODE_ENV === 'test')
      ? null
      : setTimeout(async () => {
        const hasSeenPermissions = await getMetadata(null, "hasSeenPermissions");
        if (hasSeenPermissions === "true") {
          VoiceCommandService.startService();
        }
      }, 2000);

    // Listen for wake word/command events if we add them later
    const subscription = DeviceEventEmitter.addListener('onVoiceCommand', (command: string) => {
      console.log('App received voice command:', command);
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
      TTSService.speak("I can help you with navigation, identifying objects, or checking your history. Say 'go to map' or 'open history' to begin.");
      return;
    }

    // Navigation Commands
    if (lowerCommand.includes('home')) {
      TTSService.speak("Going home.");
      navigate('Main', { screen: 'HomeTab' });
    } else if (lowerCommand.includes('map')) {
      TTSService.speak("Opening map.");
      navigate('Main', { screen: 'MapTab' });
    } else if (
      lowerCommand.includes('navigation') ||
      lowerCommand.includes('navigate') ||
      lowerCommand.includes('camera')
    ) {
      TTSService.speak("Opening navigation.");
      navigate('Main', { screen: 'NavigationTab' });
    } else if (lowerCommand.includes('history')) {
      TTSService.speak("Opening history.");
      navigate('Main', { screen: 'HistoryTab' });
    } else if (lowerCommand.includes('profile')) {
      TTSService.speak("Opening your profile.");
      navigate('Main', { screen: 'ProfileTab' });
    } else {
      console.log('Voice command not recognized for action:', command);
    }
  };

  return (
    <TensorflowProvider>
      <ThemeProvider>
        <NavigationContainer ref={navigationRef}>
          <AppNavigator />
        </NavigationContainer>
      </ThemeProvider>
    </TensorflowProvider>
  );
};

export default App;