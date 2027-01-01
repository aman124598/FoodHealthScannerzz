import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getRatingLabel } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

// Five 66-degree arcs separated by six-degree gaps, starting at noon.
function arc(index: number, fraction: number) {
  const start = index * 72 - 87;
  function point(degrees: number) {
    const angle = degrees * Math.PI / 180;
    return [90 + 81 * Math.cos(angle), 90 + 81 * Math.sin(angle)].join(' ');
  }
  return 'M' + point(start) + ' A81 81 0 0 1 ' + point(start + 66 * fraction);
}

const tracks = Array.from({ length: 5 }, (_, i) => arc(i, 1));

function RatingRing({ score, color }: { score: number; color: string }) {
  const { colors } = useTheme();
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    let stopped = false;
    const finish = () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      setProgress(score);
    };
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduce => {
      if (reduce) finish();
    });
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (stopped) return;
      if (reduce) return finish();
      const start = performance.now();
      function tick() {
        if (stopped) return;
        const t = Math.min(1, (performance.now() - start) / 1250);
        if (t === 1) return finish();
        setProgress(score * (1 - Math.cos(t * Math.PI)) / 2);
        frame = requestAnimationFrame(tick);
      }
      tick();
    }, finish);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      subscription.remove();
    };
  }, [score]);

  return (
    <View style={styles.dial}>
      <Svg width={172} height={172} viewBox="0 0 180 180" style={StyleSheet.absoluteFill}>
        {tracks.map((path, i) => (
          <Path key={i} d={path} stroke={colors.border} strokeWidth={14} fill="none" />
        ))}
        {tracks.map((path, i) => progress > i && (
          <Path key={i} d={progress >= i + 1 ? path : arc(i, progress - i)}
            stroke={color} strokeWidth={14} fill="none" />
        ))}
      </Svg>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}
        style={[styles.score, { color: colors.textPrimary }]}>
        {progress === score ? score : Math.floor(progress * 2) / 2}
        <Text style={[styles.scale, { color: colors.textSecondary }]}>/5</Text>
      </Text>
    </View>
  );
}

export function HealthRating({ score, summary, onDetails }: {
  score: number; summary: string; onDetails: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { label, color } = getRatingLabel(score);
  const accent = score >= 3.5 ? (isDark ? '#64E8AD' : '#109568') : color;
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View accessible accessibilityLabel={'AI health rating, ' + score + ' out of 5, ' + label}
        style={styles.center}>
        <Text style={[styles.kicker, { color: colors.textSecondary }]}>AI HEALTH RATING</Text>
        <RatingRing score={score} color={accent} />
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
      </View>
      <Text style={[styles.summary, { color: colors.textSecondary }]}>{summary}</Text>
      <TouchableOpacity accessibilityRole="button" onPress={onDetails} style={styles.button}>
        <Text style={[styles.link, { color: isDark ? '#94EBCD' : '#116552' }]}>How this rating works</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 26, paddingHorizontal: 20, paddingTop: 21, paddingBottom: 6, alignItems: 'center' },
  center: { alignItems: 'center', gap: 10 },
  kicker: { fontFamily: 'Bold', fontSize: 12, letterSpacing: 2 },
  dial: { width: 172, height: 172, alignItems: 'center', justifyContent: 'center' },
  score: { fontFamily: 'Bold', fontSize: 50, letterSpacing: -2, maxWidth: 130 },
  scale: { fontSize: 25, letterSpacing: -1 },
  label: { fontFamily: 'Bold', fontSize: 26, letterSpacing: -0.6 },
  summary: { textAlign: 'center', maxWidth: 540, marginTop: 6, fontSize: 15, lineHeight: 22 },
  button: { minHeight: 44, justifyContent: 'center' },
  link: { fontFamily: 'Bold', fontSize: 14 },
});
