import { StyleSheet } from 'react-native';
import { COLORS } from '../../theme/theme';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#000', // Camera view background is usually black
  },
  cameraView: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingVertical: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 25,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
    flex: 1,
  },
  speakerIcon: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 8,
    marginLeft: 10,
  },
  footer: {
    paddingHorizontal: 25,
    paddingVertical: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginHorizontal: 25,
    marginBottom: 110, // Higher for floating navbar
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  instructionText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textDark,
    textAlign: 'center',
  },
});

export default styles;