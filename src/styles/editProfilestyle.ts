import { StyleSheet } from 'react-native';
import { COLORS } from './globalStyles';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    paddingTop: 50,
    backgroundColor: 'rgba(240, 240, 240, 0.9)', // Mock gradient background
  },
  header: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 20,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 10,
  },
  name: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 15,
  },
  editButton: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  editButtonText: {
    color: COLORS.primary,
    fontWeight: '600',
    marginLeft: 5,
  },
  formCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 20,
    padding: 25,
    marginHorizontal: 20,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
    height: 50,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    color: COLORS.textDark,
    fontSize: 16,
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 15,
    marginTop: 10,
  },
  confirmButtonText: {
    color: COLORS.textLight,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
});

export default styles;