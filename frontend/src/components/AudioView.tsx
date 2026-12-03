import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { ActionButton, Badge, Card, ProgressBar, SectionLabel } from './ui';
import { radius, spacing, tabularNums, type, type Theme } from '../theme';
import { useDeviceAudio, type AudioPermissionState, type DeviceTrack } from '../hooks/useDeviceAudio';

interface AudioViewProps {
  theme: Theme;
}

function formatTime(seconds: number | null | undefined) {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) return '--:--';
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

const PERMISSION_LABEL: Record<AudioPermissionState, string> = {
  unknown: 'EN ATTENTE',
  granted: 'ACCORDÉE',
  denied: 'REFUSÉE',
  unavailable: 'NON REQUISE',
};

const PERMISSION_TONE = {
  unknown: 'primary',
  granted: 'success',
  denied: 'error',
  unavailable: 'primary',
} as const;

export function AudioView({ theme }: AudioViewProps) {
  const audio = useDeviceAudio();
  const { activeTrack, status } = audio;

  const progress =
    status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;

  const renderTrack = (track: DeviceTrack) => {
    const isActive = activeTrack?.id === track.id;
    return (
      <Pressable
        key={track.id}
        accessibilityRole="button"
        accessibilityLabel={`Lire ${track.title}`}
        accessibilityState={{ selected: isActive }}
        onPress={() => audio.playTrack(track)}
        style={({ pressed }) => [
          styles.track,
          {
            backgroundColor: isActive ? theme.primaryContainer : theme.surfaceContainer,
            borderColor: isActive ? theme.primary : theme.outline,
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        <Icon
          name={isActive && status.playing ? 'music-note' : 'music-note-outline'}
          size={20}
          color={isActive ? theme.onPrimaryContainer : theme.primary}
        />
        <View style={styles.trackText}>
          <Text
            style={[
              type.bodyMd,
              { color: isActive ? theme.onPrimaryContainer : theme.onSurface },
            ]}
            numberOfLines={1}
          >
            {track.title}
          </Text>
          <Text
            style={[
              type.monoSm,
              tabularNums,
              { color: isActive ? theme.onPrimaryContainer : theme.onSurfaceVariant },
            ]}
          >
            {track.source === 'library' ? 'BIBLIOTHÈQUE' : 'FICHIER'} •{' '}
            {formatTime(track.durationSec)}
          </Text>
        </View>
        {isActive ? (
          <Badge
            theme={theme}
            label={status.playing ? 'LECTURE' : 'PRÊT'}
            tone={status.playing ? 'success' : 'primary'}
          />
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={styles.content}>
      <Card theme={theme}>
        <View style={styles.row}>
          <SectionLabel theme={theme}>ACCÈS FICHIERS AUDIO</SectionLabel>
          <Badge
            theme={theme}
            label={PERMISSION_LABEL[audio.permission]}
            tone={PERMISSION_TONE[audio.permission]}
          />
        </View>

        <Text style={[type.bodySm, { color: theme.onSurfaceVariant }]}>
          {audio.librarySupported
            ? 'Solvia lit les MP3 stockés sur l’appareil. L’accès à la bibliothèque audio est demandé par le système.'
            : 'Solvia lit les MP3 via le sélecteur de fichiers du système : aucune permission supplémentaire n’est requise.'}
        </Text>

        <ActionButton
          label="Choisir un fichier MP3"
          icon="folder-music-outline"
          onPress={() => void audio.pickFile()}
          backgroundColor={theme.primary}
          foregroundColor={theme.onPrimary}
        />

        {audio.librarySupported ? (
          <ActionButton
            label={
              audio.permission === 'granted'
                ? 'Rafraîchir la bibliothèque'
                : 'Autoriser l’accès aux MP3'
            }
            icon={audio.permission === 'granted' ? 'refresh' : 'shield-key-outline'}
            onPress={() => void audio.loadLibrary()}
            backgroundColor={theme.surfaceContainerHigh}
            foregroundColor={theme.onSurface}
            borderColor={theme.outline}
            disabled={audio.loading}
          />
        ) : null}

        {audio.error ? (
          <Text style={[type.bodySm, { color: theme.error }]}>{audio.error}</Text>
        ) : null}
      </Card>

      {activeTrack ? (
        <Card theme={theme} borderColor={theme.primary}>
          <View style={styles.row}>
            <SectionLabel theme={theme}>
              {status.playing ? 'LECTURE EN COURS' : 'PAUSE'}
            </SectionLabel>
            <Text style={[type.monoMd, tabularNums, { color: theme.primary }]}>
              {formatTime(status.currentTime)} / {formatTime(status.duration)}
            </Text>
          </View>

          <Text style={[type.titleSm, { color: theme.onSurface }]} numberOfLines={2}>
            {activeTrack.title}
          </Text>

          <ProgressBar theme={theme} value={progress} color={theme.primary} height={10} />

          <View style={styles.controls}>
            <View style={styles.controlGrow}>
              <ActionButton
                label={status.playing ? 'Pause' : 'Lecture'}
                icon={status.playing ? 'pause' : 'play'}
                onPress={audio.togglePlayback}
                backgroundColor={theme.primary}
                foregroundColor={theme.onPrimary}
              />
            </View>
            <View style={styles.controlGrow}>
              <ActionButton
                label="Stop"
                icon="stop"
                onPress={audio.stop}
                backgroundColor={theme.surfaceContainerHigh}
                foregroundColor={theme.onSurface}
                borderColor={theme.outline}
              />
            </View>
          </View>
        </Card>
      ) : null}

      <View style={styles.section}>
        <SectionLabel theme={theme}>PISTES DISPONIBLES</SectionLabel>

        {audio.tracks.length > 0 ? (
          audio.tracks.map(renderTrack)
        ) : (
          <Card theme={theme}>
            <Text style={[type.bodySm, { color: theme.onSurfaceVariant }]}>
              {audio.loading
                ? 'Analyse de la bibliothèque audio…'
                : 'Aucune piste chargée. Choisissez un MP3 ou autorisez l’accès à la bibliothèque.'}
            </Text>
          </Card>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.page,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  section: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  trackText: {
    flex: 1,
    gap: 2,
  },
  controls: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  controlGrow: {
    flex: 1,
  },
});
