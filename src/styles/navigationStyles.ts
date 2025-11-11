import { StyleSheet } from 'react-native';
import { COLORS } from './globalStyles';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#000', // Camera view background is usually black
  },
  cameraView: {
    ...StyleSheet.absoluteFillObject,
    // In a real app, this would be a <Camera> component
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textLight,
  },
  speakerIcon: {
    padding: 10,
  },
  footer: {
    paddingHorizontal: 20,
    marginBottom: 100, // Above the nav bar
  },
  instructionText: {
    fontSize: 20,
    fontWeight: '500',
    color: COLORS.textLight,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
});

export default styles;