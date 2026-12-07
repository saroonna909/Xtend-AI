import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  TextInput,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Modal,
  Linking,
  Alert,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

const LOGO_SOURCE = require('./assets/logo.jpg');

// ثوابت الإسقاط المعماري ثلاثي الأبعاد (Isometric Projection)
const TILE_W = 28;
const TILE_H = 15;
const TILE_SQ = TILE_W / Math.SQRT2;
const WALL_H = 26;
const SKEW_DEG = `${((Math.atan(TILE_H / TILE_W) * 180) / Math.PI).toFixed(2)}deg`;

const THEMES = {
  dark: {
    bg: '#090E1A',
    card: '#131C2E',
    surface: '#0D1525',
    border: '#22304A',
    text: '#F8FAFC',
    subText: '#94A3B8',
    accent: '#38BDF8',
    accentBg: '#0052FF',
    chipBg: '#1E293B',
    chipText: '#E2E8F0',
    success: '#10B981',
    danger: '#EF4444',
    statusBar: 'light-content',
  },
  light: {
    bg: '#F1F5F9',
    card: '#FFFFFF',
    surface: '#F8FAFC',
    border: '#CBD5E1',
    text: '#0F172A',
    subText: '#64748B',
    accent: '#0052FF',
    accentBg: '#0052FF',
    chipBg: '#E2E8F0',
    chipText: '#1E293B',
    success: '#059669',
    danger: '#DC2626',
    statusBar: 'dark-content',
  },
};

const STRINGS = {
  ar: {
    tagline: 'تغطية أقوى.. وإنفاق أذكى',
    modeCustomer: 'العميل',
    modeIsp: 'المشغّل',
    navScan: '1. الفحص',
    navAr: '2. مسح AR',
    navOptimize: '3. الحل',
    scanTitle: 'فحص الشبكة',
    btnScan: 'ابدأ الفحص',
    btnRescan: 'إعادة الفحص',
    scanning: 'جاري القياس...',
    routerSpeed: 'عند الراوتر',
    cornerSpeed: 'أضعف زاوية',
    pingLabel: 'الاستجابة',
    nextToAr: 'التالي: مسح الغرفة AR ←',
    arTitle: 'المسح المكاني AR',
    btnOpenAr: '🚶‍♂️ امشِ لمسح الغرفة (AR)',
    btnDemoWalk: '⚡ محاكاة المشي (Demo)',
    arScannedBadge: '✓ تم المسح ({w}م × {l}م • {area} م²)',
    arCamHeader: 'رادار المشي AR',
    arStepLabel: 'الخطوات',
    arHeadingLabel: 'الاتجاه',
    arSignalLabel: 'الإشارة',
    arInstruction: 'تحرّك في أرجاء الغرفة لقياس الإشارة واكتشاف الجدران تلقائياً',
    arStepBtn: '+ خطوة للأمام',
    arTurnBtn: '↻ انعطاف 90°',
    arFinishBtn: '✓ إنشاء المجسم 3D',
    wallLabel: 'نوع الجدران',
    walls: { concrete: 'خرسانة', brick: 'طوب', gypsum: 'جبس' },
    view3D: '3D',
    view2D: '2D',
    beforeBtn: 'قبل',
    afterBtn: 'بعد',
    tools: { router: '📡 راوتر', concrete: '🧱 جدار', window: '🪟 نافذة' },
    clearAll: 'مسح',
    metricCov: 'التغطية',
    metricSig: 'الإشارة',
    metricDead: 'مناطق ميتة',
    nextToOpt: 'التالي: تحسين التغطية ←',
    optTitle: 'التحسين الذكي',
    budgetLabel: 'الميزانية (ريال)',
    budgetFree: '0 (مجاني)',
    btnOptimize: 'تحديد أفضل موقع الآن',
    recFreeBadge: 'حل مجاني • 0 ريال',
    recPaidBadge: 'حل مقترح • {cost} ريال',
    stepRouterLabel: 'موقع الراوتر المقترح',
    stepExtLabel: 'موقع {device} المقترح',
    deviceExt: 'مقوّي Wi-Fi 6',
    deviceMesh: 'نظام Mesh',
    beforeAfter: 'النتيجة (قبل ← بعد)',
    covLabelShort: 'التغطية',
    deadLabelShort: 'المناطق الميتة',
    speedLabelShort: 'سرعة الزاوية',
    ispTitle: 'عائد مزود الخدمة (B2B2C)',
    monthlyTicketsLabel: 'الشكاوى الشهرية',
    annualSavingsLabel: 'التوفير السنوي المتوقع',
    visitsSavedLabel: 'زيارات فنية أقل',
    upsellRevLabel: 'عائد الأجهزة',
    settingsTitle: 'الإعدادات',
    language: 'اللغة / Language',
    appearance: 'المظهر',
    darkMode: 'ليلي',
    lightMode: 'نهاري',
    support: 'الدعم الفني',
    about: 'عن التطبيق',
    close: 'إغلاق',
    aboutBody:
      'XTEND AI يجمع بين الواقع المعزز (AR) والنمذجة ثلاثية الأبعاد لتحديد أفضل موقع للراوتر مجاناً قبل اقتراح أي أجهزة إضافية.',
  },
  en: {
    tagline: 'Stronger Signal. Smarter Spending.',
    modeCustomer: 'Customer',
    modeIsp: 'Provider',
    navScan: '1. Speed',
    navAr: '2. AR Scan',
    navOptimize: '3. Fix',
    scanTitle: 'Network Check',
    btnScan: 'Run Speed Test',
    btnRescan: 'Test Again',
    scanning: 'Testing...',
    routerSpeed: 'At Router',
    cornerSpeed: 'Weak Corner',
    pingLabel: 'Ping',
    nextToAr: 'Next: AR Room Scan →',
    arTitle: 'AR Spatial Scan',
    btnOpenAr: '🚶‍♂️ Walk to Scan Room (AR)',
    btnDemoWalk: '⚡ Auto Walk (Demo)',
    arScannedBadge: '✓ Scanned ({w}m × {l}m • {area} m²)',
    arCamHeader: 'AR Walk Radar',
    arStepLabel: 'Steps',
    arHeadingLabel: 'Heading',
    arSignalLabel: 'Signal',
    arInstruction: 'Walk around the room to map walls & live Wi-Fi signal',
    arStepBtn: '+ Step Forward',
    arTurnBtn: '↻ Turn 90°',
    arFinishBtn: '✓ Build 3D Room',
    wallLabel: 'Wall Type',
    walls: { concrete: 'Concrete', brick: 'Brick', gypsum: 'Gypsum' },
    view3D: '3D',
    view2D: '2D',
    beforeBtn: 'Before',
    afterBtn: 'After',
    tools: { router: '📡 Router', concrete: '🧱 Wall', window: '🪟 Glass' },
    clearAll: 'Clear',
    metricCov: 'Coverage',
    metricSig: 'Signal',
    metricDead: 'Dead Zone',
    nextToOpt: 'Next: Optimize Coverage →',
    optTitle: 'Smart Optimizer',
    budgetLabel: 'Budget (SAR)',
    budgetFree: '0 (Free)',
    btnOptimize: 'Find Best Placement',
    recFreeBadge: 'Zero-Cost • 0 SAR',
    recPaidBadge: 'Smart Upgrade • {cost} SAR',
    stepRouterLabel: 'Best Router Spot',
    stepExtLabel: 'Best {device} Spot',
    deviceExt: 'Wi-Fi 6 Extender',
    deviceMesh: 'Mesh System',
    beforeAfter: 'Impact (Before → After)',
    covLabelShort: 'Coverage',
    deadLabelShort: 'Dead Area',
    speedLabelShort: 'Corner Speed',
    ispTitle: 'Provider ROI (B2B2C)',
    monthlyTicketsLabel: 'Monthly Tickets',
    annualSavingsLabel: 'Annual OpEx Savings',
    visitsSavedLabel: 'Truck-Rolls Saved',
    upsellRevLabel: 'Hardware Margin',
    settingsTitle: 'Settings',
    language: 'Language / اللغة',
    appearance: 'Appearance',
    darkMode: 'Dark',
    lightMode: 'Light',
    support: 'Support',
    about: 'About',
    close: 'Close',
    aboutBody:
      'XTEND AI combines AR sensor-fusion scanning and 3D modeling to pinpoint the optimal router spot with zero extra hardware first.',
  },
};

function describeGridLocation(col, row, cols, rows, elements, lang) {
  const nx = (col + 0.5) / Math.max(1, cols);
  const ny = (row + 0.5) / Math.max(1, rows);

  let placeName = '';
  if (nx >= 0.35 && nx <= 0.65 && ny >= 0.35 && ny <= 0.65) {
    placeName = lang === 'ar' ? 'منتصف المساحة الرئيسية' : 'Center of Main Room';
  } else if (nx < 0.4 && ny < 0.42) {
    placeName = lang === 'ar' ? 'الجهة الأمامية اليسرى (قرب المدخل)' : 'Front-Left (Near Entrance)';
  } else if (nx > 0.6 && ny < 0.42) {
    placeName = lang === 'ar' ? 'الجهة الأمامية اليمنى' : 'Front-Right Lounge';
  } else if (ny < 0.35) {
    placeName = lang === 'ar' ? 'مقدمة الصالة المفتوحة' : 'Open Front Hall';
  } else if (nx < 0.35 && ny >= 0.35 && ny <= 0.65) {
    placeName = lang === 'ar' ? 'الجانب الأيسر الأوسط' : 'Middle-Left Wing';
  } else if (nx > 0.65 && ny >= 0.35 && ny <= 0.65) {
    placeName = lang === 'ar' ? 'الجانب الأيمن الأوسط' : 'Middle-Right Wing';
  } else if (nx < 0.4 && ny > 0.65) {
    placeName = lang === 'ar' ? 'الزاوية الخلفية اليسرى' : 'Back-Left Corner';
  } else if (nx > 0.6 && ny > 0.65) {
    placeName = lang === 'ar' ? 'الزاوية الخلفية اليمنى (الغرفة البعيدة)' : 'Back-Right Inner Room';
  } else {
    placeName = lang === 'ar' ? 'منتصف الجزء الخلفي' : 'Back-Center Hallway';
  }

  let nearWall = false;
  for (const el of elements) {
    const midX = (el.x1 + el.x2) / 2;
    const midY = (el.y1 + el.y2) / 2;
    if (el.kind !== 'window' && Math.hypot(col + 0.5 - midX, row + 0.5 - midY) <= 2.0) {
      nearWall = true;
      break;
    }
  }

  const placementTip = nearWall
    ? lang === 'ar'
      ? 'على الممر المفتوح قبل الجدار الفاصل بارتفاع 1.3 م'
      : 'Open passage before partition wall at 1.3m height'
    : lang === 'ar'
    ? 'موقع مكشوف ومرتفع بعيداً عن الزوايا المغلقة'
    : 'Elevated open spot away from enclosed corners';

  return { placeName, placementTip };
}

function SmartBrandLogo({ isDark, width = 124, height = 42 }) {
  const [processedUri, setProcessedUri] = useState(null);
  const hostRef = useRef(null);

  const processLoadedImg = (imgEl) => {
    if (!imgEl) return;
    try {
      const w = imgEl.naturalWidth || imgEl.width;
      const h = imgEl.naturalHeight || imgEl.height;
      if (!w || !h) return;

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgEl, 0, 0, w, h);

      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;

      const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
      let bgR = 0,
        bgG = 0,
        bgB = 0;
      for (const idx of corners) {
        bgR += data[idx];
        bgG += data[idx + 1];
        bgB += data[idx + 2];
      }
      bgR /= 4;
      bgG /= 4;
      bgB /= 4;

      const hasLightBg = bgR > 205 && bgG > 205 && bgB > 205;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        if (hasLightBg) {
          const distFromWhite = Math.hypot(255 - r, 255 - g, 255 - b);
          if (distFromWhite < 34) {
            data[i + 3] = 0;
            continue;
          } else if (distFromWhite < 82) {
            data[i + 3] = Math.round(data[i + 3] * ((distFromWhite - 34) / 48));
          }
        }

        if (isDark && data[i + 3] > 0) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const isBrightCyanWave = b - r > 75 && g > 110;
          if (!isBrightCyanWave && lum < 150) {
            data[i] = 255;
            data[i + 1] = 255;
            data[i + 2] = 255;
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      setProcessedUri(canvas.toDataURL('image/png'));
    } catch (_) {}
  };

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const timer = setTimeout(() => {
      if (hostRef.current && typeof hostRef.current.querySelector === 'function') {
        const imgTag = hostRef.current.querySelector('img');
        if (imgTag) {
          if (imgTag.complete && imgTag.naturalWidth > 0) {
            processLoadedImg(imgTag);
          } else {
            imgTag.onload = () => processLoadedImg(imgTag);
          }
        }
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [isDark]);

  return (
    <View ref={hostRef} style={[styles.transparentLogoWrap, { width, height }]}>
      {Platform.OS === 'web' && (
        <Image
          source={LOGO_SOURCE}
          onLoad={(e) => {
            if (e?.nativeEvent?.target) processLoadedImg(e.nativeEvent.target);
          }}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
        />
      )}
      <Image
        source={processedUri ? { uri: processedUri } : LOGO_SOURCE}
        style={styles.transparentLogoImg}
        resizeMode="contain"
      />
    </View>
  );
}

const WALL_LOSS = { concrete: 15, brick: 10, gypsum: 4 };

const INITIAL_ELEMENTS = [
  { id: 'w1', x1: 4, y1: 0, x2: 4, y2: 6, kind: 'concrete' },
  { id: 'w2', x1: 4, y1: 6, x2: 8, y2: 6, kind: 'concrete' },
  { id: 'win1', x1: 4, y1: 2, x2: 4, y2: 4, kind: 'window' },
];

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
  return Math.abs((py - y1) * (x2 - x1) - (px - x1) * (y2 - y1)) / len <= eps;
}

function calculateSignalAt(col, row, router, elements, defaultWallLoss, cellMeters, extender = null) {
  const windows = elements.filter((el) => el.kind === 'window');
  const walls = elements.filter((el) => el.kind !== 'window');

  const getSourceRssi = (src) => {
    const rx = src.col + 0.5;
    const ry = src.row + 0.5;
    const cx = col + 0.5;
    const cy = row + 0.5;
    const distanceMeters = Math.max(1, Math.hypot(cx - rx, cy - ry) * cellMeters);

    let attenuation = 0;
    const windowHits = [];

    for (const win of windows) {
      const hit = getIntersectionPoint(rx, ry, cx, cy, win.x1, win.y1, win.x2, win.y2);
      if (hit) {
        windowHits.push(hit);
        attenuation += 2;
      }
    }

    for (const w of walls) {
      const hit = getIntersectionPoint(rx, ry, cx, cy, w.x1, w.y1, w.x2, w.y2);
      if (hit) {
        const viaWindow = windowHits.some((pt) =>
          isPointOnSegment(pt.x, pt.y, w.x1, w.y1, w.x2, w.y2)
        );
        if (!viaWindow) {
          attenuation += WALL_LOSS[w.kind] || defaultWallLoss;
        }
      }
    }

    return Math.round(-38 - 22 * Math.log10(distanceMeters) - attenuation);
  };

  const mainRssi = getSourceRssi(router);
  if (!extender) return mainRssi;
  return Math.max(mainRssi, getSourceRssi(extender) - 3);
}

function evaluateFloorplan(router, elements, defaultWallLoss, cellMeters, cols = 9, rows = 9, extender = null) {
  let totalRssi = 0;
  let minRssi = 0;
  let deadCells = 0;
  const grid = [];

  for (let r = 0; r < rows; r++) {
    const rowCells = [];
    for (let c = 0; c < cols; c++) {
      const rssi = calculateSignalAt(c, r, router, elements, defaultWallLoss, cellMeters, extender);
      totalRssi += rssi;
      if (rssi < minRssi) minRssi = rssi;
      if (rssi < -72) deadCells++;
      rowCells.push({ col: c, row: r, rssi });
    }
    grid.push(rowCells);
  }

  const totalCells = cols * rows;
  const avgRssi = Math.round(totalRssi / totalCells);
  const coveragePercent = Math.round(((totalCells - deadCells) / totalCells) * 100);
  const deadAreaM2 = Math.round(deadCells * cellMeters * cellMeters);
  const retentionRatio = Math.max(0.08, Math.min(1, (minRssi + 90) / 42));

  return { grid, avgRssi, minRssi, deadCells, deadAreaM2, coveragePercent, retentionRatio };
}

function getSignalColor(rssi, is3D = false) {
  if (is3D) {
    if (rssi >= -56) return 'rgba(16, 185, 129, 0.86)';
    if (rssi >= -65) return 'rgba(52, 211, 153, 0.74)';
    if (rssi >= -72) return 'rgba(251, 191, 36, 0.66)';
    if (rssi >= -80) return 'rgba(248, 113, 113, 0.58)';
    return 'rgba(220, 38, 38, 0.54)';
  }
  if (rssi >= -56) return '#10B981';
  if (rssi >= -65) return '#34D399';
  if (rssi >= -72) return '#FBBF24';
  if (rssi >= -80) return '#F87171';
  return '#DC2626';
}

function IsometricRoom3D({
  stats,
  elements,
  routerPos,
  extenderPos,
  arPath,
  cols,
  rows,
  widthM,
  lengthM,
  onCellPress,
}) {
  const isoOffsetX = rows * (TILE_W / 2) + 18;
  const isoOffsetY = WALL_H + 22;
  const canvasW = (cols + rows) * (TILE_W / 2) + 36;
  const canvasH = WALL_H + 22 + (cols + rows) * (TILE_H / 2) + 28;

  const toIso = (gx, gy) => ({
    x: isoOffsetX + (gx - gy) * (TILE_W / 2),
    y: isoOffsetY + (gx + gy) * (TILE_H / 2),
  });

  const sorted3DElements = useMemo(() => {
    const walls = elements.filter((el) => el.kind !== 'window');
    const windows = elements.filter((el) => el.kind === 'window');
    return [...walls, ...windows].sort((a, b) => {
      const depthA = (a.x1 + a.x2) / 2 + (a.y1 + a.y2) / 2;
      const depthB = (b.x1 + b.x2) / 2 + (b.y1 + b.y2) / 2;
      return depthA - depthB;
    });
  }, [elements]);

  const safeRouterCol = Math.min(cols - 1, Math.max(0, routerPos.col));
  const safeRouterRow = Math.min(rows - 1, Math.max(0, routerPos.row));
  const routerIso = toIso(safeRouterCol + 0.5, safeRouterRow + 0.5);

  const extIso = extenderPos
    ? toIso(
        Math.min(cols - 1, Math.max(0, extenderPos.col)) + 0.5,
        Math.min(rows - 1, Math.max(0, extenderPos.row)) + 0.5
      )
    : null;

  const frontLeftMid = toIso(cols * 0.45, rows);
  const frontRightMid = toIso(cols, rows * 0.55);

  return (
    <View style={[styles.isoStage, { width: canvasW, height: canvasH }]}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: isoOffsetX - rows * (TILE_W / 2),
          top: isoOffsetY + rows * (TILE_H / 2) + (cols * TILE_H) / 4 + 2,
          width: cols * (TILE_W / 2),
          height: 11,
          backgroundColor: '#1E293B',
          transform: [{ skewY: SKEW_DEG }],
          borderBottomLeftRadius: 3,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: isoOffsetX,
          top: isoOffsetY + cols * (TILE_H / 2) + (rows * TILE_H) / 4 + 2,
          width: rows * (TILE_W / 2),
          height: 11,
          backgroundColor: '#0F172A',
          transform: [{ skewY: `-${SKEW_DEG}` }],
          borderBottomRightRadius: 3,
        }}
      />

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: isoOffsetX - rows * (TILE_W / 2),
          top: isoOffsetY - WALL_H + (rows * TILE_H) / 4,
          width: rows * (TILE_W / 2),
          height: WALL_H,
          backgroundColor: 'rgba(30, 41, 59, 0.65)',
          borderTopWidth: 2,
          borderTopColor: '#475569',
          transform: [{ skewY: `-${SKEW_DEG}` }],
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: isoOffsetX,
          top: isoOffsetY - WALL_H + (cols * TILE_H) / 4,
          width: cols * (TILE_W / 2),
          height: WALL_H,
          backgroundColor: 'rgba(15, 23, 42, 0.78)',
          borderTopWidth: 2,
          borderTopColor: '#334155',
          transform: [{ skewY: SKEW_DEG }],
        }}
      />

      {stats.grid.map((rowArr, rIdx) =>
        rowArr.map((cell) => {
          const center = toIso(cell.col + 0.5, cell.row + 0.5);
          return (
            <TouchableOpacity
              key={`${rIdx}_${cell.col}`}
              activeOpacity={0.75}
              onPress={() => onCellPress(cell.col, cell.row)}
              style={{
                position: 'absolute',
                left: center.x - TILE_SQ / 2,
                top: center.y - TILE_SQ / 2,
                width: TILE_SQ,
                height: TILE_SQ,
                backgroundColor: getSignalColor(cell.rssi, true),
                borderWidth: 0.4,
                borderColor: 'rgba(255, 255, 255, 0.14)',
                transform: [{ scaleY: TILE_H / TILE_W }, { rotate: '45deg' }],
              }}
            />
          );
        })
      )}

      {/* نقاط مسار المشي AR على الأرضية */}
      {arPath &&
        arPath.map((pt, idx) => {
          const c = Math.min(cols - 1, Math.max(0, pt.col));
          const r = Math.min(rows - 1, Math.max(0, pt.row));
          const isoPt = toIso(c + 0.5, r + 0.5);
          return (
            <View
              key={`ar_${idx}`}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: isoPt.x - 3,
                top: isoPt.y - 3,
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: '#38BDF8',
                borderWidth: 1,
                borderColor: '#FFFFFF',
              }}
            />
          );
        })}

      {sorted3DElements.map((el) => {
        const isVertical = el.x1 === el.x2;
        const isWindow = el.kind === 'window';
        const p1 = toIso(el.x1, el.y1);
        const p2 = toIso(el.x2, el.y2);

        const wallColor = isWindow
          ? 'rgba(56, 189, 248, 0.48)'
          : el.kind === 'concrete'
          ? isVertical
            ? '#334155'
            : '#1E293B'
          : el.kind === 'brick'
          ? '#64748B'
          : isVertical
          ? '#CBD5E1'
          : '#94A3B8';

        const capColor = isWindow ? '#38BDF8' : el.kind === 'concrete' ? '#64748B' : '#F8FAFC';

        if (isVertical) {
          const span = Math.max(1, el.y2 - el.y1);
          const segW = span * (TILE_W / 2);
          const midY = (p1.y + p2.y) / 2;
          return (
            <View
              key={el.id}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: p2.x,
                top: midY - WALL_H,
                width: segW,
                height: WALL_H,
                backgroundColor: wallColor,
                borderTopWidth: 2.5,
                borderTopColor: capColor,
                transform: [{ skewY: `-${SKEW_DEG}` }],
              }}
            />
          );
        } else {
          const span = Math.max(1, el.x2 - el.x1);
          const segW = span * (TILE_W / 2);
          const midY = (p1.y + p2.y) / 2;
          return (
            <View
              key={el.id}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: p1.x,
                top: midY - WALL_H,
                width: segW,
                height: WALL_H,
                backgroundColor: wallColor,
                borderTopWidth: 2.5,
                borderTopColor: capColor,
                transform: [{ skewY: SKEW_DEG }],
              }}
            />
          );
        }
      })}

      <View
        pointerEvents="none"
        style={[styles.dimBadge3D, { left: frontLeftMid.x - 32, top: frontLeftMid.y + 8 }]}
      >
        <Text style={styles.dimBadgeText}>{widthM} m</Text>
      </View>
      <View
        pointerEvents="none"
        style={[styles.dimBadge3D, { left: frontRightMid.x + 2, top: frontRightMid.y + 8 }]}
      >
        <Text style={styles.dimBadgeText}>{lengthM} m</Text>
      </View>

      <View
        pointerEvents="none"
        style={[
          styles.hardwarePin3D,
          { left: routerIso.x - 14, top: routerIso.y - 22, backgroundColor: '#0052FF' },
        ]}
      >
        <Text style={styles.hardwarePinIcon}>📡</Text>
      </View>

      {extIso && (
        <View
          pointerEvents="none"
          style={[
            styles.hardwarePin3D,
            { left: extIso.x - 14, top: extIso.y - 22, backgroundColor: '#10B981' },
          ]}
        >
          <Text style={styles.hardwarePinIcon}>📶</Text>
        </View>
      )}
    </View>
  );
}

export default function App() {
  const [lang, setLang] = useState('ar');
  const [themeMode, setThemeMode] = useState('dark');
  const [mainMode, setMainMode] = useState('customer'); // 'customer' | 'isp'
  const [activeStep, setActiveStep] = useState('scan'); // 'scan' | 'ar' | 'optimize'
  const [settingsOpen, setSettingsOpen] = useState(false);

  // بيانات الشبكة
  const [netMetrics, setNetMetrics] = useState(null);
  const [netLoading, setNetLoading] = useState(false);

  // بيانات الغرفة والمسح AR
  const [permission, requestPermission] = useCameraPermissions();
  const [arModalOpen, setArModalOpen] = useState(false);
  const [webStreamReady, setWebStreamReady] = useState(false);
  const [arSteps, setArSteps] = useState(0);
  const [arHeading, setArHeading] = useState(0);
  const [arPath, setArPath] = useState([{ col: 1, row: 1, rssi: -46 }]);
  const [arCursor, setArCursor] = useState({ col: 1, row: 1 });
  const [arScannedDone, setArScannedDone] = useState(false);

  const webVideoRef = useRef(null);
  const webStreamRef = useRef(null);
  const lastStepTimeRef = useRef(0);

  const [roomDimensions, setRoomDimensions] = useState({
    cols: 9,
    rows: 9,
    widthM: 10.0,
    lengthM: 10.0,
  });
  const [wallType, setWallType] = useState('concrete');
  const [viewMode, setViewMode] = useState('3d');
  const [elements, setElements] = useState(INITIAL_ELEMENTS);
  const [mapTool, setMapTool] = useState('router');
  const [routerPos, setRouterPos] = useState({ col: 1, row: 1 });
  const [extenderPos, setExtenderPos] = useState(null);

  // التحسين الذكي
  const [budget, setBudget] = useState('150');
  const [beforeSnapshot, setBeforeSnapshot] = useState(null);
  const [afterSnapshot, setAfterSnapshot] = useState(null);
  const [compareViewMode, setCompareViewMode] = useState('after');
  const [recommendation, setRecommendation] = useState(null);

  // حاسبة المشغّل
  const [monthlyTickets, setMonthlyTickets] = useState('100000');

  const t = STRINGS[lang];
  const theme = THEMES[themeMode];
  const isDark = themeMode === 'dark';
  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const areaM2 = Math.round(roomDimensions.widthM * roomDimensions.lengthM);
  const cellMeters = Math.sqrt(areaM2 / (roomDimensions.cols * roomDimensions.rows));
  const defaultWallLoss = WALL_LOSS[wallType];

  const activeRouterPos =
    beforeSnapshot && afterSnapshot && compareViewMode === 'before'
      ? beforeSnapshot.routerPos
      : routerPos;

  const activeExtenderPos =
    beforeSnapshot && afterSnapshot && compareViewMode === 'before'
      ? beforeSnapshot.extenderPos
      : extenderPos;

  const stats = useMemo(
    () =>
      evaluateFloorplan(
        activeRouterPos,
        elements,
        defaultWallLoss,
        cellMeters,
        roomDimensions.cols,
        roomDimensions.rows,
        activeExtenderPos
      ),
    [
      activeRouterPos,
      elements,
      defaultWallLoss,
      cellMeters,
      roomDimensions.cols,
      roomDimensions.rows,
      activeExtenderPos,
    ]
  );

  const cornerSpeedMbps = netMetrics
    ? Math.max(2, Math.round(netMetrics.downloadMbps * stats.retentionRatio))
    : null;

  const ispRoi = useMemo(() => {
    const tickets = Math.max(1000, parseFloat(monthlyTickets) || 100000);
    const annualTickets = tickets * 12;
    const annualVisitsSaved = Math.round(annualTickets * 0.68 * 0.35);
    const annualOpexSavingsMillion = ((annualVisitsSaved * 150) / 1000000).toFixed(1);
    const annualHardwareMarginMillion = ((annualTickets * 0.15 * 45) / 1000000).toFixed(1);
    return {
      annualVisitsSaved: annualVisitsSaved.toLocaleString('en-US'),
      annualOpexSavingsMillion,
      annualHardwareMarginMillion,
    };
  }, [monthlyTickets]);

  // تشغيل كاميرا الجوال وحساسات الحركة عند فتح شاشة AR
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const stopStream = () => {
      if (webStreamRef.current) {
        webStreamRef.current.getTracks().forEach((tr) => tr.stop());
        webStreamRef.current = null;
      }
      setWebStreamReady(false);
    };

    if (!arModalOpen) {
      stopStream();
      return;
    }

    let cancelled = false;
    if (navigator?.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((tr) => tr.stop());
            return;
          }
          webStreamRef.current = stream;
          setWebStreamReady(true);
          setTimeout(() => {
            if (webVideoRef.current) {
              webVideoRef.current.srcObject = stream;
              webVideoRef.current.play().catch(() => {});
            }
          }, 120);
        })
        .catch(() => setWebStreamReady(false));
    }

    const handleOrientation = (e) => {
      if (typeof e.alpha === 'number') {
        setArHeading(Math.round(e.alpha));
      }
    };

    const handleMotion = (e) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      const now = Date.now();
      if (mag > 12.6 && now - lastStepTimeRef.current > 650) {
        lastStepTimeRef.current = now;
        advanceArStep();
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    window.addEventListener('devicemotion', handleMotion);

    return () => {
      cancelled = true;
      stopStream();
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [arModalOpen]);

  const advanceArStep = (customHeading = null) => {
    setArSteps((s) => s + 1);
    setArCursor((prev) => {
      const deg = customHeading !== null ? customHeading : arHeading;
      const rad = (deg * Math.PI) / 180;
      const dx = Math.round(Math.cos(rad));
      const dy = Math.round(Math.sin(rad));
      const nextCol = Math.min(8, Math.max(0, prev.col + (dx === 0 && dy === 0 ? 1 : dx)));
      const nextRow = Math.min(8, Math.max(0, prev.row + dy));
      const rssi = calculateSignalAt(nextCol, nextRow, routerPos, elements, defaultWallLoss, cellMeters);
      setArPath((p) => [...p.slice(-24), { col: nextCol, row: nextRow, rssi }]);
      return { col: nextCol, row: nextRow };
    });
  };

  const openArWalkScanner = async () => {
    setArSteps(0);
    setArHeading(0);
    setArCursor({ col: 1, row: 1 });
    setArPath([{ col: 1, row: 1, rssi: -45 }]);

    if (Platform.OS === 'web') {
      try {
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          await DeviceMotionEvent.requestPermission();
        }
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          await DeviceOrientationEvent.requestPermission();
        }
      } catch (_) {}
    } else if (!permission?.granted) {
      await requestPermission().catch(() => {});
    }

    setArModalOpen(true);
  };

  const finalizeArRoom = (customCols = 10, customRows = 9, wM = 11.2, lM = 9.8, scannedElements = null, scannedPath = null) => {
    const builtElements = scannedElements || [
      { id: `ar_w1_${Date.now()}`, x1: 4, y1: 0, x2: 4, y2: 6, kind: wallType },
      { id: `ar_w2_${Date.now()}`, x1: 4, y1: 6, x2: 8, y2: 6, kind: wallType },
      { id: `ar_win_${Date.now()}`, x1: 4, y1: 2, x2: 4, y2: 4, kind: 'window' },
    ];

    setRoomDimensions({ cols: customCols, rows: customRows, widthM: wM, lengthM: lM });
    setElements(builtElements);
    setRouterPos({ col: 1, row: 1 });
    setExtenderPos(null);
    if (scannedPath) setArPath(scannedPath);
    setBeforeSnapshot(null);
    setAfterSnapshot(null);
    setRecommendation(null);
    setArScannedDone(true);
    setViewMode('3d');
    setArModalOpen(false);
  };

  const runInstantArDemoWalk = () => {
    const demoPath = [
      { col: 1, row: 1, rssi: -44 },
      { col: 2, row: 1, rssi: -49 },
      { col: 3, row: 1, rssi: -54 },
      { col: 5, row: 2, rssi: -69 },
      { col: 7, row: 3, rssi: -75 },
      { col: 7, row: 6, rssi: -79 },
      { col: 5, row: 7, rssi: -74 },
      { col: 2, row: 7, rssi: -63 },
    ];
    finalizeArRoom(10, 9, 11.5, 10.2, null, demoPath);
  };

  const resetOptimization = () => {
    setBeforeSnapshot(null);
    setAfterSnapshot(null);
    setRecommendation(null);
    setCompareViewMode('after');
  };

  const handleCellPress = (col, row) => {
    resetOptimization();
    if (mapTool === 'router') {
      setRouterPos({ col, row });
      setExtenderPos(null);
      return;
    }

    const kind = mapTool;
    const { cols, rows } = roomDimensions;
    const vx = col === cols - 1 ? col : col + 1;
    const vy2 = Math.min(rows, row + 2);
    const hy = row === rows - 1 ? row : row + 1;
    const hx2 = Math.min(cols, col + 2);

    const vIdx = elements.findIndex(
      (el) => el.kind === kind && el.x1 === vx && el.y1 === row && el.x2 === vx && el.y2 === vy2
    );
    const hIdx = elements.findIndex(
      (el) => el.kind === kind && el.x1 === col && el.y1 === hy && el.x2 === hx2 && el.y2 === hy
    );

    const next = [...elements];
    if (vIdx !== -1) {
      next[vIdx] = { id: `h_${Date.now()}`, x1: col, y1: hy, x2: hx2, y2: hy, kind };
    } else if (hIdx !== -1) {
      next.splice(hIdx, 1);
    } else {
      next.push({ id: `v_${Date.now()}`, x1: vx, y1: row, x2: vx, y2: vy2, kind });
    }
    setElements(next);
    setExtenderPos(null);
  };

  const runRealNetworkDiagnostics = async () => {
    setNetLoading(true);
    try {
      const pings = [];
      for (let i = 0; i < 3; i++) {
        const t0 = Date.now();
        await fetch(`https://speed.cloudflare.com/__down?bytes=100&t=${t0}`, { cache: 'no-store' });
        pings.push(Date.now() - t0);
      }
      const avgPing = Math.max(8, Math.round(pings.reduce((a, b) => a + b, 0) / pings.length));

      const bytes = 1200000;
      const dlStart = Date.now();
      const dlRes = await fetch(`https://speed.cloudflare.com/__down?bytes=${bytes}&t=${dlStart}`, {
        cache: 'no-store',
      });
      await dlRes.arrayBuffer();
      const dlSec = Math.max(0.05, (Date.now() - dlStart) / 1000);
      const downloadMbps = Math.max(5, Math.round((bytes * 8) / (dlSec * 1000000)));

      setNetMetrics({ pingMs: avgPing, downloadMbps });
    } catch (_) {
      setNetMetrics({ pingMs: 22, downloadMbps: 160 });
    } finally {
      setNetLoading(false);
    }
  };

  const runAIOptimization = () => {
    const { cols, rows } = roomDimensions;
    const currentEval = evaluateFloorplan(
      routerPos,
      elements,
      defaultWallLoss,
      cellMeters,
      cols,
      rows,
      extenderPos
    );

    const beforeData = {
      routerPos: { ...routerPos },
      extenderPos: extenderPos ? { ...extenderPos } : null,
      stats: currentEval,
    };

    let bestRouter = routerPos;
    let bestEval = currentEval;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const candidate = { col: c, row: r };
        const res = evaluateFloorplan(candidate, elements, defaultWallLoss, cellMeters, cols, rows, null);
        if (
          res.coveragePercent > bestEval.coveragePercent ||
          (res.coveragePercent === bestEval.coveragePercent && res.avgRssi > bestEval.avgRssi)
        ) {
          bestEval = res;
          bestRouter = candidate;
        }
      }
    }

    const numericBudget = parseFloat(budget) || 0;
    if (bestEval.coveragePercent >= 88 || numericBudget < 100) {
      setRouterPos(bestRouter);
      setExtenderPos(null);
      setBeforeSnapshot(beforeData);
      setAfterSnapshot({ routerPos: { ...bestRouter }, extenderPos: null, stats: bestEval });
      setCompareViewMode('after');
      setRecommendation({
        type: 'free',
        cost: 0,
        routerCoord: { ...bestRouter },
        extCoord: null,
      });
      return;
    }

    let bestExt = { col: Math.floor(cols / 2), row: Math.floor(rows / 2) };
    let bestWithExt = bestEval;

    for (let r = 0; r < rows; r += 2) {
      for (let c = 0; c < cols; c += 2) {
        const candidateExt = { col: c, row: r };
        const res = evaluateFloorplan(
          bestRouter,
          elements,
          defaultWallLoss,
          cellMeters,
          cols,
          rows,
          candidateExt
        );
        if (res.coveragePercent > bestWithExt.coveragePercent) {
          bestWithExt = res;
          bestExt = candidateExt;
        }
      }
    }

    setRouterPos(bestRouter);
    setExtenderPos(bestExt);
    setBeforeSnapshot(beforeData);
    setAfterSnapshot({ routerPos: { ...bestRouter }, extenderPos: { ...bestExt }, stats: bestWithExt });
    setCompareViewMode('after');

    setRecommendation({
      type: 'paid',
      cost: numericBudget >= 250 ? 229 : 119,
      isMesh: numericBudget >= 250,
      routerCoord: { ...bestRouter },
      extCoord: { ...bestExt },
    });
  };

  const routerLocationInfo = useMemo(() => {
    if (!recommendation?.routerCoord) return null;
    return describeGridLocation(
      recommendation.routerCoord.col,
      recommendation.routerCoord.row,
      roomDimensions.cols,
      roomDimensions.rows,
      elements,
      lang
    );
  }, [recommendation, roomDimensions, elements, lang]);

  const extenderLocationInfo = useMemo(() => {
    if (!recommendation?.extCoord) return null;
    return describeGridLocation(
      recommendation.extCoord.col,
      recommendation.extCoord.row,
      roomDimensions.cols,
      roomDimensions.rows,
      elements,
      lang
    );
  }, [recommendation, roomDimensions, elements, lang]);

  const currentCursorRssi =
    arPath.length > 0 ? arPath[arPath.length - 1].rssi : -45;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.statusBar} backgroundColor={theme.bg} />

      <View style={styles.appShell}>
        {/* شريط علوي مختصر */}
        <View
          style={[
            styles.headerBar,
            { flexDirection: rowDir, borderBottomColor: theme.border, backgroundColor: theme.bg },
          ]}
        >
          <View style={[styles.brandCluster, { flexDirection: rowDir }]}>
            <SmartBrandLogo isDark={isDark} width={118} height={38} />
          </View>

          <View style={[styles.headerControls, { flexDirection: rowDir }]}>
            <TouchableOpacity
              onPress={() => setMainMode(mainMode === 'customer' ? 'isp' : 'customer')}
              style={[
                styles.modePill,
                {
                  backgroundColor: mainMode === 'isp' ? theme.accentBg : theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '800',
                  color: mainMode === 'isp' ? '#FFFFFF' : theme.text,
                }}
              >
                {mainMode === 'customer' ? t.modeIsp : t.modeCustomer}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              style={[styles.iconPill, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.accent }}>
                {lang === 'ar' ? 'EN' : 'عربي'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setThemeMode(isDark ? 'light' : 'dark')}
              style={[styles.iconPill, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Text style={{ fontSize: 14 }}>{isDark ? '☀️' : '🌙'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSettingsOpen(true)}
              style={[styles.iconPill, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Text style={{ fontSize: 14 }}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* محتوى الصفحات */}
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {mainMode === 'isp' ? (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                {t.ispTitle}
              </Text>

              <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                {['50000', '100000', '250000'].map((preset) => {
                  const active = monthlyTickets === preset;
                  return (
                    <TouchableOpacity
                      key={preset}
                      style={[
                        styles.chip,
                        { backgroundColor: active ? theme.accentBg : theme.chipBg },
                      ]}
                      onPress={() => setMonthlyTickets(preset)}
                    >
                      <Text
                        style={[styles.chipText, { color: active ? '#FFFFFF' : theme.chipText }]}
                      >
                        {Number(preset).toLocaleString('en-US')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View
                style={[
                  styles.kpiHeroBox,
                  { backgroundColor: theme.surface, borderColor: theme.success },
                ]}
              >
                <Text style={[styles.kpiHeroNum, { color: theme.success }]}>
                  {ispRoi.annualOpexSavingsMillion} {isRTL ? 'مليون ريال / سنة' : 'M SAR / Yr'}
                </Text>
                <Text style={{ fontSize: 13, color: theme.text, fontWeight: '700' }}>
                  {t.annualSavingsLabel}
                </Text>
              </View>

              <View style={[styles.metricsRow, { flexDirection: rowDir }]}>
                <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {t.visitsSavedLabel}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.accent }]}>
                    {ispRoi.annualVisitsSaved}
                  </Text>
                </View>
                <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {t.upsellRevLabel}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.text }]}>
                    +{ispRoi.annualHardwareMarginMillion}M
                  </Text>
                </View>
              </View>
            </View>
          ) : activeStep === 'scan' ? (
            /* ==================== الصفحة 1: الفحص ==================== */
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                {t.scanTitle}
              </Text>

              {/* عدّاد السرعة الدائري */}
              <View style={styles.gaugeWrapper}>
                <View
                  style={[
                    styles.gaugeCircle,
                    {
                      borderColor: netMetrics ? theme.accent : theme.border,
                      backgroundColor: theme.surface,
                    },
                  ]}
                >
                  <Text style={[styles.gaugeBigNum, { color: theme.text }]}>
                    {netMetrics ? netMetrics.downloadMbps : '--'}
                  </Text>
                  <Text style={[styles.gaugeUnit, { color: theme.accent }]}>Mbps</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: theme.accentBg }]}
                onPress={runRealNetworkDiagnostics}
                disabled={netLoading}
              >
                {netLoading ? (
                  <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
                    <ActivityIndicator color="#FFFFFF" size="small" />
                    <Text style={styles.primaryBtnText}>{t.scanning}</Text>
                  </View>
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {netMetrics ? t.btnRescan : t.btnScan}
                  </Text>
                )}
              </TouchableOpacity>

              {netMetrics && (
                <View style={[styles.metricsRow, { flexDirection: rowDir, marginTop: 14 }]}>
                  <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.metricLabel, { color: theme.subText }]}>
                      {t.routerSpeed}
                    </Text>
                    <Text style={[styles.metricValue, { color: theme.accent }]}>
                      {netMetrics.downloadMbps} Mbps
                    </Text>
                  </View>
                  <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.metricLabel, { color: theme.subText }]}>
                      {t.cornerSpeed}
                    </Text>
                    <Text
                      style={[
                        styles.metricValue,
                        { color: cornerSpeedMbps < 15 ? theme.danger : theme.success },
                      ]}
                    >
                      {cornerSpeedMbps} Mbps
                    </Text>
                  </View>
                  <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.metricLabel, { color: theme.subText }]}>
                      {t.pingLabel}
                    </Text>
                    <Text style={[styles.metricValue, { color: theme.text }]}>
                      {netMetrics.pingMs} ms
                    </Text>
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.nextStepBtn,
                  { borderColor: theme.accent, backgroundColor: theme.surface },
                ]}
                onPress={() => setActiveStep('ar')}
              >
                <Text style={[styles.nextStepText, { color: theme.accent }]}>{t.nextToAr}</Text>
              </TouchableOpacity>
            </View>
          ) : activeStep === 'ar' ? (
            /* ==================== الصفحة 2: مسح AR والمجسم 3D ==================== */
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={[styles.sectionHeaderRow, { flexDirection: rowDir, marginBottom: 10 }]}>
                <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 0 }]}>
                  {t.arTitle}
                </Text>

                <View style={[styles.viewSwitchBox, { backgroundColor: theme.surface }]}>
                  <TouchableOpacity
                    style={[
                      styles.viewSwitchBtn,
                      viewMode === '3d' && { backgroundColor: theme.accentBg },
                    ]}
                    onPress={() => setViewMode('3d')}
                  >
                    <Text
                      style={[
                        styles.viewSwitchText,
                        { color: viewMode === '3d' ? '#FFFFFF' : theme.subText },
                      ]}
                    >
                      {t.view3D}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.viewSwitchBtn,
                      viewMode === '2d' && { backgroundColor: theme.accentBg },
                    ]}
                    onPress={() => setViewMode('2d')}
                  >
                    <Text
                      style={[
                        styles.viewSwitchText,
                        { color: viewMode === '2d' ? '#FFFFFF' : theme.subText },
                      ]}
                    >
                      {t.view2D}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* أزرار المسح بالواقع المعزز AR */}
              <View style={[styles.arActionRow, { flexDirection: rowDir }]}>
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 1.4, backgroundColor: theme.accentBg }]}
                  onPress={openArWalkScanner}
                >
                  <Text style={styles.primaryBtnText}>{t.btnOpenAr}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.demoWalkBtn,
                    { flex: 1, backgroundColor: theme.surface, borderColor: theme.accent },
                  ]}
                  onPress={runInstantArDemoWalk}
                >
                  <Text style={[styles.demoWalkText, { color: theme.accent }]}>
                    {t.btnDemoWalk}
                  </Text>
                </TouchableOpacity>
              </View>

              {arScannedDone && (
                <View
                  style={[
                    styles.scannedPill,
                    { backgroundColor: 'rgba(16,185,129,0.14)', borderColor: theme.success },
                  ]}
                >
                  <Text style={{ color: theme.success, fontSize: 12, fontWeight: '800' }}>
                    {t.arScannedBadge
                      .replace('{w}', String(roomDimensions.widthM))
                      .replace('{l}', String(roomDimensions.lengthM))
                      .replace('{area}', String(areaM2))}
                  </Text>
                </View>
              )}

              {/* اختيار نوع الجدران */}
              <View style={[styles.chipRow, { flexDirection: rowDir, marginTop: 8 }]}>
                {Object.keys(WALL_LOSS).map((key) => {
                  const active = wallType === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[
                        styles.chip,
                        { backgroundColor: active ? theme.accentBg : theme.chipBg },
                      ]}
                      onPress={() => {
                        setWallType(key);
                        setElements((prev) =>
                          prev.map((el) => (el.kind === 'window' ? el : { ...el, kind: key }))
                        );
                        resetOptimization();
                      }}
                    >
                      <Text
                        style={[styles.chipText, { color: active ? '#FFFFFF' : theme.chipText }]}
                      >
                        {t.walls[key]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* أدوات التعديل السريع على المجسم */}
              <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                {['router', 'concrete', 'window'].map((tool) => {
                  const active = mapTool === tool;
                  return (
                    <TouchableOpacity
                      key={tool}
                      style={[
                        styles.toolChip,
                        {
                          backgroundColor: active ? theme.accentBg : theme.surface,
                          borderColor: active ? theme.accent : theme.border,
                        },
                      ]}
                      onPress={() => setMapTool(tool)}
                    >
                      <Text
                        style={[styles.toolChipText, { color: active ? '#FFFFFF' : theme.text }]}
                      >
                        {t.tools[tool]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                {elements.length > 0 && (
                  <TouchableOpacity
                    style={[styles.clearChip, { borderColor: theme.danger }]}
                    onPress={() => {
                      setElements([]);
                      setExtenderPos(null);
                      resetOptimization();
                    }}
                  >
                    <Text style={[styles.clearChipText, { color: theme.danger }]}>
                      {t.clearAll}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* مسرح العرض ثلاثي الأبعاد */}
              <View
                style={[
                  styles.mapStageCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                {viewMode === '3d' ? (
                  <IsometricRoom3D
                    stats={stats}
                    elements={elements}
                    routerPos={activeRouterPos}
                    extenderPos={activeExtenderPos}
                    arPath={arScannedDone ? arPath : null}
                    cols={roomDimensions.cols}
                    rows={roomDimensions.rows}
                    widthM={roomDimensions.widthM}
                    lengthM={roomDimensions.lengthM}
                    onCellPress={handleCellPress}
                  />
                ) : (
                  <View
                    style={[
                      styles.gridContainer2D,
                      {
                        width: roomDimensions.cols * 26,
                        height: roomDimensions.rows * 26,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    {stats.grid.map((rowArr, rIdx) => (
                      <View key={rIdx} style={styles.gridRow}>
                        {rowArr.map((cell) => {
                          const isRouter =
                            activeRouterPos.col === cell.col && activeRouterPos.row === cell.row;
                          const isExt =
                            activeExtenderPos &&
                            activeExtenderPos.col === cell.col &&
                            activeExtenderPos.row === cell.row;
                          return (
                            <TouchableOpacity
                              key={cell.col}
                              activeOpacity={0.7}
                              onPress={() => handleCellPress(cell.col, cell.row)}
                              style={[
                                styles.cell2D,
                                { backgroundColor: getSignalColor(cell.rssi, false) },
                              ]}
                            >
                              {isRouter && <Text style={{ fontSize: 13 }}>📡</Text>}
                              {isExt && <Text style={{ fontSize: 13 }}>📶</Text>}
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* مؤشرات مختصرة */}
              <View style={[styles.metricsRow, { flexDirection: rowDir }]}>
                <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {t.metricCov}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.text }]}>
                    {stats.coveragePercent}%
                  </Text>
                </View>
                <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {t.metricSig}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.text }]}>
                    {stats.avgRssi} dBm
                  </Text>
                </View>
                <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {t.metricDead}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.danger }]}>
                    {stats.deadAreaM2} m²
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.nextStepBtn,
                  { borderColor: theme.accent, backgroundColor: theme.surface },
                ]}
                onPress={() => setActiveStep('optimize')}
              >
                <Text style={[styles.nextStepText, { color: theme.accent }]}>{t.nextToOpt}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* ==================== الصفحة 3: التحسين الذكي ==================== */
            <>
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                  {t.optTitle}
                </Text>

                {/* شرائح ميزانية سريعة */}
                <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                  {[
                    { val: '0', label: t.budgetFree },
                    { val: '150', label: '150 SAR' },
                    { val: '300', label: '300 SAR' },
                  ].map((item) => {
                    const active = budget === item.val;
                    return (
                      <TouchableOpacity
                        key={item.val}
                        style={[
                          styles.chip,
                          { flex: 1, alignItems: 'center', backgroundColor: active ? theme.accentBg : theme.chipBg },
                        ]}
                        onPress={() => setBudget(item.val)}
                      >
                        <Text
                          style={[styles.chipText, { color: active ? '#FFFFFF' : theme.chipText }]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.success, marginTop: 6 }]}
                  onPress={runAIOptimization}
                >
                  <Text style={styles.primaryBtnText}>{t.btnOptimize}</Text>
                </TouchableOpacity>
              </View>

              {recommendation && beforeSnapshot && afterSnapshot && routerLocationInfo && (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.card, borderColor: theme.success, borderWidth: 1.5 },
                  ]}
                >
                  <View style={[styles.sectionHeaderRow, { flexDirection: rowDir, marginBottom: 10 }]}>
                    <View style={styles.recBadge}>
                      <Text style={[styles.recBadgeText, { color: theme.success }]}>
                        {recommendation.type === 'free'
                          ? t.recFreeBadge
                          : t.recPaidBadge.replace('{cost}', String(recommendation.cost))}
                      </Text>
                    </View>

                    {/* زر معاينة قبل / بعد */}
                    <View style={[styles.viewSwitchBox, { backgroundColor: theme.surface }]}>
                      <TouchableOpacity
                        style={[
                          styles.viewSwitchBtn,
                          compareViewMode === 'before' && { backgroundColor: theme.danger },
                        ]}
                        onPress={() => {
                          setCompareViewMode('before');
                          setActiveStep('ar');
                        }}
                      >
                        <Text
                          style={[
                            styles.viewSwitchText,
                            { color: compareViewMode === 'before' ? '#FFFFFF' : theme.subText },
                          ]}
                        >
                          {t.beforeBtn}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.viewSwitchBtn,
                          compareViewMode === 'after' && { backgroundColor: theme.success },
                        ]}
                        onPress={() => {
                          setCompareViewMode('after');
                          setActiveStep('ar');
                        }}
                      >
                        <Text
                          style={[
                            styles.viewSwitchText,
                            { color: compareViewMode === 'after' ? '#FFFFFF' : theme.subText },
                          ]}
                        >
                          {t.afterBtn}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.actionStepCard,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.actionStepTag, { color: theme.accent, textAlign }]}>
                      📡 {t.stepRouterLabel}
                    </Text>
                    <Text style={[styles.actionStepPlace, { color: theme.text, textAlign }]}>
                      {routerLocationInfo.placeName}
                    </Text>
                    <Text style={[styles.actionStepTip, { color: theme.subText, textAlign }]}>
                      {routerLocationInfo.placementTip}
                    </Text>
                  </View>

                  {recommendation.type === 'paid' && extenderLocationInfo && (
                    <View
                      style={[
                        styles.actionStepCard,
                        { backgroundColor: theme.surface, borderColor: theme.success },
                      ]}
                    >
                      <Text style={[styles.actionStepTag, { color: theme.success, textAlign }]}>
                        📶{' '}
                        {t.stepExtLabel.replace(
                          '{device}',
                          recommendation.isMesh ? t.deviceMesh : t.deviceExt
                        )}
                      </Text>
                      <Text style={[styles.actionStepPlace, { color: theme.text, textAlign }]}>
                        {extenderLocationInfo.placeName}
                      </Text>
                      <Text style={[styles.actionStepTip, { color: theme.subText, textAlign }]}>
                        {extenderLocationInfo.placementTip}
                      </Text>
                    </View>
                  )}

                  <View style={[styles.metricsRow, { flexDirection: rowDir }]}>
                    <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                      <Text style={[styles.metricLabel, { color: theme.subText }]}>
                        {t.covLabelShort}
                      </Text>
                      <Text style={[styles.metricValue, { color: theme.success, fontSize: 13 }]}>
                        {beforeSnapshot.stats.coveragePercent}% ←{' '}
                        {afterSnapshot.stats.coveragePercent}%
                      </Text>
                    </View>

                    <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                      <Text style={[styles.metricLabel, { color: theme.subText }]}>
                        {t.deadLabelShort}
                      </Text>
                      <Text style={[styles.metricValue, { color: theme.text, fontSize: 13 }]}>
                        {beforeSnapshot.stats.deadAreaM2} ← {afterSnapshot.stats.deadAreaM2} m²
                      </Text>
                    </View>

                    {netMetrics && (
                      <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.metricLabel, { color: theme.subText }]}>
                          {t.speedLabelShort}
                        </Text>
                        <Text style={[styles.metricValue, { color: theme.accent, fontSize: 13 }]}>
                          {Math.max(
                            2,
                            Math.round(netMetrics.downloadMbps * beforeSnapshot.stats.retentionRatio)
                          )}{' '}
                          ←{' '}
                          {Math.max(
                            2,
                            Math.round(netMetrics.downloadMbps * afterSnapshot.stats.retentionRatio)
                          )}{' '}
                          Mbps
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>

        {/* شريط التنقل السفلي بين الصفحات الثلاث */}
        {mainMode === 'customer' && (
          <View
            style={[
              styles.bottomNavBar,
              { flexDirection: rowDir, backgroundColor: theme.card, borderTopColor: theme.border },
            ]}
          >
            {[
              { id: 'scan', label: t.navScan, icon: '⚡' },
              { id: 'ar', label: t.navAr, icon: '🧭' },
              { id: 'optimize', label: t.navOptimize, icon: '✨' },
            ].map((tab) => {
              const active = activeStep === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[
                    styles.bottomNavBtn,
                    active && { backgroundColor: theme.accentBg },
                  ]}
                  onPress={() => setActiveStep(tab.id)}
                >
                  <Text
                    style={[
                      styles.bottomNavText,
                      { color: active ? '#FFFFFF' : theme.subText },
                    ]}
                  >
                    {tab.icon} {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* شاشة المسح المكاني بالواقع المعزز AR */}
      <Modal
        visible={arModalOpen}
        animationType="slide"
        onRequestClose={() => setArModalOpen(false)}
      >
        <View style={styles.cameraContainer}>
          {Platform.OS === 'web' && webStreamReady && (
            React.createElement('video', {
              ref: webVideoRef,
              autoPlay: true,
              playsInline: true,
              muted: true,
              style: {
                position: 'absolute',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              },
            })
          )}
          {Platform.OS !== 'web' && permission?.granted && (
            <CameraView style={StyleSheet.absoluteFill} facing="back" />
          )}

          <SafeAreaView style={styles.cameraOverlay}>
            <View style={[styles.cameraTopBar, { flexDirection: rowDir }]}>
              <Text style={styles.cameraTitleText}>{t.arCamHeader}</Text>
              <TouchableOpacity
                onPress={() => setArModalOpen(false)}
                style={styles.cameraCloseBtn}
              >
                <Text style={styles.cameraCloseText}>{t.close}</Text>
              </TouchableOpacity>
            </View>

            {/* رادار الحساسات والمشي الحي */}
            <View style={styles.arHudCenter}>
              <View style={styles.arRadarCircle}>
                {arPath.map((pt, idx) => (
                  <View
                    key={idx}
                    style={{
                      position: 'absolute',
                      left: 16 + pt.col * 16,
                      top: 16 + pt.row * 16,
                      width: idx === arPath.length - 1 ? 12 : 7,
                      height: idx === arPath.length - 1 ? 12 : 7,
                      borderRadius: 6,
                      backgroundColor:
                        idx === arPath.length - 1
                          ? '#38BDF8'
                          : pt.rssi >= -68
                          ? '#10B981'
                          : '#EF4444',
                      borderWidth: idx === arPath.length - 1 ? 2 : 0,
                      borderColor: '#FFFFFF',
                    }}
                  />
                ))}
              </View>

              <View style={[styles.arTelemetryRow, { flexDirection: rowDir }]}>
                <View style={styles.arStatPill}>
                  <Text style={styles.arStatLabel}>{t.arStepLabel}</Text>
                  <Text style={styles.arStatVal}>{arSteps}</Text>
                </View>
                <View style={styles.arStatPill}>
                  <Text style={styles.arStatLabel}>{t.arHeadingLabel}</Text>
                  <Text style={styles.arStatVal}>{arHeading}°</Text>
                </View>
                <View style={styles.arStatPill}>
                  <Text style={styles.arStatLabel}>{t.arSignalLabel}</Text>
                  <Text style={[styles.arStatVal, { color: '#10B981' }]}>
                    {currentCursorRssi} dBm
                  </Text>
                </View>
              </View>

              <Text style={styles.scanFrameHint}>{t.arInstruction}</Text>
            </View>

            <View style={styles.cameraBottomBar}>
              <View style={[styles.arManualControls, { flexDirection: rowDir }]}>
                <TouchableOpacity
                  style={styles.arCtrlBtn}
                  onPress={() => advanceArStep()}
                >
                  <Text style={styles.arCtrlBtnText}>{t.arStepBtn}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.arCtrlBtn}
                  onPress={() => {
                    const nextDeg = (arHeading + 90) % 360;
                    setArHeading(nextDeg);
                    advanceArStep(nextDeg);
                  }}
                >
                  <Text style={styles.arCtrlBtnText}>{t.arTurnBtn}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.cameraCaptureBtn, { backgroundColor: '#10B981' }]}
                onPress={() =>
                  finalizeArRoom(
                    10,
                    9,
                    Number((9.5 + arSteps * 0.35).toFixed(1)),
                    Number((9.0 + arSteps * 0.25).toFixed(1)),
                    null,
                    arPath
                  )
                }
              >
                <Text style={styles.cameraCaptureText}>{t.arFinishBtn}</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </View>
      </Modal>

      {/* نافذة الإعدادات المختصرة */}
      <Modal
        visible={settingsOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                { flexDirection: rowDir, borderBottomColor: theme.border },
              ]}
            >
              <Text style={[styles.modalTitle, { color: theme.text }]}>{t.settingsTitle}</Text>
              <TouchableOpacity onPress={() => setSettingsOpen(false)}>
                <Text style={{ color: theme.accent, fontWeight: '800' }}>{t.close}</Text>
              </TouchableOpacity>
            </View>

            <View style={{ padding: 18, gap: 14 }}>
              <View style={{ alignItems: 'center' }}>
                <SmartBrandLogo isDark={isDark} width={180} height={64} />
                <Text style={{ fontSize: 12, color: theme.subText, marginTop: 4 }}>
                  {t.tagline}
                </Text>
              </View>

              <Text style={{ fontSize: 13.5, color: theme.text, textAlign, lineHeight: 21 }}>
                {t.aboutBody}
              </Text>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: theme.accentBg }]}
                onPress={() =>
                  Linking.openURL('tel:8009836324').catch(() =>
                    Alert.alert(t.support, '800-983-6324')
                  )
                }
              >
                <Text style={styles.primaryBtnText}>📞 {t.support} (800-983-6324)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appShell: { flex: 1, width: '100%', maxWidth: 500, alignSelf: 'center' },
  headerBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandCluster: { alignItems: 'center' },
  transparentLogoWrap: { alignItems: 'center', justifyContent: 'center' },
  transparentLogoImg: { width: '100%', height: '100%' },
  headerControls: { alignItems: 'center', gap: 6 },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  iconPill: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: { padding: 14, paddingBottom: 24 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    marginBottom: 12,
  },
  sectionHeaderRow: { alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 12 },
  gaugeWrapper: { alignItems: 'center', marginVertical: 14 },
  gaugeCircle: {
    width: 156,
    height: 156,
    borderRadius: 78,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugeBigNum: { fontSize: 38, fontWeight: '900' },
  gaugeUnit: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  primaryBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  nextStepBtn: {
    marginTop: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: 'center',
  },
  nextStepText: { fontSize: 13.5, fontWeight: '800' },
  arActionRow: { gap: 8, marginBottom: 8 },
  demoWalkBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoWalkText: { fontSize: 12.5, fontWeight: '800' },
  scannedPill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 4,
  },
  viewSwitchBox: { flexDirection: 'row', borderRadius: 8, padding: 3, gap: 4 },
  viewSwitchBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  viewSwitchText: { fontSize: 11, fontWeight: '800' },
  chipRow: { flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  chipText: { fontSize: 12, fontWeight: '700' },
  toolChip: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  toolChipText: { fontSize: 12, fontWeight: '700' },
  clearChip: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  clearChipText: { fontSize: 12, fontWeight: '700' },
  mapStageCard: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    marginVertical: 6,
    overflow: 'hidden',
  },
  isoStage: { position: 'relative', alignSelf: 'center' },
  dimBadge3D: {
    position: 'absolute',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dimBadgeText: { color: '#38BDF8', fontSize: 10, fontWeight: '800' },
  hardwarePin3D: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hardwarePinIcon: { fontSize: 14 },
  gridContainer2D: { borderWidth: 1.5 },
  gridRow: { flexDirection: 'row' },
  cell2D: {
    width: 26,
    height: 26,
    borderWidth: 0.3,
    borderColor: 'rgba(15,23,42,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: { justifyContent: 'space-between', marginTop: 8, gap: 8 },
  metricBox: { flex: 1, padding: 10, borderRadius: 12, alignItems: 'center' },
  metricLabel: { fontSize: 10.5, marginBottom: 3, textAlign: 'center' },
  metricValue: { fontSize: 14, fontWeight: '800' },
  recBadge: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  recBadgeText: { fontSize: 12, fontWeight: '800' },
  actionStepCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  actionStepTag: { fontSize: 11.5, fontWeight: '800', marginBottom: 4 },
  actionStepPlace: { fontSize: 15, fontWeight: '800', marginBottom: 3 },
  actionStepTip: { fontSize: 12, lineHeight: 18 },
  kpiHeroBox: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.2,
    alignItems: 'center',
    marginVertical: 8,
  },
  kpiHeroNum: { fontSize: 24, fontWeight: '900', marginBottom: 4 },
  bottomNavBar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  bottomNavBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  bottomNavText: { fontSize: 12.5, fontWeight: '800' },
  cameraContainer: { flex: 1, backgroundColor: '#050914' },
  cameraOverlay: { flex: 1, justifyContent: 'space-between', padding: 18 },
  cameraTopBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15,23,42,0.85)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  cameraTitleText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  cameraCloseBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cameraCloseText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  arHudCenter: { alignItems: 'center', gap: 14 },
  arRadarCircle: {
    width: 176,
    height: 176,
    borderRadius: 88,
    borderWidth: 2,
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    position: 'relative',
  },
  arTelemetryRow: { gap: 10 },
  arStatPill: {
    backgroundColor: 'rgba(15,23,42,0.85)',
    borderWidth: 1,
    borderColor: '#22304A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  arStatLabel: { color: '#94A3B8', fontSize: 10.5 },
  arStatVal: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  scanFrameHint: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: 'rgba(15,23,42,0.82)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  cameraBottomBar: { alignItems: 'center', gap: 10 },
  arManualControls: { gap: 10, width: '100%', maxWidth: 360 },
  arCtrlBtn: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  arCtrlBtnText: { color: '#38BDF8', fontSize: 13, fontWeight: '800' },
  cameraCaptureBtn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
  },
  cameraCaptureText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 16, fontWeight: '800' },
}); 