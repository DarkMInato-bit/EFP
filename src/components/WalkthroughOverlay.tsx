import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useWalkthrough } from '../context/WalkthroughContext';
import { useTheme } from '../context/ThemeContext';
import { scale, fontSize, iconSize, borderRadius } from '../utils/responsive';
import { SPACING } from '../styles/theme/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const WalkthroughOverlay: React.FC = () => {
  const {
    isWalkthroughActive,
    currentStep,
    steps,
    nextStep,
    prevStep,
    skipWalkthrough,
    finishWalkthrough,
  } = useWalkthrough();

  const { colors } = useTheme();

  // Animation values
  const overlayFade = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.9)).current;
  const cardTranslateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    if (isWalkthroughActive) {
      // Fade in backdrop
      Animated.timing(overlayFade, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      // Animate card entry
      Animated.parallel([
        Animated.spring(cardScale, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(cardTranslateY, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Fade out backdrop
      Animated.timing(overlayFade, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();

      cardScale.setValue(0.9);
      cardTranslateY.setValue(30);
    }
  }, [isWalkthroughActive, currentStep]);

  if (!isWalkthroughActive) return null;

  const activeStep = steps[currentStep];
  const isIntroStep = currentStep === 0;
  const isLastStep = currentStep === steps.length - 1;

  return (
    <Animated.View
      style={[
        styles.overlayBackdrop,
        {
          opacity: overlayFade,
          backgroundColor: 'rgba(15, 23, 42, 0.85)', // Modern slate-900 background with high opacity for readability
        },
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor="rgba(15, 23, 42, 0.85)" />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>

          {/* Windows-style Retro-Modern Assistant Guide Container */}
          <Animated.View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.primary,
                transform: [
                  { scale: cardScale },
                  { translateY: cardTranslateY }
                ],
                // High contrast shadow
                shadowColor: '#f2f2f2ff',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.45,
                shadowRadius: 16,
                elevation: 12,
              },
              isIntroStep ? styles.introCard : styles.stepCard,
            ]}
          >
            {/* Mascot / Guide Header */}
            <View style={styles.guideHeader}>
              <View style={styles.headerInfo}>
                <Text style={[styles.guideName, { color: colors.textGray }]}>
                  SIGHT-GUIDE ASSISTANT
                </Text>
                <Text style={[styles.guideTitle, { color: colors.textDark }]}>
                  {activeStep.title}
                </Text>
              </View>

              {!isIntroStep && (
                <View style={[styles.stepBadge, { backgroundColor: colors.secondarySurface }]}>
                  <Text style={[styles.stepBadgeText, { color: colors.primary }]}>
                    {currentStep} / {steps.length - 1}
                  </Text>
                </View>
              )}
            </View>

            {/* Description Text */}
            <View style={styles.bodyContent}>
              <Text style={[styles.description, { color: colors.textDark }]}>
                {activeStep.description}
              </Text>

              {/* Instructions or expectations during active walkthrough steps */}
              {!isIntroStep && activeStep.tabName && (
                <View style={[styles.tipsContainer, { backgroundColor: colors.secondarySurface }]}>
                  <MaterialIcons name="info-outline" size={iconSize(18)} color={colors.primary} />
                  <Text style={[styles.tipsText, { color: colors.textGray }]}>
                    Active Tab: <Text style={{ fontWeight: 'bold', color: colors.textDark }}>{activeStep.tabName.replace('Tab', '')}</Text>
                  </Text>
                </View>
              )}
            </View>

            {/* Progress Dots Indicator */}
            {!isIntroStep && (
              <View style={styles.progressContainer}>
                {steps.slice(1).map((_, idx) => {
                  const isActive = idx + 1 === currentStep;
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.progressDot,
                        {
                          backgroundColor: isActive ? colors.primary : colors.border,
                          width: isActive ? scale(16) : scale(8),
                        },
                      ]}
                    />
                  );
                })}
              </View>
            )}

            {/* Controls / Actions footer */}
            <View style={styles.actionsFooter}>
              {isIntroStep ? (
                // Step 0 Intro Actions
                <View style={styles.introButtonsRow}>
                  <TouchableOpacity
                    style={[styles.primaryButton, { backgroundColor: colors.primary }]}
                    onPress={nextStep}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.primaryButtonText}>Start Voice & Visual Tour →</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.skipLink}
                    onPress={skipWalkthrough}
                    activeOpacity={0.6}
                  >
                    <Text style={[styles.skipLinkText, { color: colors.textGray }]}>Skip Tour</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                // Screen Tour Steps Actions
                <View style={styles.tourButtonsRow}>
                  <View style={styles.navButtonsGroup}>
                    {currentStep > 1 && (
                      <TouchableOpacity
                        style={[styles.secondaryButton, { borderColor: colors.border }]}
                        onPress={prevStep}
                        activeOpacity={0.8}
                      >
                        <MaterialIcons name="chevron-left" size={iconSize(20)} color={colors.textDark} />
                        <Text style={[styles.secondaryButtonText, { color: colors.textDark }]}>Back</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={[
                        styles.primaryButton,
                        {
                          backgroundColor: colors.primary,
                          flex: 1,
                          marginLeft: currentStep > 1 ? scale(10) : 0
                        }
                      ]}
                      onPress={isLastStep ? finishWalkthrough : nextStep}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.primaryButtonText}>
                        {isLastStep ? "Finish Tour" : "Next Screen"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={styles.skipLink}
                    onPress={skipWalkthrough}
                    activeOpacity={0.6}
                  >
                    <Text style={[styles.skipLinkText, { color: colors.textGray }]}>Skip Tour</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

          </Animated.View>

        </View>
      </SafeAreaView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlayBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999, // Ensure it sits above tabbar and everything
    justifyContent: 'center',
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(20),
  },
  card: {
    borderRadius: borderRadius(24),
    borderWidth: 2,
    padding: scale(20),
    width: '100%',
    maxWidth: scale(380),
  },
  introCard: {
    alignSelf: 'center',
  },
  stepCard: {
    // Standard step card placement, centered in the lower-middle portion of the screen
    // so the active tab's screen features are partially visible in background
    marginTop: scale(40),
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scale(15),
  },
  mascotContainer: {
    width: scale(52),
    height: scale(52),
    borderRadius: borderRadius(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    marginLeft: scale(12),
  },
  guideName: {
    fontSize: fontSize(10),
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  guideTitle: {
    fontSize: fontSize(20),
    fontWeight: '900',
    marginTop: scale(2),
  },
  stepBadge: {
    paddingHorizontal: scale(10),
    paddingVertical: scale(4),
    borderRadius: borderRadius(12),
  },
  stepBadgeText: {
    fontSize: fontSize(11),
    fontWeight: 'bold',
  },
  bodyContent: {
    marginBottom: scale(15),
  },
  description: {
    fontSize: fontSize(15),
    lineHeight: scale(22),
    opacity: 0.9,
  },
  tipsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: scale(10),
    borderRadius: borderRadius(12),
    marginTop: scale(12),
  },
  tipsText: {
    fontSize: fontSize(12),
    marginLeft: scale(6),
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: scale(20),
  },
  progressDot: {
    height: scale(6),
    borderRadius: borderRadius(3),
    marginHorizontal: scale(3),
  },
  actionsFooter: {
    marginTop: scale(5),
  },
  introButtonsRow: {
    alignItems: 'center',
    width: '100%',
  },
  tourButtonsRow: {
    alignItems: 'center',
    width: '100%',
  },
  navButtonsGroup: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    marginBottom: scale(12),
  },
  primaryButton: {
    width: '100%',
    paddingVertical: scale(14),
    borderRadius: borderRadius(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: fontSize(15),
    fontWeight: 'bold',
  },
  secondaryButton: {
    flexDirection: 'row',
    paddingVertical: scale(13),
    paddingHorizontal: scale(16),
    borderRadius: borderRadius(16),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: fontSize(15),
    fontWeight: '600',
    marginLeft: scale(4),
  },
  skipLink: {
    paddingVertical: scale(5),
  },
  skipLinkText: {
    fontSize: fontSize(13),
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
});