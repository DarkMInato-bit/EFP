import { theme } from '../styles/theme/theme';

export const useAppTheme = () => {
    return {
        ...theme.light,
        isDark: false,
    };
};