import React, { createContext, useContext, useState, useEffect } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { getSessionEmail, getMetadata, setMetadata } from '../database/userDatabase';
import TTSService from '../utils/TTSService';
import { navigate } from '../utils/NavigationService';
import VoiceCommandService from '../utils/VoiceCommandService';

export interface WalkthroughStep {
  title: string;
  description: string;
  speechText: string;
  tabName: string | null;
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    title: "Meet Aya Your Voice Guide",
    description: "This app is fully voice-controlled. Your assistant is called Aya. Say \"Aya\" at any time to wake her up, then speak your command. You never need to tap anything just talk naturally.",
    speechText: "Hi! I'm Aya, your personal guide inside See Beyond Sight. You can talk to me anytime. Just say my name Aya and I'll wake up and listen for your command. Let's walk through every screen so you know exactly what to say.",
    tabName: null,
  },
  {
    title: "Dashboard Your Home Base",
    description: "This is the Dashboard. From here you can launch features with your voice:\n\nSay \"Aya\" then \"open map\" to go to the Guided Map\nSay \"Aya\" then \"open navigation\" to start the Live Assistant camera\nSay \"Aya\" then \"open history\" to see your past trips\nSay \"Aya\" then \"open profile\" to go to your settings",
    speechText: "This is your Dashboard, the home screen. From here, say Aya, then say: open map, open navigation, open history, or open profile. Each command takes you directly to that screen.",
    tabName: "HomeTab",
  },
  {
    title: "Guided Map Navigate Anywhere",
    description: "Use the Guided Map to search for any destination and get a safe walking route.\n\nSay \"Aya\" then \"Find\" then \"Allied Hospital\" to start a route\nSay \"Aya\" then \"find pharmacy\" to search for a nearby place\nSay \"Aya\" then \"start navigation\" once a route is shown to begin turn by turn guidance",
    speechText: "This is the Guided Map. Say Aya, then say find, followed by your destination — for example, find and then Allied Hospital. Once the route appears, say Aya, then start navigation, and I will guide you step by step.",
    tabName: "MapTab",
  },
  {
    title: "Obstacle Detection",
    description: "The Live Assistant uses your camera in real time to detect obstacles and warn you before collisions.\n\nSay \"Aya\" then \"open navigation\" to activate the camera\nAya will automatically speak warnings like \"obstacle ahead\" or \"clear path\"\nKeep the camera facing forward while walking for best results",
    speechText: "This is the Live Assistant. It watches through your camera and warns you about obstacles automatically. Simply say Aya, then open navigation, and keep your phone camera facing forward. I will tell you when something is in your way.",
    tabName: "NavigationTab",
  },
  {
    title: "Travel History Your Past Trips",
    description: "Every trip you take is saved here automatically. You can review your destinations, distances, and travel dates.\n\n Say \"Aya\" then \"open history\" to come here at any time\nNo additional commands needed history updates automatically after each trip",
    speechText: "This is your Travel History. Every walk you take is automatically saved here. Just say Aya, then open history, to come back and check your past trips anytime.",
    tabName: "HistoryTab",
  },
  {
    title: "Profile Screen",
    description: "Manage your account and preferences here.\n\nSay \"Aya\" then \"open profile\" to come here anytime\nTap Personal Info to update your name or password\nTap Replay App Tour to hear this guide again\nTap Sign Out to log out safely\n\nYou are all set! Just remember say Aya, then your command.",
    speechText: "This is your Profile screen. You can update your account, replay this tour anytime, or sign out. And that's everything! Just remember say Aya to wake me up, then tell me what you want to do. I'm always here to help you.",
    tabName: "ProfileTab",
  },
];

interface WalkthroughContextType {
  isWalkthroughActive: boolean;
  currentStep: number;
  steps: WalkthroughStep[];
  startWalkthrough: () => void;
  nextStep: () => void;
  prevStep: () => void;
  skipWalkthrough: () => void;
  finishWalkthrough: () => void;
  checkAndTriggerFirstTime: () => Promise<boolean>;
}

const WalkthroughContext = createContext<WalkthroughContextType | undefined>(undefined);

export const WalkthroughProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isWalkthroughActive, setIsWalkthroughActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // Sync walkthrough active state to VoiceCommandService
  useEffect(() => {
    VoiceCommandService.setWalkthroughActive(isWalkthroughActive);
  }, [isWalkthroughActive]);

  // Handle voice commands during the walkthrough
  useEffect(() => {
    if (!isWalkthroughActive) return;

    console.log('[WalkthroughContext] Registering walkthrough voice commands listener. Current step:', currentStep);
    const subscription = DeviceEventEmitter.addListener('onVoiceCommand', (command: string) => {
      const lower = command.toLowerCase().trim();
      console.log('[WalkthroughContext] Received voice command:', lower);

      if (lower.includes('help')) {
        TTSService.speak("You are currently in the app tour. Say next to proceed, back to go back, or skip to exit the tour.");
        return;
      }

      if (lower.includes('next') || lower.includes('continue')) {
        nextStep();
      } else if (lower.includes('back') || lower.includes('previous')) {
        prevStep();
      } else if (lower.includes('skip') || lower.includes('cancel') || (lower.includes('stop') && !lower.includes('navigation'))) {
        skipWalkthrough();
      } else if (lower.includes('finish') || lower.includes('done') || lower.includes('complete') || lower.includes('end')) {
        if (currentStep === WALKTHROUGH_STEPS.length - 1) {
          finishWalkthrough();
        } else {
          nextStep();
        }
      }
    });

    return () => {
      console.log('[WalkthroughContext] Cleaning up walkthrough voice commands listener.');
      subscription.remove();
    };
  }, [isWalkthroughActive, currentStep]);

  // Trigger TTS voice announcement for the current step
  const speakCurrentStep = (stepIndex: number) => {
    const step = WALKTHROUGH_STEPS[stepIndex];
    if (step) {
      TTSService.speak(step.speechText, 'critical');
    }
  };

  // Switch to the relevant tab if specified
  const navigateToStepTab = (stepIndex: number) => {
    const step = WALKTHROUGH_STEPS[stepIndex];
    if (step && step.tabName) {
      navigate('Main', { screen: step.tabName });
    }
  };

  const startWalkthrough = () => {
    setCurrentStep(0);
    setIsWalkthroughActive(true);
    // Add a slight delay before speaking the initial step so it plays clearly after screen transitions and modal animations
    setTimeout(() => {
      speakCurrentStep(0);
    }, 800);
  };

  const nextStep = () => {
    if (currentStep < WALKTHROUGH_STEPS.length - 1) {
      const nextIndex = currentStep + 1;
      setCurrentStep(nextIndex);
      navigateToStepTab(nextIndex);
      // Introduce a slight delay before speaking so the screen transition resolves
      setTimeout(() => {
        speakCurrentStep(nextIndex);
      }, 500);
    } else {
      finishWalkthrough();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      const prevIndex = currentStep - 1;
      setCurrentStep(prevIndex);
      navigateToStepTab(prevIndex);
      setTimeout(() => {
        speakCurrentStep(prevIndex);
      }, 500);
    }
  };

  const skipWalkthrough = async () => {
    setIsWalkthroughActive(false);
    TTSService.stop();
    TTSService.speak("Tour skipped. You can replay this anytime by going to your Profile and tapping Replay App Tour. Just say Aya anytime you need help.", 'normal');

    // Save completion state in database so it doesn't auto-prompt again
    try {
      const email = await getSessionEmail();
      if (email) {
        await setMetadata(email, "hasSeenWalkthrough", "true");
      }
    } catch (e) {
      console.warn("Failed to save walkthrough state on skip", e);
    }
  };

  const finishWalkthrough = async () => {
    setIsWalkthroughActive(false);
    TTSService.stop();
    TTSService.speak("You're all set! Just say Aya anytime to wake me up, then speak your command. I'm always here to help you navigate safely.", 'normal');

    // Navigate back to Dashboard after a moment so TTS begins before the transition
    setTimeout(() => {
      navigate('Main', { screen: 'HomeTab' });
    }, 600);

    try {
      const email = await getSessionEmail();
      if (email) {
        await setMetadata(email, "hasSeenWalkthrough", "true");
      }
    } catch (e) {
      console.warn("Failed to save walkthrough state on finish", e);
    }
  };


  const checkAndTriggerFirstTime = async (): Promise<boolean> => {
    try {
      const email = await getSessionEmail();
      if (email) {
        const hasSeen = await getMetadata(email, "hasSeenWalkthrough");
        if (hasSeen !== "true") {
          startWalkthrough();
          return true;
        }
      }
    } catch (err) {
      console.warn("Error checking walkthrough first time:", err);
    }
    return false;
  };

  return (
    <WalkthroughContext.Provider
      value={{
        isWalkthroughActive,
        currentStep,
        steps: WALKTHROUGH_STEPS,
        startWalkthrough,
        nextStep,
        prevStep,
        skipWalkthrough,
        finishWalkthrough,
        checkAndTriggerFirstTime,
      }}
    >
      {children}
    </WalkthroughContext.Provider>
  );
};

export const useWalkthrough = () => {
  const context = useContext(WalkthroughContext);
  if (context === undefined) {
    throw new Error('useWalkthrough must be used within a WalkthroughProvider');
  }
  return context;
};