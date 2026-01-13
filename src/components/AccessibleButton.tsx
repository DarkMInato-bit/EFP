import React, { useCallback } from 'react';
import { TouchableOpacity, TouchableOpacityProps, Text, StyleSheet } from 'react-native';
// import TTSService from '../utils/TTSService'; // TTSService removed

interface AccessibleButtonProps extends TouchableOpacityProps {
    label: string;
    children?: React.ReactNode;
}

const AccessibleButton: React.FC<AccessibleButtonProps> = ({ label, onPress, children, style, ...props }) => {
    // const lastTap = React.useRef<number>(0); // Double tap logic removed
    // const DOUBLE_TAP_DELAY = 500; // Double tap logic removed

    const handlePress = useCallback((event: any) => {
        // TTSService removed
        if (onPress) onPress(event);
    }, [onPress]); // label is not needed in dependencies if not used in the callback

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
