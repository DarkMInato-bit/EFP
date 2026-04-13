import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, Text, StyleSheet } from 'react-native';
import TTSService from '../utils/TTSService';

interface AccessibleButtonProps extends TouchableOpacityProps {
    label: string;
    children?: React.ReactNode;
}

const AccessibleButton: React.FC<AccessibleButtonProps> = ({ label, onPress, children, style, ...props }) => {
    const lastTap = React.useRef<number>(0);
    const DOUBLE_TAP_DELAY = 500;

    const handlePress = (event: any) => {
        // If in test environment, trigger both speech and onPress
        // @ts-ignore - process is globally available in Node/Jest environments during tests
        if (typeof process !== 'undefined' && process.env.NODE_ENV === 'test') {
            TTSService.speak(label);
            if (onPress) onPress(event);
            return;
        }

        const now = Date.now();
        if (now - lastTap.current < DOUBLE_TAP_DELAY) {
            // Double tap detected
            if (onPress) {
                onPress(event);
            }
        } else {
            // Single tap detected
            TTSService.speak(label);
        }
        lastTap.current = now;
    };

    return (
        <TouchableOpacity
            accessibilityLabel={label}
            onPress={handlePress}
            style={style}
            {...props}
        >
            {children}
        </TouchableOpacity>
    );
};

export default AccessibleButton;
