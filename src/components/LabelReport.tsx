import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity as Button,
  View,
  useWindowDimensions,
} from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/context/ThemeContext';
import { getScanById } from '@/services/database';
import { readStoredReport } from '@/services/geminiApi';
import {
  GrokAnalysisResult,
  LabelEntry,
  NutritionPanel,
  ScanRecord,
} from '@/constants/Types';
import { getNovaLabel, getRatingLabel } from '@/constants/Colors';
import { MethodologyModal } from './MethodologyModal';

import {
  legacyPanels,
  calories,
  unitWarning,
  displayPanel,
  onlyPercentages,
} from '@/services/nutrition';

function Rows({ rows }: { rows: LabelEntry[] }) {
  const { colors: c } = useTheme();
  return (
    <>
      {rows.map(({ name, value }, i) => (
        <View key={i} style={[s.rule, { borderColor: c.divider }]}>
          <Text style={[s.body, { flex: 1, color: c.textSecondary }]}>
            {name}
          </Text>
          <Text selectable style={[s.value, { color: c.textPrimary }]}>
            {value}
          </Text>
        </View>
      ))}
    </>
  );
}

function MacroPanel({
  panel,
  legacy,
}: {
  panel: NutritionPanel;
  legacy: boolean;
}) {
  const calculated = panel.kcal == null && panel.kj != null;
  const kcal = calories(panel);
  const warning = unitWarning(panel);
  const macros = [
    { name: 'Protein', grams: panel.protein, color: '#A1F1BC' },
    { name: 'Carbs', grams: panel.carbs, color: '#FFD58E' },
    { name: 'Fat', grams: panel.fat, color: '#FFAC99' },
  ];
  const complete = macros.every((m) => m.grams != null);
  const sum = macros.reduce((total, m) => total + (m.grams ?? 0), 0);
  return (
    <View style={s.hero}>
      <Text style={s.mint}>
        {legacy ? 'AI estimate · ' : ''}
        {panel.basis}
      </Text>
      <View style={[s.row, { flexWrap: 'wrap', alignItems: 'baseline' }]}>
        <Text style={s.energy}>
          {calculated ? '≈ ' : ''}
          {kcal ?? '—'}
        </Text>
        <Text style={s.unit}>Calories (kcal)</Text>
      </View>
      {complete && sum > 0 && !warning && (
        <View style={s.chart}>
          {macros.map((m) =>
            m.grams ? (
              <View
                key={m.name}
                style={{ flex: m.grams, backgroundColor: m.color }}
              />
            ) : null,
          )}
        </View>
      )}
      <View style={[s.row, { alignItems: 'flex-start', marginVertical: 12 }]}>
        {macros.map((m) => (
          <View key={m.name} style={{ flex: 1, gap: 4 }}>
            <Text style={[s.mint, { color: m.color }]}>{m.name}</Text>
            <Text style={s.grams}>
              {m.grams == null ? '—' : m.grams + ' g'}
            </Text>
          </View>
        ))}
      </View>
      {!!warning && (
        <Text style={[s.note, { color: '#FFD58E' }]}>{warning}</Text>
      )}
      <Text style={s.note}>
        {complete && sum > 0 && !warning ? 'Macro split by weight. ' : ''}
        {calculated ? 'Calories converted from kJ. ' : ''}
        {legacy
          ? 'Older scan. Rescan the nutrition panel for printed values.'
          : !complete || kcal == null
            ? 'A dash means no exact value was read.'
            : 'Values read from your photo.'}
      </Text>
    </View>
  );
}

export default function LabelReport({
  expanded = false,
}: {
  expanded?: boolean;
}) {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReportBody key={id} id={id} expanded={expanded} />;
}

function ReportBody({ id, expanded }: { id: string; expanded: boolean }) {
  const router = useRouter();
  const { reused } = useLocalSearchParams<{ reused?: string }>();
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 910;
  const [record, setRecord] = useState<{
    scan: ScanRecord;
    result: GrokAnalysisResult;
  } | null>();
  const [selected, select] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [method, setMethod] = useState(false);
  const [all, showAll] = useState(expanded);
  const [notice, notify] = useState('');
  useEffect(() => {
    let live = true;
    getScanById(id)
      .then((scan) => {
        if (live)
          setRecord(
            scan
              ? { scan, result: readStoredReport(scan.response_json) }
              : null,
          );
      })
      .catch(() => {
        if (live) setRecord(null);
      });
    return () => {
      live = false;
    };
  }, [id]);
  const ink = { color: c.textPrimary };
  const muted = { color: c.textSecondary };
  const card = [s.card, { backgroundColor: c.surface, borderColor: c.border }];
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!record)
    return (
      <View style={[s.center, { backgroundColor: c.background }]}>
        {record === undefined ? (
          <ActivityIndicator />
        ) : (
          <Button onPress={back}>
            <Text style={[s.heading, ink]}>Scan unavailable · Go back</Text>
          </Button>
        )}
      </View>
    );
  const { scan, result: r } = record;
  const legacy = !r.panels && !!r.nutrition_estimate;
  const panels = r.panels ?? legacyPanels(r);
  const source = panels[selected] ?? panels[0];
  const panel = source ? displayPanel(source) : undefined;
  const details = [...(r.label_details ?? [])];
  if (r.nutri_score)
    details.push({
      name: legacy ? 'Estimated Nutri-Score' : 'Nutri-Score',
      value: r.nutri_score,
    });
  if (r.nova_level)
    details.push({
      name: legacy ? 'Estimated NOVA' : 'NOVA',
      value: r.nova_level + ' · ' + getNovaLabel(r.nova_level),
    });
  const points = [
    ...r.key_positives.map((text) => ({ text, good: true })),
    ...r.key_concerns.map((text) => ({ text, good: false })),
  ];
  async function share() {
    const message = [
      r.product_name,
      legacy ? 'AI estimates' : 'Label scan',
      panel?.basis,
      ...(panel
        ? [
            [
              panel.kcal == null ? 'Energy (converted)' : 'Energy',
              calories(panel),
              'kcal',
            ],
            ['Protein', panel.protein, 'g'],
            ['Carbs', panel.carbs, 'g'],
            ['Fat', panel.fat, 'g'],
          ]
            .filter(([, v]) => v != null)
            .map(([k, v, u]) => k + ' ' + v + ' ' + u)
        : []),
      ...(panel?.nutrients.map((row) => row.name + ' ' + row.value) ?? []),
      r.summary,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      if (Platform.OS === 'web' && !navigator.share) {
        await navigator.clipboard.writeText(message);
        notify('Summary copied');
      } else await Share.share({ message });
    } catch {
      notify('Sharing unavailable');
    }
  }
  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 36 },
      ]}
    >
      <View style={s.row}>
        <Button
          accessibilityLabel="Go back"
          style={[s.icon, { backgroundColor: c.surfaceSecondary }]}
          onPress={back}
        >
          <Icon name="arrow-back" size={23} color={ink.color} />
        </Button>
        <Text style={[s.nav, ink]}>Label report</Text>
        <Button
          accessibilityLabel="Share report"
          onPress={share}
          style={[s.icon, { backgroundColor: c.surfaceSecondary }]}
        >
          <Icon name="ios-share" color={ink.color} size={21} />
        </Button>
      </View>
      {!!reused && (
        <View style={card}>
          <Text style={[s.strong, ink]}>
            Saved on this device ·{' '}
            {reused === 'barcode' ? 'Barcode match' : 'Same photo'}
          </Text>
          <Text style={[s.caption, muted]}>
            No Gemini request was needed. Check the current packet for changes
            to ingredients, allergens and dates.
          </Text>
        </View>
      )}
      {!!notice && (
        <Text accessibilityLiveRegion="polite" style={muted}>
          {notice}
        </Text>
      )}
      <View style={[s.row, { marginVertical: 10, gap: 17 }]}>
        {scan.image_uri && (
          <Button
            accessibilityLabel="Enlarge original label"
            onPress={() => setZoom(true)}
          >
            <Image source={{ uri: scan.image_uri }} style={s.photo} />
            <View style={s.enlarge}>
              <Icon name="zoom-in" size={18} color="white" />
            </View>
          </Button>
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[s.title, ink]}>{r.product_name}</Text>
          <Text style={muted}>
            {new Date(scan.timestamp).toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </View>
      </View>
      {panels.length > 1 && (
        <View style={[s.row, { flexWrap: 'wrap' }]}>
          {panels.map((p, i) => (
            <Button
              key={i}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === i }}
              onPress={() => select(i)}
              style={[
                s.pill,
                {
                  backgroundColor:
                    selected === i ? '#126551' : c.surfaceSecondary,
                },
              ]}
            >
              <Text
                style={[
                  s.strong,
                  { color: selected === i ? 'white' : ink.color },
                ]}
              >
                {p.basis}
              </Text>
            </Button>
          ))}
        </View>
      )}
      <View
        style={{
          flexDirection: wide ? 'row' : 'column',
          gap: 16,
          alignItems: wide ? 'flex-start' : 'stretch',
        }}
      >
        <View style={[s.column, wide && { flex: 1 }]}>
          {panel ? (
            <MacroPanel panel={panel} legacy={legacy} />
          ) : (
            <View style={s.hero}>
              <Icon name="table-chart" size={30} color="#B9F7D3" />
              <Text style={[s.heading, { color: 'white', marginVertical: 10 }]}>
                Nutrition table not visible
              </Text>
              <Text style={s.mint}>
                Scan the panel with calories and serving size to see the macros.
              </Text>
              <Button
                onPress={() => router.push('/camera')}
                style={[
                  s.pill,
                  {
                    alignSelf: 'flex-start',
                    backgroundColor: '#B9F7D3',
                    marginTop: 16,
                  },
                ]}
              >
                <Text style={[s.strong, { color: '#103E36' }]}>
                  Scan nutrition panel
                </Text>
              </Button>
            </View>
          )}
          {!!panel?.nutrients.length && (
            <View style={card}>
              <Text style={[s.heading, ink]}>
                {legacy ? 'Estimated nutrition' : 'Nutrition facts'}
              </Text>
              <Text style={[s.caption, muted]}>{panel.basis}</Text>
              <Rows rows={panel.nutrients} />
            </View>
          )}
          {(!!r.allergens || !!r.traces) && (
            <View
              style={[
                s.card,
                { backgroundColor: '#FFF0D0', borderColor: '#F4DCAB' },
              ]}
            >
              <View style={s.row}>
                <Icon name="info-outline" size={21} color="#784012" />
                <Text style={[s.heading, { color: '#663813' }]}>
                  Allergen statements
                </Text>
              </View>
              {!!r.allergens && (
                <Text
                  selectable
                  style={[s.body, { color: '#663813', marginTop: 10 }]}
                >
                  {r.allergens}
                </Text>
              )}
              {!!r.traces && (
                <Text
                  selectable
                  style={[s.body, { color: '#663813', marginTop: 8 }]}
                >
                  Possible traces · {r.traces}
                </Text>
              )}
            </View>
          )}
        </View>
        <View style={[s.column, wide && { flex: 1 }]}>
          <View style={card}>
            <View style={s.row}>
              <View style={s.score}>
                <Text style={s.rating}>
                  {r.rating}
                  <Text style={s.outOf}>/5</Text>
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.heading, ink]}>
                  {getRatingLabel(r.rating).label}
                </Text>
                <Button hitSlop={8} onPress={() => setMethod(true)}>
                  <Text style={[s.caption, muted]}>
                    AI rating · How it works
                  </Text>
                </Button>
              </View>
            </View>
            <Text selectable style={[s.body, ink, { marginVertical: 15 }]}>
              {r.summary}
            </Text>
            {points.map(({ text, good }, i) => (
              <View
                key={i}
                style={[
                  s.row,
                  { alignItems: 'flex-start', paddingVertical: 6 },
                ]}
              >
                <Icon
                  name={good ? 'check-circle-outline' : 'info-outline'}
                  color={good ? '#26966F' : '#CF7936'}
                  size={21}
                />
                <Text style={[s.body, muted, { flex: 1 }]}>{text}</Text>
              </View>
            ))}
          </View>
          <View style={card}>
            <Text style={[s.heading, ink]}>
              Ingredients
              {r.ingredients.length ? ' · ' + r.ingredients.length : ''}
            </Text>
            {!r.ingredients.length && (
              <Text style={[s.body, muted, { marginTop: 12 }]}>
                No ingredient list was readable in this photo.
              </Text>
            )}
            {r.ingredients.slice(0, all ? undefined : 4).map((item, i) => (
              <View key={i} style={[s.ingredient, { borderColor: c.divider }]}>
                <View style={s.row}>
                  <Text selectable style={[s.strong, ink, { flex: 1 }]}>
                    {item.name}
                  </Text>
                  <Text
                    style={[
                      s.tag,
                      item.concern === 'good'
                        ? s.green
                        : item.concern === 'high'
                          ? s.rose
                          : s.gold,
                    ]}
                  >
                    {item.concern === 'good'
                      ? 'Low'
                      : item.concern === 'high'
                        ? 'High'
                        : 'Moderate'}{' '}
                    concern
                  </Text>
                </View>
                {!!item.explanation && (
                  <Text selectable style={[s.body, muted]}>
                    {item.explanation}
                  </Text>
                )}
              </View>
            ))}
            {r.ingredients.length > 4 && (
              <Button
                onPress={() => showAll(!all)}
                style={[s.pill, { backgroundColor: c.surfaceSecondary }]}
              >
                <Text style={[s.strong, ink]}>
                  {all
                    ? 'Show fewer'
                    : 'See all ' + r.ingredients.length + ' ingredients'}
                </Text>
              </Button>
            )}
          </View>
          {!!details.length && (
            <View style={card}>
              <Text style={[s.heading, ink, { marginBottom: 10 }]}>
                Package details
              </Text>
              <Rows rows={details} />
            </View>
          )}
        </View>
      </View>
      <Text style={[s.caption, muted]}>
        AI can misread labels. Check the packaging for amounts and allergens. A
        missing entry doesn’t mean the product is free of it.
      </Text>
      <Button style={s.action} onPress={() => router.push('/camera')}>
        <Icon name="center-focus-strong" color="white" size={22} />
        <Text style={[s.strong, { color: 'white' }]}>Scan another label</Text>
      </Button>
      <MethodologyModal visible={method} onClose={() => setMethod(false)} />
      {zoom && scan.image_uri && (
        <Modal visible transparent onRequestClose={() => setZoom(false)}>
          <View style={[s.center, { backgroundColor: '#041611F7' }]}>
            <Image
              source={{ uri: scan.image_uri }}
              resizeMode="contain"
              style={StyleSheet.absoluteFill}
            />
            <Button
              accessibilityLabel="Close label photo"
              onPress={() => setZoom(false)}
              style={[
                s.icon,
                {
                  position: 'absolute',
                  top: insets.top + 20,
                  right: 20,
                  backgroundColor: '#123E35',
                },
              ]}
            >
              <Icon name="close" color="white" size={25} />
            </Button>
          </View>
        </Modal>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    paddingHorizontal: 18,
    gap: 16,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  column: { gap: 16 },
  nav: { flex: 1, textAlign: 'center', fontFamily: 'Bold', fontSize: 18 },
  icon: {
    height: 44,
    width: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { height: 82, width: 82, borderRadius: 21 },
  enlarge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: '#123E35',
  },
  title: { fontFamily: 'Bold', fontSize: 29, letterSpacing: -1.1 },
  heading: { fontFamily: 'Bold', fontSize: 20, letterSpacing: -0.5 },
  body: { fontSize: 16, lineHeight: 23 },
  caption: { fontSize: 14, lineHeight: 21, marginVertical: 5 },
  strong: { fontFamily: 'Bold', fontSize: 15 },
  pill: {
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderRadius: 18,
    alignItems: 'center',
  },
  hero: { backgroundColor: '#103E36', padding: 24, borderRadius: 28 },
  energy: {
    fontFamily: 'Bold',
    color: 'white',
    fontSize: 56,
    letterSpacing: -2,
  },
  unit: { fontSize: 22, color: '#D7F4E5' },
  mint: { color: '#D7F4E5', fontSize: 15, lineHeight: 22 },
  chart: {
    height: 14,
    borderRadius: 9,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 3,
    marginTop: 16,
  },
  grams: {
    fontFamily: 'Bold',
    color: 'white',
    fontSize: 21,
    letterSpacing: -0.6,
  },
  note: { fontSize: 13, color: '#BCDDD0', lineHeight: 20 },
  card: { padding: 19, borderRadius: 23, borderWidth: 1 },
  rule: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 11,
  },
  value: {
    maxWidth: '58%',
    fontFamily: 'Bold',
    fontSize: 15,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  score: {
    backgroundColor: '#D6F5DF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
  },
  rating: { fontSize: 26, fontFamily: 'Bold', color: '#103E36' },
  outOf: { fontSize: 15 },
  ingredient: {
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 8,
    gap: 5,
  },
  tag: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
  },
  green: { backgroundColor: '#D6F5DF', color: '#103E36' },
  gold: { backgroundColor: '#FFF0D0', color: '#713812' },
  rose: { backgroundColor: '#FFE0DC', color: '#882731' },
  action: {
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: '#106551',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
});
