import React, { useRef } from 'react';
import { TextInput, TextInputProps, TouchableWithoutFeedback, View, StyleSheet } from 'react-native';
import TTSService from '../utils/TTSService';

interface AccessibleInputProps extends TextInputProps {
    label: string;
}

const AccessibleInput: React.FC<AccessibleInputProps> = ({ label, style, onFocus, ...props }) => {
    const lastTap = useRef<number>(0);
    const inputRef = useRef<TextInput>(null);
    const DOUBLE_TAP_DELAY = 500;

    const handlePress = () => {
        const now = Date.now();
        if (now - lastTap.current < DOUBLE_TAP_DELAY) {
            // Double tap: Allow editing
            inputRef.current?.focus();
        } else {
            // Single tap: Announce
            TTSService.speak(label);
        }
        lastTap.current = now;
    };

    const flatStyle = (StyleSheet.flatten(style) || {}) as any;

    // Divide styles into container and text properties
    const containerStyle: any = {};
    const textStyle: any = {};

    const containerProps = [
        'backgroundColor', 'borderRadius', 'borderWidth', 'borderColor',
        'height', 'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight',
        'marginHorizontal', 'marginVertical', 'flex', 'width', 'alignSelf', 'opacity'
    ];

    Object.keys(flatStyle).forEach(key => {
        if (containerProps.includes(key)) {
            containerStyle[key] = flatStyle[key];
        } else {
            textStyle[key] = flatStyle[key];
        }
    });

    return (
        <TouchableWithoutFeedback onPress={handlePress}>
            <View style={containerStyle} pointerEvents="box-only">
                <TextInput
                    ref={inputRef}
                    accessibilityLabel={label}
                    style={[{ flex: 1, paddingHorizontal: flatStyle.paddingHorizontal || flatStyle.padding || 0 }, textStyle]}
                    pointerEvents="none"
                    {...props}
                />
            </View>
        </TouchableWithoutFeedback>
    );
};

export default AccessibleInput;
