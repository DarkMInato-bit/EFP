import React from 'react';
import { TextInput, TextInputProps, View, StyleSheet } from 'react-native';
import { TYPOGRAPHY, SPACING } from '../styles/theme/theme';
// import TTSService from '../utils/TTSService';
import { useTheme } from '../context/ThemeContext';

interface AccessibleInputProps extends TextInputProps {
    label: string;
}

const AccessibleInput: React.FC<AccessibleInputProps> = ({ label, style, onFocus, ...props }) => {
    // Single tap interaction logic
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
        <View style={containerStyle}>
            <TextInput
                accessibilityLabel={label}
                style={[{ flex: 1, paddingHorizontal: flatStyle.paddingHorizontal || flatStyle.padding || 0 }, textStyle]}
                onFocus={onFocus}
                {...props}
            />
        </View>
    );
};

export default AccessibleInput;
