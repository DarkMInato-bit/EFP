import { theme } from '../styles/theme/theme';

export const useAppTheme = () => {
    // Hardcoded to return light theme as dark mode dependency is being removed
    return {
        ...theme.light,
        isDark: false,
    };
};
