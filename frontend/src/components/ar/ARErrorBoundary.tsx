import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../utils/constants';

interface State { hasError: boolean }
interface Props { onBack: () => void; children: React.ReactNode }

export class ARErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.center}>
          <Text style={styles.title}>ARCore no disponible</Text>
          <Text style={styles.body}>
            Este dispositivo no soporta la Realidad Aumentada de GuitarAR.{'\n\n'}
            Comprueba que Google Play Services para AR está instalado,
            o prueba en un dispositivo ARCore compatible.
          </Text>
          <TouchableOpacity style={styles.btn} onPress={this.props.onBack} activeOpacity={0.8}>
            <Text style={styles.btnText}>Volver</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  center: {
    flex: 1, backgroundColor: COLORS.bg,
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },
  title: { color: COLORS.gold, fontSize: 22, fontWeight: '700', marginBottom: 16, textAlign: 'center' },
  body: { color: COLORS.cream, fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  btn: {
    backgroundColor: 'rgba(242,178,99,0.15)',
    borderRadius: 12, paddingHorizontal: 28, paddingVertical: 12,
    borderWidth: 1, borderColor: COLORS.gold,
  },
  btnText: { color: COLORS.gold, fontWeight: '700', fontSize: 15 },
});
