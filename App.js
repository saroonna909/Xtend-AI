import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';

const GRID_SIZE = 12;

const WALL_TYPES = {
  concrete: { label: 'خرسانة مسلحة', loss: 15, desc: 'عزل عالٍ (-15dBm)', color: '#0F172A' },
  brick: { label: 'طوب / بلوك', loss: 10, desc: 'عزل متوسط (-10dBm)', color: '#334155' },
  gypsum: { label: 'جبس بورد', loss: 4, desc: 'عزل خفيف (-4dBm)', color: '#64748B' },
};

const FLOOR_TYPES = {
  ground: { label: 'دور أرضي / مستقل', penalty: 0, note: 'تداخل جيران منخفض' },
  apartment: { label: 'شقة (دور متكرر)', penalty: 4, note: 'تداخل شبكات الجيران (-4dBm)' },
  otherFloor: { label: 'الراوتر بدور آخر', penalty: 15, note: 'اختراق سقف خرساني (-15dBm)' },
};

const GLASS_TYPES = {
  standard: {
    label: 'زجاج عادي',
    loss: 2,
    note: 'عزل خفيف (-2dBm) ويفتح ممراً للإشارة داخل الجدران الخرسانية',
  },
  insulated: {
    label: 'دبل جلاس / عازل للحرارة',
    loss: 8,
    note: 'عزل عالٍ (-8dBm) ويعكس الإشارة إذا كان الراوتر قريباً',
  },
};

const LAYOUT_SHAPES = {
  standard: {
    name: 'تقسيم غرف قياسي',
    initialRouter: { col: 1, row: 1 },
    elements: [
      { id: 'w1', x1: 5, y1: 0, x2: 5, y2: 8, kind: 'concrete' },
      { id: 'w2', x1: 5, y1: 8, x2: 10, y2: 8, kind: 'concrete' },
      { id: 'w3', x1: 0, y1: 6, x2: 3, y2: 6, kind: 'gypsum' },
      { id: 'win1', x1: 5, y1: 3, x2: 5, y2: 5, kind: 'window' },
    ],
  },
  multiRoom: {
    name: 'شقة متعددة الغرف',
    initialRouter: { col: 0, row: 10 },
    elements: [
      { id: 'm1', x1: 4, y1: 4, x2: 4, y2: 12, kind: 'concrete' },
      { id: 'm2', x1: 8, y1: 0, x2: 8, y2: 9, kind: 'concrete' },
      { id: 'm3', x1: 4, y1: 4, x2: 8, y2: 4, kind: 'gypsum' },
      { id: 'win2', x1: 4, y1: 7, x2: 4, y2: 9, kind: 'window' },
      { id: 'win3', x1: 8, y1: 2, x2: 8, y2: 4, kind: 'window' },
    ],
  },
  openHall: {
    name: 'غرفة فارغة (ارسم جدرانك ونوافذك)',
    initialRouter: { col: 2, row: 2 },
    elements: [],
  },
};

// حساب نقطة تقاطع شعاع الإشارة مع جدار أو نافذة
function getIntersectionPoint(ax, ay, bx, by, cx, cy, dx, dy) {
  const denom = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / denom;
  const u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { x: ax + t * (bx - ax), y: ay + t * (by - ay) };
  }
  return null;
}

function isPointOnSegment(px, py, x1, y1, x2, y2, eps = 0.06) {
  const minX = Math.min(x1, x2) - eps;
  const maxX = Math.max(x1, x2) + eps;
  const minY = Math.min(y1, y2) - eps;
  const maxY = Math.max(y1, y2) + eps;
  if (px < minX || px > maxX || py < minY || py > maxY) return false;
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len === 0) return false;
  const cross = Math.abs((py - y1) * (x2 - x1) - (px - x1) * (y2 - y1)) / len;
  return cross <= eps;
}

function calculateSignalAt(
  col,
  row,
  router,
  elements,
  defaultWallLoss,
  floorPenalty,
  cellMeters,
  glassType,
  extender = null
) {
  const windowLoss = GLASS_TYPES[glassType].loss;
  const windows = elements.filter((el) => el.kind === 'window');
  const walls = elements.filter((el) => el.kind !== 'window');

  const getSingleSourceRssi = (src, extraFloorPenalty = 0) => {
    const rx = src.col + 0.5;
    const ry = src.row + 0.5;
    const cx = col + 0.5;
    const cy = row + 0.5;

    const gridDist = Math.hypot(cx - rx, cy - ry);
    const distanceMeters = Math.max(1, gridDist * cellMeters);

    let totalAttenuation = 0;
    const windowHitPoints = [];

    // 1. فحص تقاطع الإشارة مع النوافذ المرسومة
    for (const win of windows) {
      const hit = getIntersectionPoint(rx, ry, cx, cy, win.x1, win.y1, win.x2, win.y2);
      if (hit) {
        windowHitPoints.push(hit);
        totalAttenuation += windowLoss;
      }
    }

    // 2. فحص تقاطع الإشارة مع الجدران (مع استثناء الفتحات التي تحتوي على نافذة)
    for (const w of walls) {
      const hit = getIntersectionPoint(rx, ry, cx, cy, w.x1, w.y1, w.x2, w.y2);
      if (hit) {
        const passedThroughWindow = windowHitPoints.some((pt) =>
          isPointOnSegment(pt.x, pt.y, w.x1, w.y1, w.x2, w.y2)
        );
        if (!passedThroughWindow) {
          const loss = WALL_TYPES[w.kind] ? WALL_TYPES[w.kind].loss : defaultWallLoss;
          totalAttenuation += loss;
        }
      }
    }

    // 3. عقوبة ارتداد بسيطة إذا كان الراوتر ملاصقاً لنافذة عازلة للحرارة
    let reflectionPenalty = 0;
    if (glassType === 'insulated' && windows.length > 0) {
      for (const win of windows) {
        const midX = (win.x1 + win.x2) / 2;
        const midY = (win.y1 + win.y2) / 2;
        if (Math.hypot(rx - midX, ry - midY) < 1.3) {
          reflectionPenalty = 3;
          break;
        }
      }
    }

    return Math.round(
      -38 - 22 * Math.log10(distanceMeters) - totalAttenuation - extraFloorPenalty - reflectionPenalty
    );
  };

  const mainRssi = getSingleSourceRssi(router, floorPenalty);
  if (!extender) return mainRssi;

  const extRssi = getSingleSourceRssi(extender, Math.min(floorPenalty, 4)) - 3;
  return Math.max(mainRssi, extRssi);
}

function evaluateFloorplan(
  router,
  elements,
  defaultWallLoss,
  floorPenalty,
  cellMeters,
  glassType,
  extender = null
) {
  let totalRssi = 0;
  let minRssi = 0;
  let deadCells = 0;
  const grid = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    const rowCells = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const rssi = calculateSignalAt(
        c,
        r,
        router,
        elements,
        defaultWallLoss,
        floorPenalty,
        cellMeters,
        glassType,
        extender
      );
      totalRssi += rssi;
      if (rssi < minRssi) minRssi = rssi;
      if (rssi < -72) deadCells++;
      rowCells.push({ col: c, row: r, rssi });
    }
    grid.push(rowCells);
  }

  const totalCells = GRID_SIZE * GRID_SIZE;
  const avgRssi = Math.round(totalRssi / totalCells);
  const coveragePercent = Math.round(((totalCells - deadCells) / totalCells) * 100);
  const deadAreaM2 = Math.round((deadCells / totalCells) * (cellMeters * GRID_SIZE) ** 2);
  const retentionRatio = Math.max(0.08, Math.min(1, (minRssi + 90) / 42));

  return { grid, avgRssi, minRssi, deadCells, deadAreaM2, coveragePercent, retentionRatio };
}

function getSignalColor(rssi) {
  if (rssi >= -56) return '#10B981';
  if (rssi >= -65) return '#34D399';
  if (rssi >= -72) return '#FBBF24';
  if (rssi >= -80) return '#F87171';
  return '#DC2626';
}

export default function App() {
  const [areaInput, setAreaInput] = useState('120');
  const [wallType, setWallType] = useState('concrete');
  const [floorType, setFloorType] = useState('apartment');
  const [glassType, setGlassType] = useState('standard');

  const [layoutKey, setLayoutKey] = useState('standard');
  const [elements, setElements] = useState(LAYOUT_SHAPES.standard.elements);
  const [mapTool, setMapTool] = useState('router'); // 'router' | 'concrete' | 'gypsum' | 'window'

  const [routerPos, setRouterPos] = useState(LAYOUT_SHAPES.standard.initialRouter);
  const [extenderPos, setExtenderPos] = useState(null);
  const [budget, setBudget] = useState('150');

  const [netMetrics, setNetMetrics] = useState(null);
  const [netLoading, setNetLoading] = useState(false);

  const [baselineStats, setBaselineStats] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [activeTab, setActiveTab] = useState('customer');

  const numericArea = Math.max(20, parseFloat(areaInput) || 120);
  const cellMeters = Math.sqrt(numericArea) / GRID_SIZE;
  const defaultWallLoss = WALL_TYPES[wallType].loss;
  const floorPenalty = FLOOR_TYPES[floorType].penalty;

  const windowCount = useMemo(
    () => elements.filter((el) => el.kind === 'window').length,
    [elements]
  );
  const wallCount = useMemo(
    () => elements.filter((el) => el.kind !== 'window').length,
    [elements]
  );

  const stats = useMemo(
    () =>
      evaluateFloorplan(
        routerPos,
        elements,
        defaultWallLoss,
        floorPenalty,
        cellMeters,
        glassType,
        extenderPos
      ),
    [routerPos, elements, defaultWallLoss, floorPenalty, cellMeters, glassType, extenderPos]
  );

  const cornerSpeedMbps = netMetrics
    ? Math.max(2, Math.round(netMetrics.downloadMbps * stats.retentionRatio))
    : null;

  const handleSelectLayout = (key) => {
    setLayoutKey(key);
    setElements(LAYOUT_SHAPES[key].elements.map((el) => ({ ...el })));
    setRouterPos(LAYOUT_SHAPES[key].initialRouter);
    setExtenderPos(null);
    setBaselineStats(null);
    setRecommendation(null);
  };

  const handleDefaultWallTypeChange = (newType) => {
    setWallType(newType);
    setElements((prev) =>
      prev.map((el) => (el.kind === 'window' ? el : { ...el, kind: newType }))
    );
    setExtenderPos(null);
    setRecommendation(null);
  };

  // التفاعل مع مربعات الخريطة (تحريك الراوتر أو رسم/تدوير/حذف جدار أو نافذة)
  const handleCellPress = (col, row) => {
    if (mapTool === 'router') {
      setRouterPos({ col, row });
      setExtenderPos(null);
      return;
    }

    const kind = mapTool; // 'concrete' | 'gypsum' | 'window'
    const vx = col === GRID_SIZE - 1 ? col : col + 1;
    const vy2 = Math.min(GRID_SIZE, row + 2);
    const hy = row === GRID_SIZE - 1 ? row : row + 1;
    const hx2 = Math.min(GRID_SIZE, col + 2);

    const vIndex = elements.findIndex(
      (el) => el.kind === kind && el.x1 === vx && el.y1 === row && el.x2 === vx && el.y2 === vy2
    );
    const hIndex = elements.findIndex(
      (el) => el.kind === kind && el.x1 === col && el.y1 === hy && el.x2 === hx2 && el.y2 === hy
    );

    const nextElements = [...elements];
    if (vIndex !== -1) {
      nextElements[vIndex] = {
        id: `h_${kind}_${col}_${row}_${Date.now()}`,
        x1: col,
        y1: hy,
        x2: hx2,
        y2: hy,
        kind,
      };
    } else if (hIndex !== -1) {
      nextElements.splice(hIndex, 1);
    } else {
      nextElements.push({
        id: `v_${kind}_${col}_${row}_${Date.now()}`,
        x1: vx,
        y1: row,
        x2: vx,
        y2: vy2,
        kind,
      });
    }

    setElements(nextElements);
    setExtenderPos(null);
    setRecommendation(null);
  };

  const runRealNetworkDiagnostics = async () => {
    setNetLoading(true);
    try {
      const pings = [];
      for (let i = 0; i < 3; i++) {
        const t0 = Date.now();
        await fetch(`https://www.google.com/generate_204?t=${t0}`, { cache: 'no-store' });
        pings.push(Date.now() - t0);
      }
      const avgPing = Math.round(pings.reduce((a, b) => a + b, 0) / pings.length);
      const jitter = Math.max(...pings) - Math.min(...pings);

      const bytesToTest = 1500000;
      const dlStart = Date.now();
      const dlRes = await fetch(`https://speed.cloudflare.com/__down?bytes=${bytesToTest}`, {
        cache: 'no-store',
      });
      await dlRes.text();
      const dlSeconds = Math.max(0.05, (Date.now() - dlStart) / 1000);
      const downloadMbps = Math.max(1, Math.round((bytesToTest * 8) / (dlSeconds * 1000000)));

      let ispName = 'شبكة محلية نشطة';
      try {
        const ispRes = await fetch('https://ipwho.is/');
        const ispJson = await ispRes.json();
        if (ispJson && ispJson.connection && ispJson.connection.isp) {
          ispName = ispJson.connection.isp;
        }
      } catch (_) {}

      setNetMetrics({
        pingMs: avgPing,
        jitterMs: jitter,
        downloadMbps,
        ispName,
      });
    } catch (e) {
      setNetMetrics({
        pingMs: 85,
        jitterMs: 14,
        downloadMbps: 45,
        ispName: 'وضع محلي (بدون اتصال إنترنت)',
      });
    } finally {
      setNetLoading(false);
    }
  };

  const runAIOptimization = () => {
    const before = { ...stats };
    setBaselineStats(before);

    let bestRouter = routerPos;
    let bestEval = before;

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const candidate = { col: c, row: r };
        const result = evaluateFloorplan(
          candidate,
          elements,
          defaultWallLoss,
          floorPenalty,
          cellMeters,
          glassType,
          null
        );
        if (
          result.coveragePercent > bestEval.coveragePercent ||
          (result.coveragePercent === bestEval.coveragePercent && result.avgRssi > bestEval.avgRssi)
        ) {
          bestEval = result;
          bestRouter = candidate;
        }
      }
    }

    setRouterPos(bestRouter);
    setExtenderPos(null);

    const glassTip =
      windowCount > 0 && glassType === 'insulated'
        ? ' (أبعِد الراوتر متراً عن النوافذ العازلة لتفادي ارتداد الإشارة).'
        : windowCount > 0
        ? ' (تمت محاذاة الراوتر للاستفادة من نفاذية النوافذ بين الغرف).'
        : '';

    const numericBudget = parseFloat(budget) || 0;
    if (bestEval.coveragePercent >= 88 || numericBudget < 100) {
      setRecommendation({
        tier: 'حل مجاني (0 ريال)',
        title: `انقل الراوتر إلى النقطة (${bestRouter.col + 1}, ${bestRouter.row + 1})`,
        detail:
          bestEval.coveragePercent >= 88
            ? `بناءً على مساحة ${numericArea} م² وتوزيع الجدران (${wallCount}) والنوافذ (${windowCount})، يكفي تعديل موقع الراوتر لإزالة المناطق الميتة مجاناً.${glassTip}`
            : `تم تحسين التغطية مجاناً إلى ${bestEval.coveragePercent}%. بسبب (${FLOOR_TYPES[floorType].label}) وعزل الجدران، تحتاج ميزانية 100 ريال فأكثر لإضافة مقوٍّ.${glassTip}`,
        cost: 0,
      });
      return;
    }

    let bestExt = { col: 6, row: 6 };
    let bestWithExt = bestEval;

    for (let r = 0; r < GRID_SIZE; r += 2) {
      for (let c = 0; c < GRID_SIZE; c += 2) {
        const candidateExt = { col: c, row: r };
        const result = evaluateFloorplan(
          bestRouter,
          elements,
          defaultWallLoss,
          floorPenalty,
          cellMeters,
          glassType,
          candidateExt
        );
        if (result.coveragePercent > bestWithExt.coveragePercent) {
          bestWithExt = result;
          bestExt = candidateExt;
        }
      }
    }

    setExtenderPos(bestExt);
    const deviceCost = numericBudget >= 250 ? 229 : 119;
    const deviceName =
      numericBudget >= 250 ? 'نظام Mesh ثنائي النطاق' : 'مقوي إشارة Wi-Fi 6 اقتصادي';

    setRecommendation({
      tier: `تحسين هجين (${deviceCost} ريال ضمن ميزانيتك)`,
      title: `انقل الراوتر إلى (${bestRouter.col + 1}, ${bestRouter.row + 1}) + أضف ${deviceName} عند (${bestExt.col + 1}, ${bestExt.row + 1})`,
      detail: `نظراً لمساحة ${numericArea} م² وعزل الجدران/السقف، يرفع هذا الحل التغطية إلى ${bestWithExt.coveragePercent}% بأقل تكلفة.${glassTip}`,
      cost: deviceCost,
    });
  };

  // ترتيب الرسم بحيث تظهر النوافذ بوضوح فوق الجدران
  const sortedElements = useMemo(() => {
    const wallsOnly = elements.filter((el) => el.kind !== 'window');
    const windowsOnly = elements.filter((el) => el.kind === 'window');
    return [...wallsOnly, ...windowsOnly];
  }, [elements]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.brand}>Xtend AI</Text>
          <Text style={styles.tagline}>تغطية أقوى.. وإنفاق أذكى | Telethon 2026</Text>
        </View>

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'customer' && styles.tabBtnActive]}
            onPress={() => setActiveTab('customer')}
          >
            <Text style={[styles.tabText, activeTab === 'customer' && styles.tabTextActive]}>
              تطبيق العميل (التشخيص)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'telecom' && styles.tabBtnActive]}
            onPress={() => setActiveTab('telecom')}
          >
            <Text style={[styles.tabText, activeTab === 'telecom' && styles.tabTextActive]}>
              عائد شركة الاتصالات
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'customer' ? (
          <>
            {/* 1. القياس الفعلي للشبكة المتصلة */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>1. فحص شبكتكِ الحقيقية من الآيفون</Text>

              <TouchableOpacity
                style={styles.pingBtn}
                onPress={runRealNetworkDiagnostics}
                disabled={netLoading}
              >
                {netLoading ? (
                  <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>
                    <ActivityIndicator color="#38BDF8" size="small" />
                    <Text style={styles.pingBtnText}>جاري قياس السرعة والاستجابة الفعلية...</Text>
                  </View>
                ) : (
                  <Text style={styles.pingBtnText}>
                    {netMetrics
                      ? 'إعادة فحص سرعة الإنترنت الحقيقية (Live Speed & Ping)'
                      : 'ابدأ فحص شبكتكِ الفعلي الآن (Speed + Ping + ISP)'}
                  </Text>
                )}
              </TouchableOpacity>

              {netMetrics && (
                <View style={styles.realNetBox}>
                  <Text style={styles.ispText}>📡 المزود المتصل: {netMetrics.ispName}</Text>
                  <View style={styles.metricsRow}>
                    <View style={styles.metricBox}>
                      <Text style={styles.metricLabel}>السرعة عند الراوتر</Text>
                      <Text style={[styles.metricValue, { color: '#38BDF8' }]}>
                        {netMetrics.downloadMbps} Mbps
                      </Text>
                    </View>
                    <View style={styles.metricBox}>
                      <Text style={styles.metricLabel}>السرعة بأضعف زاوية</Text>
                      <Text
                        style={[
                          styles.metricValue,
                          { color: cornerSpeedMbps < 15 ? '#EF4444' : '#10B981' },
                        ]}
                      >
                        {cornerSpeedMbps} Mbps
                      </Text>
                    </View>
                    <View style={styles.metricBox}>
                      <Text style={styles.metricLabel}>الاستجابة (Ping)</Text>
                      <Text style={styles.metricValue}>{netMetrics.pingMs} ms</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* 2. مواصفات الغرفة / الشقة الفعلية */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>2. مواصفات غرفتكِ أو شقتكِ</Text>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>المساحة التقريبية (م²):</Text>
                <TextInput
                  style={styles.smallInput}
                  keyboardType="numeric"
                  value={areaInput}
                  onChangeText={(val) => {
                    setAreaInput(val);
                    setExtenderPos(null);
                    setRecommendation(null);
                  }}
                  placeholder="120"
                  placeholderTextColor="#64748B"
                />
              </View>

              <Text style={styles.subLabel}>الدور وموقع الراوتر:</Text>
              <View style={styles.chipWrap}>
                {Object.keys(FLOOR_TYPES).map((key) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.choiceChip, floorType === key && styles.choiceChipActive]}
                    onPress={() => {
                      setFloorType(key);
                      setExtenderPos(null);
                      setRecommendation(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        floorType === key && styles.choiceChipTextActive,
                      ]}
                    >
                      {FLOOR_TYPES[key].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.hintText}>• {FLOOR_TYPES[floorType].note}</Text>

              <Text style={[styles.subLabel, { marginTop: 10 }]}>نوع الجدران الافتراضي:</Text>
              <View style={styles.chipWrap}>
                {Object.keys(WALL_TYPES).map((key) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.choiceChip, wallType === key && styles.choiceChipActive]}
                    onPress={() => handleDefaultWallTypeChange(key)}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        wallType === key && styles.choiceChipTextActive,
                      ]}
                    >
                      {WALL_TYPES[key].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.hintText}>• {WALL_TYPES[wallType].desc}</Text>

              <Text style={[styles.subLabel, { marginTop: 10 }]}>
                نوع زجاج النوافذ (المعروضة باللون الأزرق على الخريطة):
              </Text>
              <View style={styles.chipWrap}>
                {Object.keys(GLASS_TYPES).map((key) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.choiceChip, glassType === key && styles.choiceChipActive]}
                    onPress={() => {
                      setGlassType(key);
                      setExtenderPos(null);
                      setRecommendation(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        glassType === key && styles.choiceChipTextActive,
                      ]}
                    >
                      {GLASS_TYPES[key].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.hintText}>• {GLASS_TYPES[glassType].note}</Text>
            </View>

            {/* 3. الخريطة التفاعلية ورسم الجدران والنوافذ باللمس */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                3. مخطط الغرفة التفاعلي (ارسم الجدران والنوافذ باللمس)
              </Text>

              <View style={styles.chipWrap}>
                {Object.keys(LAYOUT_SHAPES).map((key) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.choiceChip, layoutKey === key && styles.choiceChipActive]}
                    onPress={() => handleSelectLayout(key)}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        layoutKey === key && styles.choiceChipTextActive,
                      ]}
                    >
                      {LAYOUT_SHAPES[key].name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.subLabel, { marginTop: 8 }]}>
                اختر أداة اللمس (لمسة: عمودي | لمستين: أفقي | 3: حذف):
              </Text>
              <View style={styles.chipWrap}>
                <TouchableOpacity
                  style={[styles.toolChip, mapTool === 'router' && styles.toolChipActive]}
                  onPress={() => setMapTool('router')}
                >
                  <Text style={[styles.toolText, mapTool === 'router' && styles.toolTextActive]}>
                    📡 تحريك الراوتر
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toolChip, mapTool === 'concrete' && styles.toolChipActive]}
                  onPress={() => setMapTool('concrete')}
                >
                  <Text style={[styles.toolText, mapTool === 'concrete' && styles.toolTextActive]}>
                    🧱 جدار خرساني
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toolChip, mapTool === 'gypsum' && styles.toolChipActive]}
                  onPress={() => setMapTool('gypsum')}
                >
                  <Text style={[styles.toolText, mapTool === 'gypsum' && styles.toolTextActive]}>
                    ⬜ جدار جبس
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toolChip, mapTool === 'window' && styles.windowToolActive]}
                  onPress={() => setMapTool('window')}
                >
                  <Text style={[styles.toolText, mapTool === 'window' && styles.windowToolTextActive]}>
                    🪟 دريشة ({windowCount})
                  </Text>
                </TouchableOpacity>
                {elements.length > 0 && (
                  <TouchableOpacity
                    style={styles.clearBtn}
                    onPress={() => {
                      setElements([]);
                      setExtenderPos(null);
                    }}
                  >
                    <Text style={styles.clearBtnText}>مسح الكل</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.mapWrapper}>
                <View style={styles.gridContainer}>
                  {stats.grid.map((rowArr, rIdx) => (
                    <View key={rIdx} style={styles.gridRow}>
                      {rowArr.map((cell) => {
                        const isRouter =
                          routerPos.col === cell.col && routerPos.row === cell.row;
                        const isExt =
                          extenderPos &&
                          extenderPos.col === cell.col &&
                          extenderPos.row === cell.row;
                        return (
                          <TouchableOpacity
                            key={cell.col}
                            activeOpacity={0.7}
                            onPress={() => handleCellPress(cell.col, cell.row)}
                            style={[
                              styles.cell,
                              { backgroundColor: getSignalColor(cell.rssi) },
                            ]}
                          >
                            {isRouter && <Text style={styles.iconText}>📡</Text>}
                            {isExt && <Text style={styles.iconText}>📶</Text>}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ))}

                  {sortedElements.map((el) => {
                    const cellSize = 24;
                    const isVertical = el.x1 === el.x2;
                    const isWindow = el.kind === 'window';
                    const bgColor = isWindow
                      ? '#38BDF8'
                      : WALL_TYPES[el.kind]
                      ? WALL_TYPES[el.kind].color
                      : '#0F172A';

                    return (
                      <View
                        key={el.id}
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          left: el.x1 * cellSize - (isVertical ? (isWindow ? 3 : 2) : 0),
                          top: el.y1 * cellSize - (isVertical ? 0 : isWindow ? 3 : 2),
                          width: isVertical ? (isWindow ? 6 : 4) : (el.x2 - el.x1) * cellSize,
                          height: isVertical ? (el.y2 - el.y1) * cellSize : isWindow ? 6 : 4,
                          backgroundColor: bgColor,
                          borderWidth: isWindow ? 1 : 0,
                          borderColor: '#FFFFFF',
                          borderRadius: isWindow ? 2 : 0,
                        }}
                      />
                    );
                  })}
                </View>

                <View style={styles.legendRow}>
                  <Text style={styles.legendItem}>🟢 ممتاز</Text>
                  <Text style={styles.legendItem}>🟡 متوسط</Text>
                  <Text style={styles.legendItem}>🔴 ميت</Text>
                  <Text style={[styles.legendItem, { color: '#38BDF8', fontWeight: '700' }]}>
                    ▬ دريشة
                  </Text>
                </View>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>نسبة التغطية</Text>
                  <Text style={styles.metricValue}>{stats.coveragePercent}%</Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>متوسط الإشارة</Text>
                  <Text style={styles.metricValue}>{stats.avgRssi} dBm</Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricLabel}>مناطق ميتة</Text>
                  <Text style={[styles.metricValue, { color: '#EF4444' }]}>
                    {stats.deadAreaM2} م²
                  </Text>
                </View>
              </View>
            </View>

            {/* 4. المحرك المالي الذكي */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>4. المحرك المالي الذكي (Zero-Cost First)</Text>

              <View style={styles.inputRow}>
                <Text style={styles.inputLabel}>ميزانيتك القصوى (ريال):</Text>
                <TextInput
                  style={styles.smallInput}
                  keyboardType="numeric"
                  value={budget}
                  onChangeText={setBudget}
                  placeholder="0"
                  placeholderTextColor="#64748B"
                />
              </View>

              <TouchableOpacity style={styles.optimizeBtn} onPress={runAIOptimization}>
                <Text style={styles.optimizeBtnText}>
                  تشغيل الذكاء الاصطناعي لتحسين التغطية
                </Text>
              </TouchableOpacity>
            </View>

            {recommendation && baselineStats && (
              <View style={[styles.card, styles.resultCard]}>
                <Text style={styles.badge}>{recommendation.tier}</Text>
                <Text style={styles.recTitle}>{recommendation.title}</Text>
                <Text style={styles.recDetail}>{recommendation.detail}</Text>

                <View style={styles.compareBox}>
                  <Text style={styles.compareTitle}>نتيجة التحقق (قبل vs بعد التحسين):</Text>
                  <Text style={styles.compareText}>
                    • التغطية ارتفعت من {baselineStats.coveragePercent}% إلى{' '}
                    <Text style={{ fontWeight: 'bold', color: '#10B981' }}>
                      {stats.coveragePercent}%
                    </Text>
                  </Text>
                  <Text style={styles.compareText}>
                    • متوسط الإشارة تحسّن من {baselineStats.avgRssi} dBm إلى{' '}
                    <Text style={{ fontWeight: 'bold', color: '#10B981' }}>
                      {stats.avgRssi} dBm
                    </Text>
                  </Text>
                  {netMetrics && (
                    <Text style={styles.compareText}>
                      • السرعة بأضعف زاوية ارتفعت من{' '}
                      {Math.max(2, Math.round(netMetrics.downloadMbps * baselineStats.retentionRatio))}{' '}
                      Mbps إلى{' '}
                      <Text style={{ fontWeight: 'bold', color: '#38BDF8' }}>
                        {cornerSpeedMbps} Mbps
                      </Text>
                    </Text>
                  )}
                  <Text style={styles.compareText}>
                    • التكلفة الفعلية: {recommendation.cost} ريال فقط
                  </Text>
                </View>
              </View>
            )}
          </>
        ) : (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>لوحة الأثر التشغيلي لشركة الاتصالات</Text>
            <Text style={styles.recDetail}>
              يفصل Xtend AI بين مشاكل سرعة الخط الخارجي ومشاكل عزل الجدران والنوافذ الداخلية قبل فتح تذكرة صيانة ميدانية:
            </Text>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiNumber}>68%</Text>
              <Text style={styles.kpiDesc}>
                نسبة المشاكل المحلولة ذاتياً بتغيير مكان الراوتر دون إرسال فني ميداني
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiNumber}>150 ريال</Text>
              <Text style={styles.kpiDesc}>
                متوسط التوفير المباشر لكل زيارة دعم فني تم تجنبها
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiNumber}>تشخيص مزدوج جاهز</Text>
              <Text style={styles.kpiDesc}>
                في حال تعذر الحل الذاتي، يُرسل التطبيق سرعة الخط الفعلية + خريطة الجدران والنوافذ وdBm مباشرة لنظام الدعم الفني
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  scrollContent: { padding: 16, paddingBottom: 44 },
  header: { alignItems: 'center', marginBottom: 14, marginTop: 6 },
  brand: { fontSize: 28, fontWeight: '800', color: '#38BDF8', letterSpacing: 1 },
  tagline: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  tabRow: {
    flexDirection: 'row-reverse',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#0284C7' },
  tabText: { color: '#94A3B8', fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 12,
  },
  subLabel: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
    marginBottom: 8,
  },
  hintText: {
    color: '#38BDF8',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 4,
  },
  realNetBox: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 10,
    marginTop: 4,
  },
  ispText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  inputLabel: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  smallInput: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    width: 95,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
  chipWrap: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  choiceChip: {
    backgroundColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  choiceChipActive: { backgroundColor: '#38BDF8' },
  choiceChipText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  choiceChipTextActive: { color: '#0F172A', fontWeight: '700' },
  toolChip: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#475569',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toolChipActive: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  windowToolActive: {
    backgroundColor: '#38BDF8',
    borderColor: '#FFFFFF',
  },
  toolText: { color: '#CBD5E1', fontSize: 12, fontWeight: '600' },
  toolTextActive: { color: '#FFFFFF', fontWeight: '700' },
  windowToolTextActive: { color: '#0F172A', fontWeight: '800' },
  clearBtn: {
    backgroundColor: 'rgba(239,68,68,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearBtnText: { color: '#FCA5A5', fontSize: 12, fontWeight: '700' },
  mapWrapper: { alignItems: 'center', marginVertical: 8 },
  gridContainer: {
    width: 288,
    height: 288,
    borderWidth: 2,
    borderColor: '#475569',
    position: 'relative',
  },
  gridRow: { flexDirection: 'row' },
  cell: {
    width: 24,
    height: 24,
    borderWidth: 0.3,
    borderColor: 'rgba(15,23,42,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 14 },
  legendRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    width: 288,
    marginTop: 8,
  },
  legendItem: { color: '#CBD5E1', fontSize: 11 },
  metricsRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 8,
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  metricLabel: { color: '#94A3B8', fontSize: 10, marginBottom: 4, textAlign: 'center' },
  metricValue: { color: '#F8FAFC', fontSize: 15, fontWeight: '800' },
  pingBtn: {
    backgroundColor: '#334155',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  pingBtnText: { color: '#38BDF8', fontWeight: '700', fontSize: 13 },
  optimizeBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  optimizeBtnText: { color: '#0F172A', fontSize: 15, fontWeight: '800' },
  resultCard: { borderWidth: 1.5, borderColor: '#10B981' },
  badge: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(16,185,129,0.2)',
    color: '#34D399',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  recTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'right',
    marginBottom: 6,
  },
  recDetail: {
    color: '#CBD5E1',
    fontSize: 13,
    textAlign: 'right',
    lineHeight: 20,
    marginBottom: 12,
  },
  compareBox: { backgroundColor: '#0F172A', padding: 12, borderRadius: 10 },
  compareTitle: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 6,
  },
  compareText: { color: '#E2E8F0', fontSize: 13, textAlign: 'right', marginBottom: 4 },
  kpiCard: {
    backgroundColor: '#0F172A',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    alignItems: 'flex-end',
  },
  kpiNumber: { color: '#38BDF8', fontSize: 22, fontWeight: '800', marginBottom: 4 },
  kpiDesc: { color: '#CBD5E1', fontSize: 13, textAlign: 'right' },
});