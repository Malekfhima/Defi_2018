import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';

export interface DeviceTrack {
  id: string;
  uri: string;
  title: string;
  durationSec: number | null;
  source: 'library' | 'file';
}

export type AudioPermissionState = 'unknown' | 'granted' | 'denied' | 'unavailable';

/**
 * Android est la seule plateforme qui expose une bibliothèque audio interrogeable
 * (READ_MEDIA_AUDIO). Ailleurs on passe par le sélecteur de fichiers du système,
 * qui ne demande aucune permission.
 */
const LIBRARY_SUPPORTED = Platform.OS === 'android';

export function useDeviceAudio() {
  const player = useAudioPlayer();
  const status = useAudioPlayerStatus(player);

  const [permission, setPermission] = useState<AudioPermissionState>(
    LIBRARY_SUPPORTED ? 'unknown' : 'unavailable'
  );
  const [tracks, setTracks] = useState<DeviceTrack[]>([]);
  const [activeTrack, setActiveTrack] = useState<DeviceTrack | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }, []);

  const playTrack = useCallback(
    (track: DeviceTrack) => {
      try {
        player.replace({ uri: track.uri });
        player.play();
        setActiveTrack(track);
        setError(null);
      } catch {
        setError('Lecture impossible pour ce fichier.');
      }
    },
    [player]
  );

  const loadLibrary = useCallback(async () => {
    if (!LIBRARY_SUPPORTED) {
      setPermission('unavailable');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const MediaLibrary = await import('expo-media-library');
      const response = await MediaLibrary.requestPermissionsAsync(false, ['audio']);
      if (!response.granted) {
        setPermission('denied');
        return;
      }
      setPermission('granted');

      const assets = await new MediaLibrary.Query()
        .eq(MediaLibrary.AssetField.MEDIA_TYPE, MediaLibrary.MediaType.AUDIO)
        .orderBy({
          key: MediaLibrary.AssetField.CREATION_TIME,
          ascending: false,
        })
        .limit(100)
        .exe();

      const resolved = await Promise.allSettled(
        assets.map(async (asset): Promise<DeviceTrack> => ({
          id: asset.id,
          uri: await asset.getUri(),
          title: await asset.getFilename(),
          durationSec: await asset.getDuration(),
          source: 'library',
        }))
      );

      setTracks(
        resolved.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
      );
    } catch {
      setError('Bibliothèque audio indisponible sur cet appareil.');
    } finally {
      setLoading(false);
    }
  }, []);

  const pickFile = useCallback(async () => {
    setError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/mpeg', 'audio/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];
      const track: DeviceTrack = {
        id: `file-${asset.uri}`,
        uri: asset.uri,
        title: asset.name,
        durationSec: null,
        source: 'file',
      };

      setTracks((prev) => [track, ...prev.filter((item) => item.id !== track.id)]);
      playTrack(track);
    } catch {
      setError('Sélection du fichier impossible.');
    }
  }, [playTrack]);

  const togglePlayback = useCallback(() => {
    if (!activeTrack) return;
    if (status.playing) {
      player.pause();
      return;
    }
    if (status.duration > 0 && status.currentTime >= status.duration - 0.25) {
      void player.seekTo(0);
    }
    player.play();
  }, [activeTrack, player, status.currentTime, status.duration, status.playing]);

  const stop = useCallback(() => {
    player.pause();
    void player.seekTo(0);
  }, [player]);

  return {
    permission,
    tracks,
    activeTrack,
    loading,
    error,
    status,
    librarySupported: LIBRARY_SUPPORTED,
    loadLibrary,
    pickFile,
    playTrack,
    togglePlayback,
    stop,
  };
}
