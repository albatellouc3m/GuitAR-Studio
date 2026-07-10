import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { COLORS } from '../../utils/constants';

interface Props extends TextInputProps {
  label?: string;
  error?: string;
}

export function TextInput({ label, error, style, ...rest }: Props) {
  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <RNTextInput
        style={[styles.input, error && styles.inputError, style]}
        placeholderTextColor={COLORS.textDim}
        {...rest}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { fontSize: 13, color: COLORS.textDim, fontWeight: '600', fontFamily: 'System' },
  input: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 18,
    color: COLORS.text,
    fontSize: 15,
    fontFamily: 'System',
    fontWeight: '500',
  },
  inputError: { borderColor: COLORS.error },
  error: { fontSize: 12, color: COLORS.error, fontFamily: 'System' },
});
