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

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

function LogoStar() {
  return (
    <Svg width={56} height={56} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="regStar" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#F2B263" />
          <Stop offset="100%" stopColor="#731425" />
        </LinearGradient>
      </Defs>
      <Path
        d="M50 4 L60 32 L92 36 L68 58 L76 92 L50 76 L24 92 L32 58 L8 36 L40 32 Z"
        fill="url(#regStar)"
      />
    </Svg>
  );
}

export function RegisterScreen() {
  const nav     = useNavigation<Nav>();
  const setAuth = useAuthStore(s => s.setAuth);

  const [username, setUsername] = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const submit = async () => {
    setError('');
    if (!email || !password) { setError('Rellena email y contraseña.'); return; }
    if (password !== confirm) { setError('Las contraseñas no coinciden.'); return; }
    if (password.length < 8)  { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    if (username && username.trim().length < 2) {
      setError('El nombre de usuario debe tener al menos 2 caracteres.');
      return;
    }

    setLoading(true);
    try {
      await authService.register(email, password, username.trim() || undefined);
      const { access_token } = await authService.login(email, password);
      const user = await authService.me(access_token);
      await setAuth(user, access_token);
    } catch (err: unknown) {
      const st   = (err as { response?: { status?: number; data?: { detail?: string } } })?.response;
      const code = st?.status;
      const detail = st?.data?.detail ?? '';
      if (code === 409) {
        setError(detail.includes('Username') ? 'Ese nombre de usuario ya existe.' : 'Este email ya está registrado.');
      } else if (!code) {
        setError('No se puede conectar al servidor. Comprueba tu conexión.');
      } else {
        setError('El registro ha fallado. Inténtalo de nuevo.');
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
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Crear cuenta</Text>
            <Text style={styles.cardSub}>Únete y empieza a aprender guitarra</Text>

            <View style={styles.form}>
              <TextInput
                label="Nombre de usuario (opcional)"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                placeholder="@tunombre"
              />
              <TextInput
                label="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="tu@email.com"
              />
              <TextInput
                label="Contraseña"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="Mínimo 8 caracteres"
              />
              <TextInput
                label="Confirmar contraseña"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                placeholder="········"
                error={error || undefined}
                onSubmitEditing={submit}
              />
            </View>

            <View style={styles.actions}>
              <Button label={loading ? 'Creando cuenta…' : 'Registrarse'} onPress={submit} loading={loading} />
              <TouchableOpacity onPress={() => nav.goBack()} activeOpacity={0.75} style={styles.switchLink}>
                <Text style={styles.switchText}>
                  ¿Ya tienes cuenta? <Text style={styles.switchAccent}>Inicia sesión</Text>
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

  logoArea: { alignItems: 'center', marginBottom: 28 },
  logoText: { fontFamily: 'System', fontWeight: '800', fontSize: 28, color: '#F2E6C2', marginTop: 10, letterSpacing: 2 },

  card: {
    backgroundColor: '#1A1718', borderRadius: 28, borderWidth: 1, borderColor: '#2A2526',
    padding: 24,
  },
  cardTitle: { fontFamily: 'System', fontWeight: '700', fontSize: 22, color: '#F2E6C2', marginBottom: 4 },
  cardSub:   { fontFamily: 'System', fontSize: 13, color: '#8C8884', marginBottom: 20 },

  form:    { gap: 14 },
  actions: { marginTop: 20, gap: 12 },

  switchLink:   { alignItems: 'center', paddingVertical: 4 },
  switchText:   { fontFamily: 'System', fontSize: 14, color: '#8C8884' },
  switchAccent: { color: '#F2B263', fontWeight: '600' },
});
