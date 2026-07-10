import React, { useCallback, useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Svg, Path } from 'react-native-svg';
import {
  launchCamera,
  launchImageLibrary,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../api/authService';
import { songService } from '../../api/songService';
import { learningService } from '../../api/learningService';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/TextInput';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import { COLORS } from '../../utils/constants';
import type { ProfileStackParamList } from '../../types/navigation';
import type { BadgeOut, UserProgressSummary } from '../../types/learningModels';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Profile'>;

// ── Avatar ──────────────────────────────────────────────────────────────────

function Avatar({
  avatarUrl, initials, size, onPress, loading,
}: {
  avatarUrl: string | null; initials: string; size: number;
  onPress: () => void; loading: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.avatarWrap, { width: size, height: size, borderRadius: size / 2 }]}
    >
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.avatarPlaceholder, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[styles.avatarInitials, { fontSize: size * 0.38 }]}>{initials}</Text>
        </View>
      )}
      <View style={styles.cameraBadge}>
        {loading
          ? <ActivityIndicator size="small" color={COLORS.onGold} />
          : (
            <Svg width={13} height={13} viewBox="0 0 24 24" fill={COLORS.onGold}>
              <Path d="M12 15.2A3.2 3.2 0 1 1 12 8.8a3.2 3.2 0 0 1 0 6.4Z" />
              <Path d="M9 3 7.17 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.17L15 3H9Zm3 14a5 5 0 1 1 0-10 5 5 0 0 1 0 10Z" />
            </Svg>
          )}
      </View>
    </TouchableOpacity>
  );
}

// ── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ── Badge tile ───────────────────────────────────────────────────────────────

function BadgeTile({ badge, onPress }: { badge: BadgeOut; onPress: () => void }) {
  const earned = badge.earned_at !== null;
  return (
    <TouchableOpacity
      style={[styles.badgeTile, !earned && styles.badgeTileDim]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={styles.badgeIcon}>{badge.icon}</Text>
      <Text style={[styles.badgeTitle, !earned && styles.badgeTitleDim]} numberOfLines={1}>
        {badge.title}
      </Text>
      <Text style={styles.badgeDesc} numberOfLines={2}>{badge.description}</Text>
      {earned && <View style={styles.badgeEarnedDot} />}
    </TouchableOpacity>
  );
}

// ── Badge detail modal ────────────────────────────────────────────────────────

function BadgeModal({ badge, onClose }: { badge: BadgeOut; onClose: () => void }) {
  const earned = badge.earned_at !== null;
  const earnedDate = badge.earned_at
    ? new Date(badge.earned_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.modalCard}>
          {/* Earned indicator strip */}
          <View style={[styles.modalStrip, !earned && styles.modalStripDim]} />

          <Text style={styles.modalIcon}>{badge.icon}</Text>
          <Text style={styles.modalTitle}>{badge.title}</Text>
          <Text style={styles.modalDesc}>{badge.description}</Text>

          {earned ? (
            <View style={styles.modalEarnedRow}>
              <View style={styles.modalEarnedDot} />
              <Text style={styles.modalEarnedText}>Desbloqueado el {earnedDate}</Text>
            </View>
          ) : (
            <View style={styles.modalLockedRow}>
              <Text style={styles.modalLockedText}>🔒 Sin desbloquear todavía</Text>
            </View>
          )}

          <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.modalCloseBtnText}>Cerrar</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ── Menu row ─────────────────────────────────────────────────────────────────

function MenuRow({ icon, label, onPress }: { icon: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.menuIcon}>{icon}</View>
      <Text style={styles.menuLabel}>{label}</Text>
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path d="M9 18l6-6-6-6" stroke={COLORS.textDim} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </TouchableOpacity>
  );
}

// ── Screen ───────────────────────────────────────────────────────────────────

export function ProfileScreen() {
  const nav     = useNavigation<Nav>();
  const user    = useAuthStore(s => s.user);
  const logout  = useAuthStore(s => s.logout);
  const setUser = useAuthStore(s => s.setUser);

  const [editMode,      setEditMode]      = useState(false);
  const [draftName,     setDraftName]     = useState(user?.username ?? '');
  const [saveLoading,   setSaveLoading]   = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);

  const [songCount,  setSongCount]  = useState<number | null>(null);
  const [progress,   setProgress]   = useState<UserProgressSummary | null>(null);
  const [badges,     setBadges]     = useState<BadgeOut[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [selectedBadge, setSelectedBadge] = useState<BadgeOut | null>(null);

  // ── Load stats + badges ───────────────────────────────────────────────────

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    const [songsRes, progRes, bdgsRes] = await Promise.allSettled([
      songService.getMySongs(),
      learningService.getProgress(),
      learningService.getBadges(),
    ]);

    if (songsRes.status === 'fulfilled') setSongCount(songsRes.value.length);
    else setSongCount(0);

    if (progRes.status === 'fulfilled') setProgress(progRes.value);

    if (bdgsRes.status === 'fulfilled') setBadges(bdgsRes.value);

    setStatsLoading(false);
  }, []);

  // Reload every time the profile tab comes into focus.
  // useFocusEffect requires a sync callback — call the async fn without returning its Promise.
  useFocusEffect(
    useCallback(() => { loadStats(); }, [loadStats])
  );

  const initials  = (user?.username ?? user?.email ?? '?').charAt(0).toUpperCase();
  const earnedCount = badges.filter((b: BadgeOut) => b.earned_at !== null).length;

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    : '—';

  // ── Save username ─────────────────────────────────────────────────────────

  const saveProfile = useCallback(async () => {
    setSaveLoading(true);
    try {
      const updated = await authService.updateProfile({ username: draftName.trim() || undefined });
      await setUser(updated);
      setEditMode(false);
    } catch (err: any) {
      const detail = err?.response?.data?.detail ?? '';
      Alert.alert('Error', detail.includes('taken') ? 'Ese nombre ya está en uso.' : 'No se pudo guardar.');
    } finally {
      setSaveLoading(false);
    }
  }, [draftName, setUser]);

  // ── Avatar picker ─────────────────────────────────────────────────────────

  const handlePickerResponse = useCallback(async (response: ImagePickerResponse) => {
    if (response.didCancel || response.errorCode) return;
    const asset = response.assets?.[0];
    if (!asset?.base64) return;
    const dataUri = `data:${asset.type ?? 'image/jpeg'};base64,${asset.base64}`;
    setAvatarLoading(true);
    try {
      const updated = await authService.updateProfile({ avatar_url: dataUri });
      await setUser(updated);
    } catch {
      Alert.alert('Error', 'No se pudo actualizar la foto.');
    } finally {
      setAvatarLoading(false);
    }
  }, [setUser]);

  const openCamera  = useCallback(() => {
    launchCamera(
      { mediaType: 'photo', includeBase64: true, quality: 0.7, maxWidth: 400, maxHeight: 400, saveToPhotos: false },
      handlePickerResponse,
    );
  }, [handlePickerResponse]);

  const openGallery = useCallback(() => {
    launchImageLibrary(
      { mediaType: 'photo', includeBase64: true, quality: 0.7, maxWidth: 400, maxHeight: 400 },
      handlePickerResponse,
    );
  }, [handlePickerResponse]);

  const removeAvatar = useCallback(async () => {
    setAvatarLoading(true);
    try {
      const updated = await authService.updateProfile({ avatar_url: '' });
      await setUser(updated);
    } catch {
      Alert.alert('Error', 'No se pudo eliminar la foto.');
    } finally {
      setAvatarLoading(false);
    }
  }, [setUser]);

  const pickAvatar = useCallback(() => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancelar', 'Tomar foto', 'Elegir de la galería', 'Eliminar foto'], destructiveButtonIndex: 3, cancelButtonIndex: 0 },
        idx => { if (idx === 1) openCamera(); else if (idx === 2) openGallery(); else if (idx === 3) removeAvatar(); },
      );
    } else {
      Alert.alert('Foto de perfil', undefined, [
        { text: 'Tomar foto',           onPress: openCamera },
        { text: 'Elegir de la galería', onPress: openGallery },
        { text: 'Eliminar foto', style: 'destructive', onPress: removeAvatar },
        { text: 'Cancelar', style: 'cancel' },
      ]);
    }
  }, [openCamera, openGallery, removeAvatar]);

  // ── Navigate to Library (cross-tab) ──────────────────────────────────────

  const goToLibrary = useCallback(() => {
    (nav as any).getParent()?.navigate('HomeTab', { screen: 'Library' });
  }, [nav]);

  // ── Derived ───────────────────────────────────────────────────────────────

  const progressPct   = progress?.progress_pct ?? 0;
  const lessonsCount  = progress?.total_completed_lessons ?? null;
  const streakDays    = progress?.streak_days ?? 0;

  return (
    <SafeAreaView style={styles.root}>
      <StarBackdrop />
      <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={statsLoading}
              onRefresh={loadStats}
              tintColor={COLORS.gold}
              colors={[COLORS.gold]}
            />
          }
        >

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Perfil</Text>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => { setEditMode((p: boolean) => !p); setDraftName(user?.username ?? ''); }}
            activeOpacity={0.8}
          >
            <Text style={styles.editBtnText}>{editMode ? 'Cancelar' : 'Editar'}</Text>
          </TouchableOpacity>
        </View>

        {/* Identity */}
        <View style={styles.identity}>
          <Avatar
            avatarUrl={user?.avatar_url ?? null}
            initials={initials}
            size={100}
            onPress={pickAvatar}
            loading={avatarLoading}
          />

          {editMode ? (
            <View style={styles.editRow}>
              <View style={{ flex: 1 }}>
                <TextInput
                  label="Nombre de usuario"
                  value={draftName}
                  onChangeText={setDraftName}
                  autoCapitalize="none"
                  placeholder="@tunombre"
                />
              </View>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={saveProfile}
                disabled={saveLoading}
                activeOpacity={0.8}
              >
                {saveLoading
                  ? <ActivityIndicator color={COLORS.onGold} size="small" />
                  : <Text style={styles.saveBtnText}>Guardar</Text>}
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.displayName}>
                {user?.username ? `@${user.username}` : 'Sin nombre de usuario'}
              </Text>
              <Text style={styles.displayEmail}>{user?.email}</Text>
              <View style={styles.memberRow}>
                {streakDays > 0 && (
                  <View style={styles.streakBadge}>
                    <Text style={styles.streakText}>🔥 {streakDays} día{streakDays !== 1 ? 's' : ''}</Text>
                  </View>
                )}
                <Text style={styles.memberSince}>Desde {memberSince}</Text>
              </View>
            </>
          )}
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard value={songCount !== null ? String(songCount) : '—'} label="Canciones" />
          <View style={styles.statDivider} />
          <StatCard value={lessonsCount !== null ? String(lessonsCount) : '—'} label="Lecciones" />
          <View style={styles.statDivider} />
          <StatCard value={`${Math.round(progressPct)}%`} label="Progreso" />
        </View>

        {/* Progress bar */}
        {progressPct > 0 && (
          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPct}%` as any }]} />
            </View>
            <Text style={styles.progressLabel}>
              {lessonsCount} lecciones completadas · nivel {progress?.current_level_title ?? '—'}
            </Text>
          </View>
        )}

        {/* Logros */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>LOGROS</Text>
          <Text style={styles.sectionSub}>
            {statsLoading ? '…' : `${earnedCount} / ${badges.length} desbloqueados`}
          </Text>
        </View>

        {statsLoading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={COLORS.gold} />
          </View>
        ) : badges.length === 0 ? (
          <View style={styles.emptyBadges}>
            <Text style={styles.emptyBadgesText}>Los logros aparecerán aquí según avances</Text>
          </View>
        ) : (
          <View style={styles.badgesGrid}>
            {badges.map((b: BadgeOut) => (
              <BadgeTile key={b.slug} badge={b} onPress={() => setSelectedBadge(b)} />
            ))}
          </View>
        )}

        {/* Menu */}
        <View style={styles.menuCard}>
          <MenuRow
            icon={
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"
                  stroke={COLORS.gold} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            }
            label="Mi Progreso"
            onPress={() => nav.navigate('Progress')}
          />
          <View style={styles.menuDivider} />
          <MenuRow
            icon={
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"
                  stroke={COLORS.gold} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            }
            label="Mis Canciones"
            onPress={goToLibrary}
          />
        </View>

        {/* Sign out */}
        <View style={styles.logoutSection}>
          <Button label="Cerrar sesión" variant="secondary" onPress={logout} />
        </View>

      </ScrollView>

      {/* Badge detail modal */}
      {selectedBadge && (
        <BadgeModal badge={selectedBadge} onClose={() => setSelectedBadge(null)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingBottom: 48 },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 22, paddingTop: 16, paddingBottom: 8,
  },
  headerTitle: { fontFamily: 'System', fontWeight: '700', fontSize: 22, color: COLORS.cream },
  editBtn: {
    paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.stroke, backgroundColor: COLORS.surface,
  },
  editBtnText: { fontFamily: 'System', fontWeight: '600', fontSize: 13, color: COLORS.gold },

  identity: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 22, gap: 8 },

  avatarWrap:        { position: 'relative' },
  avatarPlaceholder: {
    backgroundColor: COLORS.blood, justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: COLORS.gold,
  },
  avatarInitials: { fontFamily: 'System', fontWeight: '800', color: '#fff' },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: COLORS.gold, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: COLORS.bg,
  },

  displayName:  { fontFamily: 'System', fontWeight: '700', fontSize: 20, color: COLORS.cream },
  displayEmail: { fontFamily: 'System', fontSize: 13, color: COLORS.textDim, marginTop: -2 },
  memberRow:    { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  streakBadge:  {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
    backgroundColor: 'rgba(242,178,99,0.15)', borderWidth: 1, borderColor: 'rgba(242,178,99,0.3)',
  },
  streakText:   { fontFamily: 'System', fontWeight: '700', fontSize: 12, color: COLORS.gold },
  memberSince:  { fontFamily: 'System', fontSize: 11, color: COLORS.textGhost },

  editRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, width: '100%' },
  saveBtn: {
    height: 48, paddingHorizontal: 18, borderRadius: 14,
    backgroundColor: COLORS.gold, justifyContent: 'center', alignItems: 'center',
    marginBottom: 1,
  },
  saveBtnText: { fontFamily: 'System', fontWeight: '700', fontSize: 14, color: COLORS.onGold },

  statsRow: {
    flexDirection: 'row', marginHorizontal: 22,
    backgroundColor: COLORS.surface, borderRadius: 20, borderWidth: 1, borderColor: COLORS.stroke,
    paddingVertical: 18,
  },
  statCard:    { flex: 1, alignItems: 'center', gap: 3 },
  statValue:   { fontFamily: 'System', fontWeight: '800', fontSize: 26, color: COLORS.cream },
  statLabel:   { fontFamily: 'System', fontSize: 11, color: COLORS.textDim, letterSpacing: 0.5 },
  statDivider: { width: 1, backgroundColor: COLORS.stroke, marginVertical: 4 },

  progressSection: { marginHorizontal: 22, marginTop: 12 },
  progressTrack: { height: 6, backgroundColor: COLORS.stroke, borderRadius: 999, overflow: 'hidden' },
  progressFill:  { height: '100%' as any, backgroundColor: COLORS.gold, borderRadius: 999 },
  progressLabel: { fontFamily: 'System', fontSize: 11, color: COLORS.textDim, marginTop: 6 },

  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginHorizontal: 22, marginTop: 28, marginBottom: 12,
  },
  sectionTitle: { fontFamily: 'System', fontWeight: '700', fontSize: 12, color: COLORS.textDim, letterSpacing: 1.2 },
  sectionSub:   { fontFamily: 'System', fontSize: 11, color: COLORS.gold },

  loadingRow:    { alignItems: 'center', paddingVertical: 24 },
  emptyBadges:   { marginHorizontal: 22, paddingVertical: 20, alignItems: 'center' },
  emptyBadgesText: { fontFamily: 'System', fontSize: 13, color: COLORS.textGhost, textAlign: 'center' },

  badgesGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10,
    paddingHorizontal: 22,
  },
  badgeTile: {
    width: '30%', flexGrow: 1,
    backgroundColor: COLORS.surface, borderRadius: 16,
    borderWidth: 1, borderColor: COLORS.stroke,
    padding: 12, alignItems: 'center', gap: 4,
    position: 'relative',
  },
  badgeTileDim:  { opacity: 0.38 },
  badgeIcon:     { fontSize: 26 },
  badgeTitle:    { fontFamily: 'System', fontWeight: '700', fontSize: 11, color: COLORS.cream, textAlign: 'center' },
  badgeTitleDim: { color: COLORS.textGhost },
  badgeDesc:     { fontFamily: 'System', fontSize: 10, color: COLORS.textDim, textAlign: 'center', lineHeight: 13 },
  badgeEarnedDot: {
    position: 'absolute', top: 8, right: 8,
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: COLORS.gold,
  },

  menuCard: {
    marginHorizontal: 22, marginTop: 24,
    backgroundColor: COLORS.surface, borderRadius: 20, borderWidth: 1, borderColor: COLORS.stroke,
    overflow: 'hidden',
  },
  menuRow:    { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 15 },
  menuIcon:   { width: 22, alignItems: 'center' },
  menuLabel:  { flex: 1, fontFamily: 'System', fontWeight: '500', fontSize: 15, color: COLORS.cream },
  menuDivider:{ height: 1, backgroundColor: COLORS.stroke, marginHorizontal: 18 },

  logoutSection: { marginHorizontal: 22, marginTop: 28 },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(10,8,12,0.82)',
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },
  modalCard: {
    width: '100%', backgroundColor: COLORS.surface,
    borderRadius: 28, borderWidth: 1, borderColor: COLORS.stroke,
    alignItems: 'center', padding: 28, gap: 8,
    overflow: 'hidden',
  },
  modalStrip:    { position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: COLORS.gold },
  modalStripDim: { backgroundColor: COLORS.stroke },
  modalIcon:     { fontSize: 56, marginTop: 8 },
  modalTitle:    { fontFamily: 'System', fontWeight: '800', fontSize: 22, color: COLORS.cream, textAlign: 'center' },
  modalDesc:     { fontFamily: 'System', fontSize: 14, color: COLORS.textDim, textAlign: 'center', lineHeight: 20, marginTop: 4 },
  modalEarnedRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  modalEarnedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.gold },
  modalEarnedText:{ fontFamily: 'System', fontWeight: '600', fontSize: 12, color: COLORS.gold },
  modalLockedRow: { marginTop: 8 },
  modalLockedText:{ fontFamily: 'System', fontSize: 13, color: COLORS.textDim },
  modalCloseBtn: {
    marginTop: 16, height: 46, paddingHorizontal: 36, borderRadius: 14,
    backgroundColor: COLORS.blood, justifyContent: 'center', alignItems: 'center',
    alignSelf: 'stretch',
  },
  modalCloseBtnText: { fontFamily: 'System', fontWeight: '700', fontSize: 15, color: '#fff' },
});
