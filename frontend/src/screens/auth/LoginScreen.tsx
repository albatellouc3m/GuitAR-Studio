import React, { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, SafeAreaView,
  ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Svg, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { authService } from '../../api/authService';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/TextInput';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import type { AuthStackParamList } from '../../types/navigation';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

function LogoStar() {
  return (
    <Svg width={72} height={72} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="lgStar" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#F2B263" />
          <Stop offset="100%" stopColor="#731425" />
        </LinearGradient>
      </Defs>
      <Path
        d="M50 4 L60 32 L92 36 L68 58 L76 92 L50 76 L24 92 L32 58 L8 36 L40 32 Z"
        fill="url(#lgStar)"
      />
    </Svg>
  );
}

export function LoginScreen() {
  const nav = useNavigation<Nav>();
  const setAuth = useAuthStore(s => s.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (!email || !password) { setError('Introduce tu email y contraseña.'); return; }
    setLoading(true);
    try {
      const { access_token } = await authService.login(email, password);
      const user = await authService.me(access_token);
      await setAuth(user, access_token);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        setError('Email o contraseña incorrectos.');
      } else if (!status) {
        setError('No se puede conectar al servidor. Comprueba tu conexión.');
      } else {
        setError('Algo ha ido mal. Inténtalo de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <StarBackdrop />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo */}
          <View style={styles.logoArea}>
            <LogoStar />
            <Text style={styles.logoText}>GuitarAR</Text>
            <Text style={styles.tagline}>Aprende guitarra con IA</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Iniciar sesión</Text>

            <View style={styles.form}>
              <TextInput
                label="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                returnKeyType="next"
                placeholder="tu@email.com"
              />
              <TextInput
                label="Contraseña"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={submit}
                placeholder="········"
                error={error || undefined}
              />
            </View>

            <View style={styles.actions}>
              <Button label={loading ? 'Entrando…' : 'Entrar'} onPress={submit} loading={loading} />
              <TouchableOpacity onPress={() => nav.navigate('Register')} activeOpacity={0.75} style={styles.switchLink}>
                <Text style={styles.switchText}>
                  ¿No tienes cuenta? <Text style={styles.switchAccent}>Regístrate</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#100E11' },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 32 },

  logoArea: { alignItems: 'center', marginBottom: 36 },
  logoText: { fontFamily: 'System', fontWeight: '800', fontSize: 34, color: '#F2E6C2', marginTop: 12, letterSpacing: 2 },
  tagline:  { fontFamily: 'System', fontSize: 13, color: '#8C8884', marginTop: 4 },

  card: {
    backgroundColor: '#1A1718', borderRadius: 28, borderWidth: 1, borderColor: '#2A2526',
    padding: 24,
  },
  cardTitle: { fontFamily: 'System', fontWeight: '700', fontSize: 22, color: '#F2E6C2', marginBottom: 20 },

  form:    { gap: 14 },
  actions: { marginTop: 20, gap: 12 },

  switchLink: { alignItems: 'center', paddingVertical: 4 },
  switchText: { fontFamily: 'System', fontSize: 14, color: '#8C8884' },
  switchAccent: { color: '#F2B263', fontWeight: '600' },
});
