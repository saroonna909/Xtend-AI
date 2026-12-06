import React, { useState, useMemo, useRef } from 'react';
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
  Alert,
  Share,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

// مسار صورة اللوقو داخل مجلد assets
const LOGO_SOURCE = require('./assets/logo.jpg');

const GRID_SIZE = 10;

// ثوابت الإسقاط المعماري ثلاثي الأبعاد (Isometric 2:1 Projection)
const TILE_W = 30;
const TILE_H = 16;
const TILE_SQ = TILE_W / Math.SQRT2;
const WALL_H = 26;
const ISO_OFFSET_X = (GRID_SIZE * TILE_W) / 2 + 12;
const ISO_OFFSET_Y = WALL_H + 18;
const CANVAS_W = GRID_SIZE * TILE_W + 24;
const CANVAS_H = GRID_SIZE * TILE_H + WALL_H + 34;

function toIso(gx, gy) {
  return {
    x: ISO_OFFSET_X + (gx - gy) * (TILE_W / 2),
    y: ISO_OFFSET_Y + (gx + gy) * (TILE_H / 2),
  };
}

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
    tabCustomer: 'العميل',
    tabIsp: 'مزود الخدمة',
    secNetwork: '1. فحص الشبكة',
    btnScan: 'فحص سرعة الإنترنت الآن',
    btnRescan: 'إعادة الفحص',
    scanning: 'جاري القياس...',
    ispLabel: 'نوع الاختبار',
    routerSpeed: 'سرعة الجهاز الحالية',
    cornerSpeed: 'أضعف زاوية (تقديري)',
    pingLabel: 'استجابة HTTP',
    secSpace: '2. بيانات المكان',
    btnCameraScan: '📷 معاينة الكاميرا + قالب تجريبي',
    cameraScannedNote: 'قالب تجريبي جاهز للتعديل؛ لم يتم تحليل الصورة',
    camTitle: 'معاينة الغرفة (محاكاة)',
    camSubtitle: 'عاين الغرفة ثم حمّل قالباً تجريبياً وعدّله يدوياً',
    camPermTitle: 'إذن الكاميرا مطلوب',
    camPermDesc: 'الكاميرا للمعاينة فقط. يمكنك تحميل القالب التجريبي بدون إذن الكاميرا.',
    camGrantBtn: 'السماح بالكاميرا',
    camFallbackBtn: 'تحميل قالب الغرفة التجريبي',
    camStartBtn: 'تحميل القالب التجريبي',
    camStep1: 'تحميل القالب التجريبي...',
    camStep2: 'إعداد الجدران الافتراضية...',
    camStep3: 'توليد مجسم الغرفة 3D والخريطة الحرارية...',
    areaLabel: 'المساحة (م²)',
    floorLabel: 'موقع الراوتر',
    floors: {
      ground: 'نفس الدور',
      apartment: 'شقة (تداخل جيران)',
      otherFloor: 'بدور آخر',
    },
    wallLabel: 'نوع الجدران',
    walls: {
      concrete: 'خرسانة',
      brick: 'طوب',
      gypsum: 'جبس',
    },
    glassLabel: 'زجاج النوافذ',
    glasses: {
      standard: 'عادي',
      insulated: 'دبل جلاس عازل',
    },
    secMap: '3. مجسم الغرفة التفاعلي',
    view3D: '🏠 مجسم 3D',
    view2D: '📐 مخطط 2D',
    layouts: {
      standard: 'غرف قياسية',
      multiRoom: 'شقة متعددة',
      openHall: 'صالة مفتوحة',
    },
    toolHint: 'المس أرضية الغرفة لتحريك الراوتر أو إضافة جدار / نافذة 3D',
    tools: {
      router: '📡 الراوتر',
      concrete: '🧱 خرسانة',
      gypsum: '⬜ جبس',
      window: '🪟 نافذة',
    },
    clearAll: 'مسح',
    legendGood: 'تغطية قوية',
    legendMid: 'متوسطة',
    legendDead: 'ضعيفة',
    legendWin: 'زجاج',
    metricCov: 'التغطية',
    metricSig: 'متوسط الإشارة',
    metricDead: 'مناطق ميتة',
    secOptimize: '4. التحسين الذكي',
    budgetLabel: 'الميزانية القصوى (ريال)',
    btnOptimize: 'تحسين التغطية بالذكاء الاصطناعي',
    recFreeBadge: 'حل مجاني • 0 ريال',
    recPaidBadge: 'حل مقترح • {cost} ريال',
    recFreeTitle: 'انقل الراوتر إلى النقطة ({x}, {y}) داخل الغرفة',
    recPaidTitle: 'انقل الراوتر إلى ({x}, {y}) + أضف {device} عند ({ex}, {ey})',
    deviceExt: 'مقوي Wi-Fi 6',
    deviceMesh: 'نظام Mesh',
    recFreeDesc: 'موقع مقترح ضمن النموذج؛ حرّك الراوتر فعلياً ثم أعد الاختبار في نفس الغرفة.',
    recLowBudgetDesc: 'أفضل حل متاح؛ هدف التغطية لم يتحقق بعد.',
    recPaidDesc: 'حل تقديري ضمن الميزانية؛ تحقق من التغطية وموقع المقوي عملياً.',
    beforeAfter: 'النتيجة (قبل ← بعد)',
    covChange: 'التغطية: {b}% ← {a}%',
    speedChange: 'سرعة أضعف زاوية: {b} ← {a} Mbps',
    ispTitle: 'حاسبة العائد لمزود الخدمة (B2B2C)',
    ispSub: 'أدخل متوسط شكاوى الواي فاي الشهرية لحساب التوفير التشغيلي السنوي المتوقع:',
    monthlyTicketsLabel: 'الشكاوى الشهرية',
    annualSavingsLabel: 'التوفير السنوي المباشر',
    visitsSavedLabel: 'زيارات فنية تم تجنبها',
    upsellRevLabel: 'عائد الأجهزة الذكية',
    ispNote:
      '• يُحتسب بناءً على حل 68% من البلاغات ذاتياً، وتجنب زيارة ميدانية بتكلفة 150 ريال، مع معالجة محلية على جهاز العميل بتكلفة خوادم شبه معدومة.',
    kpi3Num: 'تقرير تشخيصي موحّد',
    kpi3Desc:
      'عند تعذر الحل الذاتي، يُرسل التطبيق سرعة الخط الفعلية ومجسم التغطية ونوع العوازل للدعم الفني مباشرة.',
    settingsTitle: 'الإعدادات',
    language: 'اللغة / Language',
    appearance: 'المظهر',
    darkMode: 'ليلي',
    lightMode: 'نهاري',
    support: 'اتصال بالدعم',
    terms: 'السياسات والشروط',
    about: 'من نحن',
    back: 'رجوع',
    close: 'إغلاق',
    supportDesc: 'شارك تقريرك مع مزود الخدمة عبر قنواته الرسمية. هذا النموذج الأولي غير متصل بمركز دعم حقيقي.',
    callSupport: 'عرض تقرير الدعم',
    emailSupport: 'مشاركة التقرير',
    termsTitle: 'السياسات والشروط',
    termsBody:
      '• الخصوصية: تتم جميع حسابات المجسم ثلاثي الأبعاد والخريطة الحرارية محلياً على جهازك دون رفع صور الكاميرا أو مخطط المنزل. اختبار HTTP الحقيقي يتصل بخدمة Cloudflare التي تستقبل بيانات الاتصال المعتادة.\n\n• دقة القياس: تعتمد سرعة الإنترنت على اتصالك الفعلي، بينما يمثل المجسم تقديراً هندسياً بناءً على القوالب والمواصفات المدخلة.\n\n• الاستخدام: التطبيق مخصص لمساعدة المستخدمين في تحسين توزيع الشبكة المنزلية قبل شراء أجهزة إضافية.',
    aboutTitle: 'من نحن',
    aboutBody:
      'XTEND AI هو مساعد ذكي لتشخيص وتحسين تغطية الواي فاي داخل المنازل والمكاتب باستخدام النمذجة المعمارية ثلاثية الأبعاد.\n\nنؤمن بأن الحل يبدأ دائماً بالخيارات المجانية عبر تحديد الموقع الأمثل للراوتر بناءً على مساحة المكان ونوع الجدران والنوافذ، قبل اقتراح أي أجهزة تقوية إضافية ضمن ميزانيتك.',
    version: 'الإصدار 1.3.0 • Xtend Intelligence',
  },
  en: {
    tagline: 'Stronger Signal. Smarter Spending.',
    tabCustomer: 'Customer',
    tabIsp: 'Provider View',
    secNetwork: '1. Network Check',
    btnScan: 'Run live HTTP test',
    btnRescan: 'Test Again',
    scanning: 'Testing...',
    ispLabel: 'Test type',
    routerSpeed: 'Device throughput',
    cornerSpeed: 'Weakest corner (estimated)',
    pingLabel: 'HTTP latency',
    secSpace: '2. Space Details',
    btnCameraScan: '📷 Camera preview + sample layout',
    cameraScannedNote: 'Editable sample layout; no image analysis performed',
    camTitle: 'Room Preview (Simulation)',
    camSubtitle: 'Preview the room, then load and edit a sample layout manually',
    camPermTitle: 'Camera Access Needed',
    camPermDesc: 'Camera access is for preview only. You can load the sample layout without camera access.',
    camGrantBtn: 'Enable Camera',
    camFallbackBtn: 'Load sample room layout',
    camStartBtn: 'Load sample room layout',
    camStep1: 'Loading sample layout...',
    camStep2: 'Preparing sample walls...',
    camStep3: 'Rendering 3D room model & RF heatmap...',
    areaLabel: 'Area (m²)',
    floorLabel: 'Router Location',
    floors: {
      ground: 'Same Floor',
      apartment: 'Apartment',
      otherFloor: 'Another Floor',
    },
    wallLabel: 'Wall Material',
    walls: {
      concrete: 'Concrete',
      brick: 'Brick',
      gypsum: 'Gypsum',
    },
    glassLabel: 'Window Glass',
    glasses: {
      standard: 'Standard',
      insulated: 'Double-Glazed',
    },
    secMap: '3. Interactive 3D Room',
    view3D: '🏠 3D Room',
    view2D: '📐 2D Plan',
    layouts: {
      standard: 'Standard',
      multiRoom: 'Multi-Room',
      openHall: 'Open Hall',
    },
    toolHint: 'Tap the 3D floor to move router or place extruded walls & windows',
    tools: {
      router: '📡 Router',
      concrete: '🧱 Concrete',
      gypsum: '⬜ Gypsum',
      window: '🪟 Window',
    },
    clearAll: 'Clear',
    legendGood: 'Strong',
    legendMid: 'Fair',
    legendDead: 'Weak',
    legendWin: 'Glass',
    metricCov: 'Coverage',
    metricSig: 'Avg Signal',
    metricDead: 'Dead Zone',
    secOptimize: '4. Smart Optimizer',
    budgetLabel: 'Max Budget (SAR)',
    btnOptimize: 'Optimize Coverage with AI',
    recFreeBadge: 'Zero-Cost Fix • 0 SAR',
    recPaidBadge: 'Smart Upgrade • {cost} SAR',
    recFreeTitle: 'Move Router to Point ({x}, {y}) in Room',
    recPaidTitle: 'Move Router to ({x}, {y}) + Add {device} at ({ex}, {ey})',
    deviceExt: 'Wi-Fi 6 Extender',
    deviceMesh: 'Mesh System',
    recFreeDesc: 'Modeled placement only. Move the physical router and retest in the same room.',
    recLowBudgetDesc: 'Best available free placement; coverage target not yet met.',
    recPaidDesc: 'Modeled option within budget; verify coverage and extender placement in practice.',
    beforeAfter: 'Impact (Before → After)',
    covChange: 'Coverage: {b}% → {a}%',
    speedChange: 'Weakest Corner Speed: {b} → {a} Mbps',
    ispTitle: 'Provider ROI Simulator (B2B2C)',
    ispSub: 'Adjust monthly Wi-Fi support tickets to project annual operational savings:',
    monthlyTicketsLabel: 'Monthly Wi-Fi Tickets',
    annualSavingsLabel: 'Annual Direct OpEx Savings',
    visitsSavedLabel: 'Field Visits Avoided / Yr',
    upsellRevLabel: 'Smart Hardware Margin / Yr',
    ispNote:
      '• Based on 68% self-resolution via zero-cost placement, avoiding 150 SAR truck-rolls with on-device edge computation.',
    kpi3Num: 'Unified Diagnostic Ticket',
    kpi3Desc:
      'When hardware/line support is needed, shares live line speed, 3D signal model, and wall specs directly with care agents.',
    settingsTitle: 'Settings',
    language: 'Language / اللغة',
    appearance: 'Appearance',
    darkMode: 'Dark',
    lightMode: 'Light',
    support: 'Contact Support',
    terms: 'Policies & Terms',
    about: 'About Us',
    back: 'Back',
    close: 'Close',
    supportDesc: 'Share your report with your provider through its official channels. This prototype has no live support integration.',
    callSupport: 'Preview support report',
    emailSupport: 'Share report',
    termsTitle: 'Policies & Terms',
    termsBody:
      '• Privacy: All 3D room modeling and signal calculations run locally on your device. Camera frames and home layouts are not uploaded by this app. Live HTTP tests contact Cloudflare and expose normal connection metadata to that service.\n\n• Accuracy: Speed tests reflect your live connection, while 3D heatmaps provide RF estimates based on sample layouts and manual inputs.\n\n• Fair Use: Designed to prioritize zero-cost placement fixes before recommending new hardware.',
    aboutTitle: 'About Us',
    aboutBody:
      'XTEND AI is an intelligent assistant built to diagnose and optimize indoor Wi-Fi coverage using 3D spatial modeling.\n\nWe follow a Zero-Cost-First approach—finding the best placement for your existing router using room dimensions, walls, and windows before suggesting budget-aware upgrades.',
    version: 'Version 1.3.0 • Xtend Intelligence',
  },
};

const WALL_LOSS = { concrete: 15, brick: 10, gypsum: 4 };
const FLOOR_PENALTY = { ground: 0, apartment: 4, otherFloor: 15 };
const GLASS_LOSS = { standard: 2, insulated: 8 };

const LAYOUT_SHAPES = {
  standard: {
    initialRouter: { col: 1, row: 1 },
    elements: [
      { id: 'w1', x1: 4, y1: 0, x2: 4, y2: 7, kind: 'concrete' },
      { id: 'w2', x1: 4, y1: 7, x2: 8, y2: 7, kind: 'concrete' },
      { id: 'w3', x1: 0, y1: 5, x2: 3, y2: 5, kind: 'gypsum' },
      { id: 'win1', x1: 4, y1: 2, x2: 4, y2: 4, kind: 'window' },
    ],
  },
  multiRoom: {
    initialRouter: { col: 0, row: 8 },
    elements: [
      { id: 'm1', x1: 3, y1: 3, x2: 3, y2: 10, kind: 'concrete' },
      { id: 'm2', x1: 7, y1: 0, x2: 7, y2: 7, kind: 'concrete' },
      { id: 'm3', x1: 3, y1: 3, x2: 7, y2: 3, kind: 'gypsum' },
      { id: 'win2', x1: 3, y1: 6, x2: 3, y2: 8, kind: 'window' },
      { id: 'win3', x1: 7, y1: 2, x2: 7, y2: 4, kind: 'window' },
    ],
  },
  openHall: {
    initialRouter: { col: 2, row: 2 },
    elements: [],
  },
};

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

function calculateSignalAt(
  col,
  row,
  router,
  elements,
  defaultWallLoss,
  floorPenalty,
  cellMeters,
  glassType,
  extender = null,
  calibrationOffset = 0
) {
  const windowLoss = GLASS_LOSS[glassType];
  const windows = elements.filter((el) => el.kind === 'window');
  const walls = elements.filter((el) => el.kind !== 'window');

  const getSingleSourceRssi = (src, extraFloorPenalty = 0) => {
    const rx = src.col + 0.5;
    const ry = src.row + 0.5;
    const cx = col + 0.5;
    const cy = row + 0.5;
    const distanceMeters = Math.max(1, Math.hypot(cx - rx, cy - ry) * cellMeters);

    let totalAttenuation = 0;
    const windowHitPoints = [];

    for (const win of windows) {
      const hit = getIntersectionPoint(rx, ry, cx, cy, win.x1, win.y1, win.x2, win.y2);
      if (hit) {
        windowHitPoints.push(hit);
        totalAttenuation += windowLoss;
      }
    }

    for (const w of walls) {
      const hit = getIntersectionPoint(rx, ry, cx, cy, w.x1, w.y1, w.x2, w.y2);
      if (hit) {
        const passedThroughWindow = windowHitPoints.some((pt) =>
          isPointOnSegment(pt.x, pt.y, w.x1, w.y1, w.x2, w.y2)
        );
        if (!passedThroughWindow) {
          totalAttenuation += WALL_LOSS[w.kind] || defaultWallLoss;
        }
      }
    }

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
      -38 - 22 * Math.log10(distanceMeters) - totalAttenuation - extraFloorPenalty - reflectionPenalty + calibrationOffset
    );
  };

  const mainRssi = getSingleSourceRssi(router, floorPenalty);
  if (!extender) return mainRssi;

  const backhaul = calculateSignalAt(extender.col, extender.row, router, elements, defaultWallLoss, floorPenalty, cellMeters, glassType, null, calibrationOffset);
  if (backhaul < -67) return mainRssi;
  const extRssi = Math.min(backhaul - 3, getSingleSourceRssi(extender, Math.min(floorPenalty, 4)) - 3);
  return Math.max(mainRssi, extRssi);
}

function evaluateFloorplan(
  router,
  elements,
  defaultWallLoss,
  floorPenalty,
  cellMeters,
  glassType,
  extender = null,
  calibrationOffset = 0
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
        extender,
        calibrationOffset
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

function getSignalColor(rssi, is3D = false) {
  if (is3D) {
    if (rssi >= -56) return 'rgba(16, 185, 129, 0.85)';
    if (rssi >= -65) return 'rgba(52, 211, 153, 0.72)';
    if (rssi >= -72) return 'rgba(251, 191, 36, 0.65)';
    if (rssi >= -80) return 'rgba(248, 113, 113, 0.58)';
    return 'rgba(220, 38, 38, 0.52)';
  }
  if (rssi >= -56) return '#10B981';
  if (rssi >= -65) return '#34D399';
  if (rssi >= -72) return '#FBBF24';
  if (rssi >= -80) return '#F87171';
  return '#DC2626';
}

// مجسم الغرفة ثلاثي الأبعاد (Isometric 3D Room Renderer)
function IsometricRoom3D({
  stats,
  elements,
  routerPos,
  extenderPos,
  onCellPress,
}) {
  const sorted3DElements = useMemo(() => {
    const walls = elements.filter((el) => el.kind !== 'window');
    const windows = elements.filter((el) => el.kind === 'window');
    const combined = [...walls, ...windows];
    return combined.sort((a, b) => {
      const depthA = (a.x1 + a.x2) / 2 + (a.y1 + a.y2) / 2;
      const depthB = (b.x1 + b.x2) / 2 + (b.y1 + b.y2) / 2;
      return depthA - depthB;
    });
  }, [elements]);

  const routerIso = toIso(routerPos.col + 0.5, routerPos.row + 0.5);
  const extIso = extenderPos ? toIso(extenderPos.col + 0.5, extenderPos.row + 0.5) : null;

  return (
    <View style={[styles.isoStage, { width: CANVAS_W, height: CANVAS_H }]}>
      {/* القاعدة المعمارية المجسمة */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: ISO_OFFSET_X - (GRID_SIZE * TILE_W) / 2,
          top: ISO_OFFSET_Y + (GRID_SIZE * TILE_H) / 2 + 2,
          width: (GRID_SIZE * TILE_W) / 2,
          height: 11,
          backgroundColor: '#1E293B',
          transform: [{ skewY: '28.07deg' }],
          borderBottomLeftRadius: 3,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: ISO_OFFSET_X,
          top: ISO_OFFSET_Y + (GRID_SIZE * TILE_H) / 2 + 2,
          width: (GRID_SIZE * TILE_W) / 2,
          height: 11,
          backgroundColor: '#0F172A',
          transform: [{ skewY: '-28.07deg' }],
          borderBottomRightRadius: 3,
        }}
      />

      {/* الجدران الخلفية للغرفة */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: ISO_OFFSET_X - (GRID_SIZE * TILE_W) / 2,
          top: ISO_OFFSET_Y - WALL_H + (GRID_SIZE * TILE_H) / 4,
          width: (GRID_SIZE * TILE_W) / 2,
          height: WALL_H,
          backgroundColor: 'rgba(30, 41, 59, 0.65)',
          borderTopWidth: 2,
          borderTopColor: '#475569',
          transform: [{ skewY: '-28.07deg' }],
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: ISO_OFFSET_X,
          top: ISO_OFFSET_Y - WALL_H + (GRID_SIZE * TILE_H) / 4,
          width: (GRID_SIZE * TILE_W) / 2,
          height: WALL_H,
          backgroundColor: 'rgba(15, 23, 42, 0.78)',
          borderTopWidth: 2,
          borderTopColor: '#334155',
          transform: [{ skewY: '28.07deg' }],
        }}
      />

      {/* أرضية الغرفة بنظام Isometric */}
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

      {/* موجات Wi-Fi ثلاثية الأبعاد حول الراوتر */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: routerIso.x - 42,
          top: routerIso.y - 22,
          width: 84,
          height: 44,
          borderRadius: 42,
          borderWidth: 1.5,
          borderColor: 'rgba(255, 255, 255, 0.55)',
          backgroundColor: 'rgba(56, 189, 248, 0.08)',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: routerIso.x - 22,
          top: routerIso.y - 12,
          width: 44,
          height: 24,
          borderRadius: 22,
          borderWidth: 1.5,
          borderColor: 'rgba(255, 255, 255, 0.8)',
        }}
      />

      {/* الجدران والنوافذ المعمارية بارتفاع 3D */}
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

        const capColor = isWindow
          ? '#38BDF8'
          : el.kind === 'concrete'
          ? '#64748B'
          : '#F8FAFC';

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
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderColor: isWindow ? '#7DD3FC' : 'rgba(15, 23, 42, 0.45)',
                transform: [{ skewY: '-28.07deg' }],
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
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderColor: isWindow ? '#7DD3FC' : 'rgba(15, 23, 42, 0.45)',
                transform: [{ skewY: '28.07deg' }],
              }}
            />
          );
        }
      })}

      {/* مجسم الراوتر 3D */}
      <View
        pointerEvents="none"
        style={[
          styles.hardwarePin3D,
          {
            left: routerIso.x - 15,
            top: routerIso.y - 24,
            backgroundColor: '#0052FF',
            borderColor: '#FFFFFF',
          },
        ]}
      >
        <Text style={styles.hardwarePinIcon}>📡</Text>
      </View>

      {/* مجسم المقوي 3D */}
      {extIso && (
        <View
          pointerEvents="none"
          style={[
            styles.hardwarePin3D,
            {
              left: extIso.x - 15,
              top: extIso.y - 24,
              backgroundColor: '#10B981',
              borderColor: '#FFFFFF',
            },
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPage, setSettingsPage] = useState('main');

  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [cameraScanned, setCameraScanned] = useState(false);
  const cameraRef = useRef(null);
  const walkGeneration = useRef(0);

  const [areaInput, setAreaInput] = useState('120');
  const [wallType, setWallType] = useState('concrete');
  const [floorType, setFloorType] = useState('apartment');
  const [glassType, setGlassType] = useState('standard');

  const [viewMode, setViewMode] = useState('3d');
  const [layoutKey, setLayoutKey] = useState('standard');
  const [elements, setElements] = useState(LAYOUT_SHAPES.standard.elements);
  const [mapTool, setMapTool] = useState('router');

  const [routerPos, setRouterPos] = useState(LAYOUT_SHAPES.standard.initialRouter);
  const [extenderPos, setExtenderPos] = useState(null);
  const [budget, setBudget] = useState('150');

  const [netMetrics, setNetMetrics] = useState(null);
  const [netLoading, setNetLoading] = useState(false);

  const [baselineStats, setBaselineStats] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [activeTab, setActiveTab] = useState('customer');

  const [netError, setNetError] = useState(false);
  const [demo, setDemo] = useState(false);
  const [demoCase, setDemoCase] = useState('free');
  const [calSamples,setCalSamples] = useState([]);
  const [calX,setCalX] = useState('1');
  const [calY,setCalY] = useState('1');
  const [calRssi,setCalRssi] = useState('');
  const [calError,setCalError] = useState(false);
  const [walk, setWalk] = useState({});
  const [walkBusy, setWalkBusy] = useState(false);
  const [walkError, setWalkError] = useState(false);
  const [resolution, setResolution] = useState('30');
  const [visitRate, setVisitRate] = useState('35');
  const [visitCost, setVisitCost] = useState('150');
  const [reportOpen, setReportOpen] = useState(false);
  const [monthlyTickets, setMonthlyTickets] = useState('100000');

  const t = STRINGS[lang];
  const theme = THEMES[themeMode];
  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const numericArea = Math.min(10000, Math.max(20, parseFloat(areaInput) || 120));
  const cellMeters = Math.sqrt(numericArea) / GRID_SIZE;
  const defaultWallLoss = WALL_LOSS[wallType];
  const floorPenalty = FLOOR_PENALTY[floorType];

  const calibrationOffset = useMemo(() => {
    if (!calSamples.length) return 0;
    const sorted = calSamples.map(v=>v.error).sort((a,b)=>a-b);
    const mid = Math.floor(sorted.length/2);
    return Math.max(-15, Math.min(15, sorted.length%2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2));
  }, [calSamples]);
  const windowCount = useMemo(
    () => elements.filter((el) => el.kind === 'window').length,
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
        extenderPos,
        calibrationOffset
      ),
    [routerPos, elements, defaultWallLoss, floorPenalty, cellMeters, glassType, extenderPos, calibrationOffset]
  );


  const bi = (ar, en) => isRTL ? ar : en;
  const bounded = (v, max) => Math.min(max, Math.max(0, Number(v) || 0));
  const ispRoi = useMemo(() => {
    const annualTickets = bounded(monthlyTickets, 100000000) * 12;
    const resolved = Math.round(annualTickets * bounded(resolution, 100) / 100);
    const visits = Math.round(resolved * bounded(visitRate, 100) / 100);
    return { annualVisitsSaved: visits.toLocaleString('en-US'), annualOpexSavingsMillion: (visits * bounded(visitCost, 100000) / 1000000).toFixed(2), resolved: resolved.toLocaleString('en-US') };
  }, [monthlyTickets, resolution, visitRate, visitCost]);
  const panel = { backgroundColor: theme.surface, padding: 12, borderRadius: 12, marginTop: 10 };
  const bodyText = { color: theme.text, textAlign, lineHeight: 21 };
  const action = (label, onPress, disabled = false) => <TouchableOpacity disabled={disabled} onPress={onPress} style={[styles.primaryOutlineBtn, { borderColor: theme.accent, marginTop: 8, opacity: disabled ? 0.5 : 1 }]}><Text style={[styles.primaryOutlineText, { color: theme.accent }]}>{label}</Text></TouchableOpacity>;
  const resetResults = () => { walkGeneration.current++; setBaselineStats(null); setRecommendation(null); setWalk({}); setCalSamples([]); setCalError(false); };
  const addCalibration = () => {
    const x=Number(calX), y=Number(calY), measured=Number(calRssi);
    if(!calRssi.trim() || !Number.isInteger(x)||!Number.isInteger(y)||x<1||x>GRID_SIZE||y<1||y>GRID_SIZE||!Number.isFinite(measured)||measured< -120||measured> -20){setCalError(true);return;}
    const predicted=calculateSignalAt(x-1,y-1,routerPos,elements,defaultWallLoss,floorPenalty,cellMeters,glassType);
    setCalSamples(old=>[...old.filter(v=>v.x!==x||v.y!==y),{x,y,measured,error:measured-predicted}]);setCalError(false);setCalRssi('');
  };
  const diagnosis = () => {
    const near = walk.beforeNear, far = walk.beforeFar;
    if (!near || !far) return bi('اختبر قرب الراوتر وفي الغرفة الضعيفة لتحديد السبب المحتمل.', 'Test near the router and in the weak room to identify a likely cause.');
    if (near.downloadMbps < 10) return bi('الأداء ضعيف قرب الراوتر أيضًا. افحص الخط والراوتر مع الدعم؛ السبب غير مؤكد.', 'Performance is low even near the router. Check the line and router with support; cause is not confirmed.');
    if (far.downloadMbps < near.downloadMbps * 0.6) return bi('ضعف تغطية داخلي محتمل: سرعة الغرفة أقل بكثير من قرب الراوتر.', 'Likely indoor coverage issue: room throughput is much lower than near the router.');
    return bi('لا يوجد فرق واضح في هذه العينة. كرر القياس للتحقق من التذبذب أو التداخل.', 'No clear spatial difference in this sample. Repeat tests to investigate variability or interference.');
  };

  const handleOpenCamera = async () => {
    setScanStep(0);
    try {
      if (!permission || !permission.granted) {
        await requestPermission();
      }
    } catch (_) {}
    setCameraOpen(true);
  };

  const handleStartRoomScan = () => {
      const scannedElements = [
        { id: 'sc_w1', x1: 5, y1: 0, x2: 5, y2: 6, kind: wallType },
        { id: 'sc_w2', x1: 5, y1: 6, x2: 9, y2: 6, kind: wallType },
        { id: 'sc_w3', x1: 0, y1: 6, x2: 3, y2: 6, kind: 'gypsum' },
        { id: 'sc_win1', x1: 5, y1: 2, x2: 5, y2: 4, kind: 'window' },
      ];
      resetResults();
      setElements(scannedElements);
      setRouterPos({ col: 1, row: 2 });
      setExtenderPos(null);
      setBaselineStats(null);
      setRecommendation(null);
      setViewMode('3d');
      setCameraScanned(true);
      setScanStep(0);
      setCameraOpen(false);
  };

  const handleSelectLayout = (key) => {
    resetResults();
    setLayoutKey(key);
    setElements(LAYOUT_SHAPES[key].elements.map((el) => ({ ...el })));
    setRouterPos(LAYOUT_SHAPES[key].initialRouter);
    setExtenderPos(null);
    setBaselineStats(null);
    setRecommendation(null);
    setCameraScanned(false);
  };

  const handleDefaultWallTypeChange = (newType) => {
    resetResults();
    setWallType(newType);
    setElements((prev) =>
      prev.map((el) => (el.kind === 'window' ? el : { ...el, kind: newType }))
    );
    setExtenderPos(null);
    setRecommendation(null);
  };

  const handleCellPress = (col, row) => {
    if (mapTool === 'router') {
      resetResults();
      setRouterPos({ col, row });
      setExtenderPos(null);
      return;
    }

    const kind = mapTool;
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

    resetResults();
    setElements(nextElements);
    setExtenderPos(null);
    setRecommendation(null);
  };

  const measureNetwork = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const request = async bytes => {
        const start = Date.now();
        const response = await fetch(`https://speed.cloudflare.com/__down?bytes=${bytes}&t=${start}`, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('HTTP error');
        const data = await response.arrayBuffer();
        if (!data.byteLength) throw new Error('Empty response');
        return { ms: Math.max(1, Date.now() - start), bytes: data.byteLength };
      };
      const pings = [];
      for (let i = 0; i < 3; i++) pings.push((await request(100)).ms);
      const dl = await request(1500000);
      return { pingMs: Math.round(pings.reduce((a,b)=>a+b,0)/3), downloadMbps: Math.round(dl.bytes * 8 / dl.ms / 1000 * 10)/10, ispName: 'HTTP test', source: 'live' };
    } finally { clearTimeout(timer); }
  };
  const runRealNetworkDiagnostics = async () => {
    setNetLoading(true); setNetError(false); setNetMetrics(null);
    try { setNetMetrics(await measureNetwork()); }
    catch (_) { setNetError(true); }
    finally { setNetLoading(false); }
  };
  const runWalk = async key => {
    const generation = walkGeneration.current;
    setWalkBusy(true); setWalkError(false);
    try { const result = demo ? { downloadMbps: (demoCase==='support'?{beforeNear:5,beforeFar:3,afterFar:3}:{beforeNear:80,beforeFar:12,afterFar:54})[key], pingMs: (demoCase==='support'?{beforeNear:110,beforeFar:130,afterFar:125}:{beforeNear:25,beforeFar:85,afterFar:32})[key], source:'simulation' } : await measureNetwork(); if(generation===walkGeneration.current) setWalk(old => ({...old, [key]:result})); }
    catch (_) { setWalkError(true); }
    finally { setWalkBusy(false); }
  };
  const runAIOptimization = () => {
    const evaluate = (r,e=null) => evaluateFloorplan(r,elements,defaultWallLoss,floorPenalty,cellMeters,glassType,e,calibrationOffset);
    const before = {...stats, router:routerPos, extender:extenderPos};
    setBaselineStats(before);
    setWalk(old => ({...old, afterFar:undefined}));
    const better = (a,b) => a.coveragePercent > b.coveragePercent || (a.coveragePercent === b.coveragePercent && a.avgRssi > b.avgRssi);
    let bestRouter = routerPos, bestEval = evaluate(routerPos);
    for (let r=0;r<GRID_SIZE;r++) for(let c=0;c<GRID_SIZE;c++) {
      const candidate={col:c,row:r}, result=evaluate(candidate);
      if(better(result,bestEval)){bestRouter=candidate;bestEval=result;}
    }
    let bestExt=null, bestWithExt=bestEval, tested=0;
    // A wireless repeater needs usable backhaul to the primary router.
    for(let r=0;r<GRID_SIZE;r++) for(let c=0;c<GRID_SIZE;c++) {
      if(c===bestRouter.col && r===bestRouter.row) continue;
      if(calculateSignalAt(c,r,bestRouter,elements,defaultWallLoss,floorPenalty,cellMeters,glassType,null,calibrationOffset)<-67) continue;
      tested++;
      const candidate={col:c,row:r}, result=evaluate(bestRouter,candidate);
      if(better(result,bestWithExt)){bestExt=candidate;bestWithExt=result;}
    }
    const options=[{type:'free',cost:0,result:bestEval,ext:null}];
    if(bestExt && bestWithExt.coveragePercent>bestEval.coveragePercent) options.push({type:'paid',cost:119,result:bestWithExt,ext:bestExt});
    const affordable=options.filter(o=>o.cost<=Math.max(0,Number(budget)||0));
    const chosen=affordable.find(o=>o.result.coveragePercent>=88) || affordable.reduce((a,b)=>better(b.result,a.result)?b:a);
    setRouterPos(bestRouter);setExtenderPos(chosen.ext);
    setRecommendation({type:chosen.type,cost:chosen.cost,isMesh:false,rx:bestRouter.col+1,ry:bestRouter.row+1,ex:chosen.ext?chosen.ext.col+1:0,ey:chosen.ext?chosen.ext.row+1:0,lowBudget:chosen.result.coveragePercent<88, options, tested, moveMeters:Math.hypot(bestRouter.col-routerPos.col,bestRouter.row-routerPos.row)*cellMeters});
  };
  const loadDemo = key => {
    setDemo(true);setDemoCase(key);setWalk({});setNetMetrics(null);setNetError(false);
    handleSelectLayout(key==='support'?'standard':'multiRoom');setAreaInput(key==='budget'?'200':'120');setFloorType('apartment');setGlassType('standard');setWallType('concrete');setBudget(key==='budget'?'150':'0');setViewMode('2d');setMapTool('router');
    if(key==='support') setWalk({beforeNear:{downloadMbps:5,pingMs:110,source:'simulation'},beforeFar:{downloadMbps:3,pingMs:130,source:'simulation'}});
  };
  const reportText = () => [ 'XTEND AI | Diagnostic report', demo?'SIMULATION / sample scenario':'User session', diagnosis(), `Area: ${numericArea} m²; walls: ${elements.filter(e=>e.kind!=='window').map(e=>e.kind).join(', ')}`, `Estimated coverage: ${stats.coveragePercent}%; dead area: ${stats.deadAreaM2} m²; RF calibration: ${calibrationOffset.toFixed(1)} dB (${calSamples.length} manual samples)`, recommendation?`Estimated before: ${baselineStats?.coveragePercent}% | Suggested cost: ${recommendation.cost} SAR`: 'No optimization yet', recommendation?`Suggested router: (${recommendation.rx},${recommendation.ry})${recommendation.type==='paid'?`; extender: (${recommendation.ex},${recommendation.ey})`:''}`:'', ...Object.entries(walk).filter(([,v])=>v).map(([k,v])=>`${k}: ${v.downloadMbps} Mbps / ${v.pingMs} ms HTTP (${v.source})`), 'No provider integration; share manually. Predictions are not measured RSSI.' ].join('\n');
  const shareReport = async () => { try { if(typeof navigator!=='undefined' && navigator.share) await navigator.share({text:reportText()}); else if(typeof navigator!=='undefined' && navigator.clipboard) {await navigator.clipboard.writeText(reportText()); Alert.alert('Xtend AI',bi('تم نسخ التقرير','Report copied'));} else await Share.share({message:reportText()}); } catch(_) { setReportOpen(true); } };
  const miniMap = (data,label,router,extender) => <View style={{flex:1,minWidth:0}}><Text style={[bodyText,{fontWeight:'700',textAlign:'center'}]}>{label} · {data.coveragePercent}%</Text>{data.grid.map((line,i)=><View key={i} style={{flexDirection:'row'}}>{line.map(cell=>{const r=router&&cell.col===router.col&&cell.row===router.row;const e=extender&&cell.col===extender.col&&cell.row===extender.row;return <View key={cell.col} style={{flex:1,aspectRatio:1,backgroundColor:getSignalColor(cell.rssi),borderWidth:0.3,borderColor:theme.card,alignItems:'center',justifyContent:'center'}}>{(r||e)&&<View style={{width:'65%',aspectRatio:1,backgroundColor:r?'#FFFFFF':'#2563EB',borderRadius:20,borderWidth:1,borderColor:'#0F172A'}}/>}</View>;})}</View>)}</View>;

  const sorted2DElements = useMemo(() => {
    const wallsOnly = elements.filter((el) => el.kind !== 'window');
    const windowsOnly = elements.filter((el) => el.kind === 'window');
    return [...wallsOnly, ...windowsOnly];
  }, [elements]);

  const openSettings = () => {
    setSettingsPage('main');
    setSettingsOpen(true);
  };

  const handleCallSupport = () => { setSettingsOpen(false); setActiveTab('customer'); setReportOpen(true); };
  const handleEmailSupport = () => { setSettingsOpen(false); setActiveTab('customer'); shareReport(); };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.statusBar} backgroundColor={theme.bg} />

      <View style={styles.appShell}>
        {/* الهيدر مع صورة اللوقو الرسمية */}
        <View
          style={[
            styles.headerBar,
            { flexDirection: rowDir, borderBottomColor: theme.border, backgroundColor: theme.bg },
          ]}
        >
          <View style={[styles.brandCluster, { flexDirection: rowDir }]}>
            <View style={[styles.logoFrameHeader, { borderColor: theme.border }]}>
              <Image source={LOGO_SOURCE} style={styles.logoImgHeader} resizeMode="contain" />
            </View>
            <View style={isRTL ? { marginRight: 10 } : { marginLeft: 10 }}>
              <Text style={[styles.brandSub, { color: theme.subText, textAlign }]}>{t.tagline}</Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={openSettings}
            style={[styles.settingsBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            accessibilityLabel={t.settingsTitle}
          >
            <Text style={[styles.settingsIcon, { color: theme.text }]}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View
            style={[
              styles.tabRow,
              { flexDirection: rowDir, backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'customer' && { backgroundColor: theme.accentBg }]}
              onPress={() => setActiveTab('customer')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === 'customer' ? '#FFFFFF' : theme.subText },
                ]}
              >
                {t.tabCustomer}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'isp' && { backgroundColor: theme.accentBg }]}
              onPress={() => setActiveTab('isp')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === 'isp' ? '#FFFFFF' : theme.subText },
                ]}
              >
                {t.tabIsp}
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'customer' ? (
            <>
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, {color:theme.accent,textAlign}]}>XTEND INTELLIGENCE</Text>
                <Text style={bodyText}>{demo?bi('وضع المحاكاة — قراءات اختبار ثابتة للتوضيح؛ الخريطة محسوبة','DEMO MODE — fixed illustrative test samples; heatmap is computed'):bi('وضع القياس الحقيقي • نموذج تغطية تقديري','LIVE TEST MODE • predicted coverage model')}</Text>
                {action(bi('ديمو: الحل المجاني','Demo: zero-cost home'),()=>loadDemo('free'),walkBusy||netLoading)}
                {action(bi('ديمو: ميزانية محددة','Demo: budget-aware home'),()=>loadDemo('budget'),walkBusy||netLoading)}
                {action(bi('ديمو: حالة تحتاج الدعم','Demo: unresolved connection'),()=>loadDemo('support'),walkBusy||netLoading)}
                {demo && action(bi('العودة للقياس الحقيقي','Switch to live tests'),()=>{setDemo(false);setWalk({});setNetMetrics(null);setNetError(false);setRecommendation(null);setBaselineStats(null);setExtenderPos(null);},walkBusy||netLoading)}
              </View>
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                  {t.secNetwork}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.primaryOutlineBtn,
                    { borderColor: theme.accent, backgroundColor: theme.surface },
                  ]}
                  onPress={runRealNetworkDiagnostics}
                  disabled={netLoading || walkBusy || demo}
                >
                  {netLoading ? (
                    <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
                      <ActivityIndicator color={theme.accent} size="small" />
                      <Text style={[styles.primaryOutlineText, { color: theme.accent }]}>
                        {t.scanning}
                      </Text>
                    </View>
                  ) : (
                    <Text style={[styles.primaryOutlineText, { color: theme.accent }]}>
                      {netMetrics ? t.btnRescan : t.btnScan}
                    </Text>
                  )}
                </TouchableOpacity>

                {demo && <Text style={bodyText}>{bi('اختبار HTTP الحقيقي متوقف في وضع الديمو. استخدم اختبار التنقل التجريبي أدناه.','Live HTTP test disabled in demo mode. Use the sample walk test below.')}</Text>}
                {netError && <Text style={[bodyText,{color:theme.danger}]}>{bi('تعذر القياس؛ لا توجد نتيجة فعلية. حاول مجدداً.','Measurement failed; no live result. Retry.')}</Text>}
                {netMetrics && (
                  <View style={[styles.subPanel, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.ispBadgeText, { color: theme.subText, textAlign }]}>
                      {t.ispLabel}:{' '}
                      <Text style={{ color: theme.text, fontWeight: '700' }}>
                        {netMetrics.ispName}
                      </Text>
                    </Text>
                    <View style={[styles.metricsRow, { flexDirection: rowDir }]}>
                      <View style={[styles.metricBox, { backgroundColor: theme.card }]}>
                        <Text style={[styles.metricLabel, { color: theme.subText }]}>
                          {t.routerSpeed}
                        </Text>
                        <Text style={[styles.metricValue, { color: theme.accent }]}>
                          {netMetrics.downloadMbps} Mbps
                        </Text>
                      </View>
                      <View style={[styles.metricBox, { backgroundColor: theme.card }]}>
                        <Text style={[styles.metricLabel, { color: theme.subText }]}>
                          {t.pingLabel}
                        </Text>
                        <Text style={[styles.metricValue, { color: theme.text }]}>
                          {netMetrics.pingMs} ms
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>

              <View style={[styles.card,{backgroundColor:theme.card,borderColor:theme.border}]}>
                <Text style={[styles.sectionTitle,{color:theme.text,textAlign}]}>{bi('اختبار التنقل والتشخيص','Walk test & root cause')}</Text>
                <Text style={bodyText}>{bi('اتصل بنفس شبكة Wi-Fi، أوقف بيانات الجوال، واختبر في نفس المكان قبل وبعد. النتائج عينات HTTP وليست RSSI.','Use the same Wi-Fi, disable mobile data and test the same location before and after. HTTP samples, not RSSI.')}</Text>
                {[['beforeNear',bi('قبل: قرب الراوتر','Before: near router')],['beforeFar',bi('قبل: الغرفة الضعيفة','Before: weak room')],['afterFar',bi('بعد: نفس الغرفة بعد النقل الفعلي','After: same room after physical relocation')]].map(([key,label])=><View key={key}>{action(label,()=>runWalk(key),walkBusy||netLoading||(key==='afterFar'&&(!recommendation||!walk.beforeFar)))}{walk[key]&&<Text style={bodyText}>{walk[key].downloadMbps} Mbps · {walk[key].pingMs} ms · {walk[key].source}</Text>}</View>)}
                {walkBusy&&<ActivityIndicator color={theme.accent}/>}{walkError&&<Text style={bodyText}>{bi('فشل القياس، حاول مجدداً','Test failed; retry')}</Text>}
                <View style={panel}><Text style={[bodyText,{fontWeight:'700'}]}>{diagnosis()}</Text>{walk.beforeFar&&walk.afterFar&&<Text style={bodyText}>{bi('فرق السرعة في الغرفة','Room throughput difference')}: {(walk.afterFar.downloadMbps-walk.beforeFar.downloadMbps).toFixed(1)} Mbps ({demo?'simulation':'live samples'})</Text>}</View>
              </View>
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                  {t.secSpace}
                </Text>

                <TouchableOpacity
                  style={[styles.cameraScanBtn, { backgroundColor: theme.accentBg }]}
                  onPress={handleOpenCamera}
                >
                  <Text style={styles.cameraScanBtnText}>{t.btnCameraScan}</Text>
                </TouchableOpacity>

                {cameraScanned && (
                  <Text style={[styles.scannedSuccessText, { color: theme.success, textAlign }]}>
                    {t.cameraScannedNote}
                  </Text>
                )}

                <View style={[styles.inputRow, { flexDirection: rowDir, marginTop: 10 }]}>
                  <Text style={[styles.labelText, { color: theme.text }]}>{t.areaLabel}</Text>
                  <TextInput
                    style={[
                      styles.numInput,
                      {
                        backgroundColor: theme.surface,
                        color: theme.text,
                        borderColor: theme.border,
                      },
                    ]}
                    keyboardType="numeric"
                    value={areaInput}
                    onChangeText={(val) => {
                      resetResults();
                      setAreaInput(val);
                      setExtenderPos(null);
                      setRecommendation(null);
                    }}
                  />
                </View>

                <Text style={[styles.groupLabel, { color: theme.subText, textAlign }]}>
                  {t.floorLabel}
                </Text>
                <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                  {Object.keys(FLOOR_PENALTY).map((key) => {
                    const active = floorType === key;
                    return (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.chip,
                          { backgroundColor: active ? theme.accentBg : theme.chipBg },
                        ]}
                        onPress={() => {
                          resetResults();
                          setFloorType(key);
                          setExtenderPos(null);
                          setRecommendation(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? '#FFFFFF' : theme.chipText },
                          ]}
                        >
                          {t.floors[key]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.groupLabel, { color: theme.subText, textAlign }]}>
                  {t.wallLabel}
                </Text>
                <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                  {Object.keys(WALL_LOSS).map((key) => {
                    const active = wallType === key;
                    return (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.chip,
                          { backgroundColor: active ? theme.accentBg : theme.chipBg },
                        ]}
                        onPress={() => handleDefaultWallTypeChange(key)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? '#FFFFFF' : theme.chipText },
                          ]}
                        >
                          {t.walls[key]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.groupLabel, { color: theme.subText, textAlign }]}>
                  {t.glassLabel}
                </Text>
                <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                  {Object.keys(GLASS_LOSS).map((key) => {
                    const active = glassType === key;
                    return (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.chip,
                          { backgroundColor: active ? theme.accentBg : theme.chipBg },
                        ]}
                        onPress={() => {
                          resetResults();
                          setGlassType(key);
                          setExtenderPos(null);
                          setRecommendation(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? '#FFFFFF' : theme.chipText },
                          ]}
                        >
                          {t.glasses[key]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* قسم مجسم الغرفة التفاعلي 3D */}
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View
                  style={[
                    styles.sectionHeaderRow,
                    { flexDirection: rowDir, marginBottom: 10 },
                  ]}
                >
                  <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 0 }]}>
                    {t.secMap}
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

                <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                  {Object.keys(LAYOUT_SHAPES).map((key) => {
                    const active = layoutKey === key;
                    return (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.chip,
                          { backgroundColor: active ? theme.accentBg : theme.chipBg },
                        ]}
                        onPress={() => handleSelectLayout(key)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? '#FFFFFF' : theme.chipText },
                          ]}
                        >
                          {t.layouts[key]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.miniHint, { color: theme.subText, textAlign }]}>
                  {t.toolHint}
                </Text>

                <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                  {['router', 'concrete', 'gypsum', 'window'].map((tool) => {
                    const active = mapTool === tool;
                    const label =
                      tool === 'window' ? `${t.tools[tool]} (${windowCount})` : t.tools[tool];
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
                          style={[
                            styles.toolChipText,
                            { color: active ? '#FFFFFF' : theme.text },
                          ]}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  {elements.length > 0 && (
                    <TouchableOpacity
                      style={[styles.clearChip, { borderColor: theme.danger }]}
                      onPress={() => {
                        resetResults();
                        setElements([]);
                        setExtenderPos(null);
                      }}
                    >
                      <Text style={[styles.clearChipText, { color: theme.danger }]}>
                        {t.clearAll}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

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
                      routerPos={routerPos}
                      extenderPos={extenderPos}
                      onCellPress={handleCellPress}
                    />
                  ) : (
                    <View style={[styles.gridContainer2D, { borderColor: theme.border }]}>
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
                                  styles.cell2D,
                                  { backgroundColor: getSignalColor(cell.rssi, false) },
                                ]}
                              >
                                {isRouter && <Text style={styles.iconText}>📡</Text>}
                                {isExt && <Text style={styles.iconText}>📶</Text>}
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      ))}

                      {sorted2DElements.map((el) => {
                        const cellSize = 28;
                        const isVertical = el.x1 === el.x2;
                        const isWindow = el.kind === 'window';
                        const bgColor = isWindow
                          ? '#38BDF8'
                          : el.kind === 'concrete'
                          ? '#0F172A'
                          : el.kind === 'brick'
                          ? '#334155'
                          : '#64748B';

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
                  )}

                  <View style={[styles.legendRow, { flexDirection: rowDir }]}>
                    <Text style={[styles.legendItem, { color: theme.subText }]}>
                      🟢 {t.legendGood}
                    </Text>
                    <Text style={[styles.legendItem, { color: theme.subText }]}>
                      🟡 {t.legendMid}
                    </Text>
                    <Text style={[styles.legendItem, { color: theme.subText }]}>
                      🔴 {t.legendDead}
                    </Text>
                    <Text style={[styles.legendItem, { color: theme.accent, fontWeight: '700' }]}>
                      ▬ {t.legendWin}
                    </Text>
                  </View>
                </View>

                <View style={[styles.metricsRow, { flexDirection: rowDir }]}>
                  <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.metricLabel, { color: theme.subText }]}>
                      {bi('التغطية المتوقعة','Predicted coverage')}
                    </Text>
                    <Text style={[styles.metricValue, { color: theme.text }]}>
                      {stats.coveragePercent}%
                    </Text>
                  </View>
                  <View style={[styles.metricBox, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.metricLabel, { color: theme.subText }]}>
                      {bi('متوسط الإشارة (تقديري)','Avg RSSI (estimated)')}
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
              </View>

              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                  {t.secOptimize}
                </Text>
                {!recommendation && !extenderPos && !demo && <View style={panel}>
                  <Text style={[bodyText,{fontWeight:'700'}]}>{bi('معايرة نموذج الإشارة (اختياري)','Adaptive RF calibration (optional)')}</Text>
                  <Text style={bodyText}>{bi('أدخل قراءة RSSI حقيقية من أداة خارجية في نقطة معلومة قبل نقل الراوتر. X و Y من 1 إلى 10. لا تدخل سرعة الإنترنت.','Enter measured RSSI from an external tool at a known grid point before moving the router. X and Y: 1–10. Do not enter speed-test results.')}</Text>
                  <View style={{flexDirection:rowDir,gap:6,marginTop:6}}>{[["X",calX,setCalX],["Y",calY,setCalY],["dBm",calRssi,setCalRssi]].map(([label,val,change])=><View key={label} style={{flex:1}}><Text style={bodyText}>{label}</Text><TextInput keyboardType="numbers-and-punctuation" value={val} onChangeText={change} placeholder={label==='dBm'?'-65':label} placeholderTextColor={theme.subText} style={[styles.numInput,{width:'100%',color:theme.text,backgroundColor:theme.card,borderColor:theme.border}]}/></View>)}</View>
                  {action(bi('إضافة قراءة','Add measured sample'),addCalibration)}
                  {calError&&<Text style={[bodyText,{color:theme.danger}]}>{bi('تحقق من الإحداثيات وقراءة dBm بين -120 و-20','Check coordinates and RSSI between -120 and -20 dBm')}</Text>}
                  <Text style={bodyText}>{calSamples.length} {bi('قراءات يدوية؛ تصحيح النموذج','manual samples; model offset')}: {calibrationOffset.toFixed(1)} dB</Text>
                  {calSamples.length>0&&action(bi('حذف المعايرة','Clear calibration'),()=>setCalSamples([]))}
                  <Text style={[bodyText,{color:theme.subText,fontSize:11}]}>{bi('تصحيح بالوسيط محدود ±15 dB؛ ليس تدريب نموذج تعلم آلي أو تحققاً مستقلاً.','Median residual correction capped at ±15 dB; not ML training or independent validation.')}</Text>
                </View>}


                <View style={[styles.inputRow, { flexDirection: rowDir }]}>
                  <Text style={[styles.labelText, { color: theme.text }]}>{t.budgetLabel}</Text>
                  <TextInput
                    style={[
                      styles.numInput,
                      {
                        backgroundColor: theme.surface,
                        color: theme.text,
                        borderColor: theme.border,
                      },
                    ]}
                    keyboardType="numeric"
                    value={budget}
                    onChangeText={v=>{setBudget(v);if(baselineStats?.router)setRouterPos(baselineStats.router);setExtenderPos(baselineStats?.extender || null);setRecommendation(null);setBaselineStats(null);setWalk(old=>({...old,afterFar:undefined}));walkGeneration.current++;}}
                  />
                </View>

                {walk.beforeNear && walk.beforeNear.downloadMbps<10 && <Text style={[bodyText,{color:theme.danger}]}>{bi('تنبيه: ضعف الاتصال قرب الراوتر قد لا يُحل بتغيير الموقع. افحص الخط أو تواصل مع الدعم.','Warning: poor performance near the router may not be fixed by relocation. Check the line or contact support.')}</Text>}
                <TouchableOpacity
                  style={[styles.optimizeBtn, { backgroundColor: theme.success }]}
                  onPress={runAIOptimization}
                  disabled={walkBusy || netLoading || !!recommendation}
                >
                  <Text style={styles.optimizeBtnText}>{t.btnOptimize}</Text>
                </TouchableOpacity>
              </View>

              {recommendation && baselineStats && (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.card, borderColor: theme.success, borderWidth: 1.5 },
                  ]}
                >
                  <View
                    style={[
                      styles.recBadge,
                      { alignSelf: isRTL ? 'flex-end' : 'flex-start' },
                    ]}
                  >
                    <Text style={[styles.recBadgeText, { color: theme.success }]}>
                      {recommendation.type === 'free'
                        ? t.recFreeBadge
                        : t.recPaidBadge.replace('{cost}', String(recommendation.cost))}
                    </Text>
                  </View>

                  <Text style={[styles.recTitle, { color: theme.text, textAlign }]}>
                    {recommendation.type === 'free'
                      ? t.recFreeTitle
                          .replace('{x}', String(recommendation.rx))
                          .replace('{y}', String(recommendation.ry))
                      : t.recPaidTitle
                          .replace('{x}', String(recommendation.rx))
                          .replace('{y}', String(recommendation.ry))
                          .replace(
                            '{device}',
                            recommendation.isMesh ? t.deviceMesh : t.deviceExt
                          )
                          .replace('{ex}', String(recommendation.ex))
                          .replace('{ey}', String(recommendation.ey))}
                  </Text>

                  <Text style={[styles.recDesc, { color: theme.subText, textAlign }]}>
                    {recommendation.type === 'free'
                      ? recommendation.lowBudget
                        ? t.recLowBudgetDesc
                        : t.recFreeDesc
                      : t.recPaidDesc}
                  </Text>

                  {action(bi('إعادة الموقع الأصلي وتجربة حل آخر','Restore original layout and try again'),()=>{setRouterPos(baselineStats.router);setExtenderPos(baselineStats.extender||null);setRecommendation(null);setBaselineStats(null);setWalk(old=>({...old,afterFar:undefined}));walkGeneration.current++;},walkBusy||netLoading)}
                  <View style={panel}>
                    <Text style={[bodyText,{fontWeight:'700'}]}>{bi('مقارنة التغطية المتوقعة','Predicted coverage comparison')}</Text>
                    <View style={{flexDirection:rowDir,gap:12,marginTop:8}}>{miniMap(baselineStats,bi('قبل','Before'),baselineStats.router,baselineStats.extender)}{miniMap(stats,bi('بعد','After'),routerPos,extenderPos)}</View>
                    <Text style={[bodyText,{fontSize:11}]}>{bi('● أبيض: الراوتر • ● أزرق: المقوي • التغطية عند -72 dBm أو أفضل','White dot: router • blue dot: extender • coverage at -72 dBm or better')}</Text>
                    <Text style={bodyText}>{bi('تغير التغطية','Coverage gain')}: {stats.coveragePercent-baselineStats.coveragePercent} pp · {bi('مسافة النقل','Move distance')}: {recommendation.moveMeters.toFixed(1)} m</Text>
                    <Text style={bodyText}>{bi('تم اختبار 100 موقع للراوتر؛ مواقع المقوي الصالحة','100 router locations tested; eligible extender locations')}: {recommendation.tested}</Text>
                    <Text style={[bodyText,{fontWeight:'700',marginTop:10}]}>{bi('مقارنة الحلول • الهدف 88%','Financial options • 88% target')}</Text>
                    {recommendation.options.map(o=><View key={o.type} style={{paddingVertical:8,borderBottomWidth:1,borderColor:theme.border}}><Text style={bodyText}>{o.type==='free'?bi('نقل الراوتر','Relocate router'):bi('مقوي (سعر افتراضي)','Extender (assumed price)')} · {o.cost} SAR · {o.result.coveragePercent}% {o.cost>Math.max(0,Number(budget)||0)?bi('خارج الميزانية','Over budget'):o.type===recommendation.type?bi('✓ موصى به','✓ Selected'):''}</Text><View style={{height:7,backgroundColor:theme.border,borderRadius:5}}><View style={{height:7,width:`${o.result.coveragePercent}%`,backgroundColor:theme.success,borderRadius:5}}/></View></View>)}
                    {recommendation.type==='free'&&recommendation.options.length>1&&stats.coveragePercent>=88&&<Text style={[bodyText,{color:theme.success,fontWeight:'700'}]}>{bi('إنفاق محتمل تم تجنبه مقارنة بالمقوي','Potential purchase avoided vs. extender')}: 119 SAR</Text>}
                    <Text style={bodyText}>{bi('انخفاض المساحة الضعيفة','Dead-zone reduction')}: {baselineStats.deadAreaM2-stats.deadAreaM2} m²</Text>
                    <Text style={[bodyText,{fontSize:11}]}>{bi('حد المقوي: إشارة ربط متوقعة -67 dBm أو أفضل. التغطية مع المقوي تقدير محافظ للرابط الأضعف.','Extender eligibility: predicted backhaul of -67 dBm or better. Repeated-link coverage uses a conservative bottleneck proxy.')}</Text>
                    <Text style={bodyText}>{bi('النموذج يفترض إمكانية نقل الراوتر وتوفر الكهرباء؛ تحقق من الموقع عملياً.','Model assumes feasible router relocation and power; verify physical placement.')}</Text>
                  </View>
                  <View style={[styles.subPanel, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.compareHeader, { color: theme.accent, textAlign }]}>
                      {t.beforeAfter}
                    </Text>
                    <Text style={[styles.compareLine, { color: theme.text, textAlign }]}>
                      •{' '}
                      {t.covChange
                        .replace('{b}', String(baselineStats.coveragePercent))
                        .replace('{a}', String(stats.coveragePercent))}
                    </Text>

                  </View>
                </View>
              )}
              <View style={[styles.card,{backgroundColor:theme.card,borderColor:theme.border}]}>
                <Text style={[styles.sectionTitle,{color:theme.text,textAlign}]}>{bi('تقرير الدعم الذكي','Smart support report')}</Text>
                <Text style={bodyText}>{bi('إذا استمرت المشكلة، شارك تقرير التشخيص مع الدعم. لا يوجد ربط مباشر مع المزود حالياً.','If the issue persists, share diagnostics with support. No direct provider integration yet.')}</Text>
                {action(bi('عرض التقرير','Preview report'),()=>setReportOpen(v=>!v))}
                {reportOpen&&<Text selectable style={[bodyText,panel]}>{reportText()}</Text>}
                {action(bi('مشاركة أو نسخ التقرير','Share or copy report'),shareReport)}
              </View>
            </>
          ) : (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                {t.ispTitle}
              </Text>
              <Text style={[styles.recDesc, { color: theme.subText, textAlign }]}>{t.ispSub}</Text>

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
                        style={[
                          styles.chipText,
                          { color: active ? '#FFFFFF' : theme.chipText },
                        ]}
                      >
                        {Number(preset).toLocaleString('en-US')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.inputRow, { flexDirection: rowDir, marginTop: 4 }]}>
                <Text style={[styles.labelText, { color: theme.text }]}>
                  {t.monthlyTicketsLabel}
                </Text>
                <TextInput
                  style={[
                    styles.numInput,
                    {
                      width: 115,
                      backgroundColor: theme.surface,
                      color: theme.text,
                      borderColor: theme.border,
                    },
                  ]}
                  keyboardType="numeric"
                  value={monthlyTickets}
                  onChangeText={setMonthlyTickets}
                />
              </View>

              {[[bi('نسبة الحل الذاتي (%)','Self-resolution (%)'),resolution,setResolution],[bi('نسبة الزيارات المحتملة (%)','Potential visit rate (%)'),visitRate,setVisitRate],[bi('تكلفة الزيارة (ريال)','Visit cost (SAR)'),visitCost,setVisitCost]].map(([label,val,setter])=><View key={label} style={[styles.inputRow,{flexDirection:rowDir}]}><Text style={[styles.labelText,{color:theme.text,flex:1}]}>{label}</Text><TextInput keyboardType="numeric" value={val} onChangeText={setter} style={[styles.numInput,{color:theme.text,backgroundColor:theme.surface,borderColor:theme.border}]}/></View>)}
              <View
                style={[
                  styles.kpiBox,
                  {
                    backgroundColor: theme.surface,
                    borderWidth: 1,
                    borderColor: theme.success,
                    alignItems: isRTL ? 'flex-end' : 'flex-start',
                  },
                ]}
              >
                <Text style={[styles.kpiNum, { color: theme.success }]}>
                  {ispRoi.annualOpexSavingsMillion} {isRTL ? 'مليون ريال / سنة' : 'M SAR / Yr'}
                </Text>
                <Text style={[styles.kpiText, { color: theme.text, textAlign }]}>
                  {bi('التوفير السنوي الإجمالي المتوقع','Projected annual gross savings')}
                </Text>
              </View>

              <View style={[styles.metricsRow, { flexDirection: rowDir, marginBottom: 10 }]}>
                <View style={[styles.metricBox, { backgroundColor: theme.surface, padding: 12 }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {bi('زيارات محتمل تجنبها / سنة','Potential visits avoided / year')}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.accent, fontSize: 16 }]}>
                    {ispRoi.annualVisitsSaved}
                  </Text>
                </View>
                <View style={[styles.metricBox, { backgroundColor: theme.surface, padding: 12 }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {bi('حالات محلولة ذاتياً / سنة','Self-resolved cases / year')}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.text, fontSize: 16 }]}>
                    {ispRoi.resolved}
                  </Text>
                </View>
              </View>

              <Text style={[styles.miniHint, { color: theme.subText, textAlign, lineHeight: 18 }]}>
                {bi('افتراضات قابلة للتعديل وليست بيانات مزود مؤكدة. توفير إجمالي محتمل قبل تكاليف التنفيذ والتشغيل.','Editable assumptions, not validated provider data. Potential gross savings before implementation and operating costs.')}
              </Text>

              <View
                style={[
                  styles.kpiBox,
                  {
                    backgroundColor: theme.surface,
                    marginTop: 8,
                    alignItems: isRTL ? 'flex-end' : 'flex-start',
                  },
                ]}
              >
                <Text style={[styles.kpiNum, { color: theme.accent, fontSize: 16 }]}>
                  {t.kpi3Num}
                </Text>
                <Text style={[styles.kpiText, { color: theme.text, textAlign }]}>{bi('يمكن للعميل مشاركة تقرير التشخيص يدوياً مع الدعم.','Customers can manually share a diagnostic report with support.')}</Text>
              </View>
            </View>
          )}
        </ScrollView>
      </View>

      {/* نافذة مسح الغرفة بالكاميرا الحية لبناء مجسم 3D */}
      <Modal
        visible={cameraOpen}
        animationType="slide"
        onRequestClose={() => setCameraOpen(false)}
      >
        <View style={styles.cameraContainer}>
          {permission && permission.granted ? (
            <>
              <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
              <SafeAreaView style={styles.cameraOverlay}>
                <View style={[styles.cameraTopBar, { flexDirection: rowDir }]}>
                  <Text style={styles.cameraTitleText}>{t.camTitle}</Text>
                  <TouchableOpacity
                    onPress={() => setCameraOpen(false)}
                    style={styles.cameraCloseBtn}
                  >
                    <Text style={styles.cameraCloseText}>{t.close}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.scanFrameBox}>
                  <View style={styles.scanCornerTL} />
                  <View style={styles.scanCornerTR} />
                  <View style={styles.scanCornerBL} />
                  <View style={styles.scanCornerBR} />
                  <Text style={styles.scanFrameHint}>
                    {scanStep === 0
                      ? t.camSubtitle
                      : scanStep === 1
                      ? t.camStep1
                      : scanStep === 2
                      ? t.camStep2
                      : t.camStep3}
                  </Text>
                </View>

                <View style={styles.cameraBottomBar}>
                  {scanStep > 0 ? (
                    <View style={styles.scanningBadge}>
                      <ActivityIndicator color="#38BDF8" size="small" />
                      <Text style={styles.scanningBadgeText}>
                        {scanStep === 1 ? '35%' : scanStep === 2 ? '70%' : '95%'}
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.cameraCaptureBtn, { backgroundColor: theme.accentBg }]}
                      onPress={handleStartRoomScan}
                    >
                      <Text style={styles.cameraCaptureText}>{t.camStartBtn}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </SafeAreaView>
            </>
          ) : (
            <SafeAreaView style={[styles.permissionBox, { backgroundColor: theme.bg }]}>
              <Text style={[styles.permTitle, { color: theme.text }]}>{t.camPermTitle}</Text>
              <Text style={[styles.permDesc, { color: theme.subText }]}>{t.camPermDesc}</Text>
              <TouchableOpacity
                style={[styles.cameraCaptureBtn, { backgroundColor: theme.accentBg }]}
                onPress={requestPermission}
              >
                <Text style={styles.cameraCaptureText}>{t.camGrantBtn}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.cameraCaptureBtn,
                  { backgroundColor: theme.success, marginTop: 12 },
                ]}
                onPress={handleStartRoomScan}
              >
                <Text style={styles.cameraCaptureText}>
                  {scanStep > 0 ? `${scanStep * 30}% ...` : t.camFallbackBtn}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={{ marginTop: 18 }} onPress={() => setCameraOpen(false)}>
                <Text style={{ color: theme.subText, fontWeight: '700' }}>{t.close}</Text>
              </TouchableOpacity>
            </SafeAreaView>
          )}
        </View>
      </Modal>

      {/* نافذة الإعدادات المتكاملة */}
      <Modal
        visible={settingsOpen}
        animationType="slide"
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
              {settingsPage !== 'main' ? (
                <TouchableOpacity onPress={() => setSettingsPage('main')}>
                  <Text style={[styles.modalActionText, { color: theme.accent }]}>
                    {isRTL ? `${t.back} ›` : `‹ ${t.back}`}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={{ width: 48 }} />
              )}

              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {settingsPage === 'main'
                  ? t.settingsTitle
                  : settingsPage === 'support'
                  ? t.support
                  : settingsPage === 'terms'
                  ? t.termsTitle
                  : t.aboutTitle}
              </Text>

              <TouchableOpacity onPress={() => setSettingsOpen(false)}>
                <Text style={[styles.modalActionText, { color: theme.subText }]}>{t.close}</Text>
              </TouchableOpacity>
            </View>

            {settingsPage === 'main' && (
              <ScrollView contentContainerStyle={styles.modalBody}>
                <View
                  style={[
                    styles.settingRow,
                    { flexDirection: rowDir, backgroundColor: theme.surface },
                  ]}
                >
                  <Text style={[styles.settingLabel, { color: theme.text }]}>{t.language}</Text>
                  <View style={[styles.segmentGroup, { backgroundColor: theme.card }]}>
                    <TouchableOpacity
                      style={[
                        styles.segmentBtn,
                        lang === 'ar' && { backgroundColor: theme.accentBg },
                      ]}
                      onPress={() => setLang('ar')}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          { color: lang === 'ar' ? '#FFFFFF' : theme.subText },
                        ]}
                      >
                        العربية
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.segmentBtn,
                        lang === 'en' && { backgroundColor: theme.accentBg },
                      ]}
                      onPress={() => setLang('en')}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          { color: lang === 'en' ? '#FFFFFF' : theme.subText },
                        ]}
                      >
                        English
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View
                  style={[
                    styles.settingRow,
                    { flexDirection: rowDir, backgroundColor: theme.surface },
                  ]}
                >
                  <Text style={[styles.settingLabel, { color: theme.text }]}>{t.appearance}</Text>
                  <View style={[styles.segmentGroup, { backgroundColor: theme.card }]}>
                    <TouchableOpacity
                      style={[
                        styles.segmentBtn,
                        themeMode === 'dark' && { backgroundColor: theme.accentBg },
                      ]}
                      onPress={() => setThemeMode('dark')}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          { color: themeMode === 'dark' ? '#FFFFFF' : theme.subText },
                        ]}
                      >
                        🌙 {t.darkMode}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.segmentBtn,
                        themeMode === 'light' && { backgroundColor: theme.accentBg },
                      ]}
                      onPress={() => setThemeMode('light')}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          { color: themeMode === 'light' ? '#FFFFFF' : theme.subText },
                        ]}
                      >
                        ☀️ {t.lightMode}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.settingLinkRow,
                    { flexDirection: rowDir, backgroundColor: theme.surface },
                  ]}
                  onPress={() => setSettingsPage('support')}
                >
                  <Text style={[styles.settingLabel, { color: theme.text }]}>🎧 {t.support}</Text>
                  <Text style={{ color: theme.subText, fontSize: 16 }}>{isRTL ? '‹' : '›'}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.settingLinkRow,
                    { flexDirection: rowDir, backgroundColor: theme.surface },
                  ]}
                  onPress={() => setSettingsPage('terms')}
                >
                  <Text style={[styles.settingLabel, { color: theme.text }]}>📄 {t.terms}</Text>
                  <Text style={{ color: theme.subText, fontSize: 16 }}>{isRTL ? '‹' : '›'}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.settingLinkRow,
                    { flexDirection: rowDir, backgroundColor: theme.surface },
                  ]}
                  onPress={() => setSettingsPage('about')}
                >
                  <Text style={[styles.settingLabel, { color: theme.text }]}>ℹ️ {t.about}</Text>
                  <Text style={{ color: theme.subText, fontSize: 16 }}>{isRTL ? '‹' : '›'}</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {settingsPage === 'support' && (
              <View style={styles.modalBody}>
                <Text style={[styles.infoBodyText, { color: theme.subText, textAlign }]}>
                  {t.supportDesc}
                </Text>
                <TouchableOpacity
                  style={[styles.supportActionBtn, { backgroundColor: theme.accentBg }]}
                  onPress={handleCallSupport}
                >
                  <Text style={styles.supportActionText}>📞 {t.callSupport}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.supportActionBtn,
                    { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
                  ]}
                  onPress={handleEmailSupport}
                >
                  <Text style={[styles.supportActionText, { color: theme.text }]}>
                    ✉️ {t.emailSupport}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {settingsPage === 'terms' && (
              <ScrollView contentContainerStyle={styles.modalBody}>
                <Text style={[styles.infoBodyText, { color: theme.text, textAlign }]}>
                  {t.termsBody}
                </Text>
              </ScrollView>
            )}

            {settingsPage === 'about' && (
              <ScrollView contentContainerStyle={styles.modalBody}>
                <View style={styles.aboutLogoCard}>
                  <Image source={LOGO_SOURCE} style={styles.logoImgAbout} resizeMode="contain" />
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>{t.tagline}</Text>
                </View>
                <Text style={[styles.infoBodyText, { color: theme.text, textAlign }]}>
                  {t.aboutBody}
                </Text>
                <Text
                  style={[
                    styles.versionText,
                    { color: theme.subText, textAlign: 'center', marginTop: 18 },
                  ]}
                >
                  {t.version}
                </Text>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appShell: {
    flex: 1,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
  },
  headerBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandCluster: { alignItems: 'center' },
  logoFrameHeader: {
    width: 96,
    height: 44,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImgHeader: {
    width: '100%',
    height: '100%',
  },
  aboutLogoCard: {
    alignItems: 'center',
    marginBottom: 14,
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
  },
  logoImgAbout: {
    width: 190,
    height: 100,
  },
  brandSub: { fontSize: 11.5, fontWeight: '600' },
  settingsBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: { fontSize: 18 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  tabRow: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
  },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  tabText: { fontWeight: '700', fontSize: 13 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 12 },
  viewSwitchBox: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 3,
    gap: 4,
  },
  viewSwitchBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  viewSwitchText: { fontSize: 11, fontWeight: '700' },
  primaryOutlineBtn: {
    borderWidth: 1.2,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryOutlineText: { fontWeight: '700', fontSize: 13 },
  cameraScanBtn: {
    paddingVertical: 12,
    borderRadius: 11,
    alignItems: 'center',
  },
  cameraScanBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  scannedSuccessText: { fontSize: 12, fontWeight: '700', marginTop: 6 },
  subPanel: { borderRadius: 12, padding: 10, marginTop: 10 },
  ispBadgeText: { fontSize: 12, marginBottom: 8 },
  inputRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  labelText: { fontSize: 13, fontWeight: '600' },
  numInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    width: 90,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
  groupLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 4 },
  chipRow: { flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  chipText: { fontSize: 12, fontWeight: '600' },
  miniHint: { fontSize: 11, marginBottom: 8 },
  toolChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toolChipText: { fontSize: 12, fontWeight: '600' },
  clearChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearChipText: { fontSize: 12, fontWeight: '700' },
  mapStageCard: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    marginVertical: 6,
    overflow: 'hidden',
  },
  isoStage: {
    position: 'relative',
    alignSelf: 'center',
  },
  hardwarePin3D: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  hardwarePinIcon: { fontSize: 15 },
  gridContainer2D: {
    width: 280,
    height: 280,
    borderWidth: 1.5,
    position: 'relative',
  },
  gridRow: { flexDirection: 'row' },
  cell2D: {
    width: 28,
    height: 28,
    borderWidth: 0.3,
    borderColor: 'rgba(15,23,42,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 14 },
  legendRow: {
    justifyContent: 'space-between',
    width: 280,
    marginTop: 10,
  },
  legendItem: { fontSize: 11 },
  metricsRow: { justifyContent: 'space-between', marginTop: 8, gap: 8 },
  metricBox: {
    flex: 1,
    padding: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  metricLabel: { fontSize: 10, marginBottom: 3, textAlign: 'center' },
  metricValue: { fontSize: 14, fontWeight: '800' },
  optimizeBtn: {
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 2,
  },
  optimizeBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  recBadge: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  recBadgeText: { fontSize: 12, fontWeight: '700' },
  recTitle: { fontSize: 15, fontWeight: '800', marginBottom: 6 },
  recDesc: { fontSize: 13, lineHeight: 20, marginBottom: 8 },
  compareHeader: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  compareLine: { fontSize: 13, marginBottom: 3 },
  kpiBox: { padding: 14, borderRadius: 12, marginBottom: 10 },
  kpiNum: { fontSize: 21, fontWeight: '800', marginBottom: 4 },
  kpiText: { fontSize: 13 },
  cameraContainer: { flex: 1, backgroundColor: '#000000' },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 18,
  },
  cameraTopBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15,23,42,0.75)',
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
  scanFrameBox: {
    height: 260,
    marginHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(56,189,248,0.65)',
    backgroundColor: 'rgba(15,23,42,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  scanCornerTL: {
    position: 'absolute',
    top: -2,
    left: -2,
    width: 24,
    height: 24,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#38BDF8',
    borderTopLeftRadius: 14,
  },
  scanCornerTR: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 24,
    height: 24,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#38BDF8',
    borderTopRightRadius: 14,
  },
  scanCornerBL: {
    position: 'absolute',
    bottom: -2,
    left: -2,
    width: 24,
    height: 24,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#38BDF8',
    borderBottomLeftRadius: 14,
  },
  scanCornerBR: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: '#38BDF8',
    borderBottomRightRadius: 14,
  },
  scanFrameHint: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  cameraBottomBar: { alignItems: 'center', paddingBottom: 12 },
  cameraCaptureBtn: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  cameraCaptureText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  scanningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(15,23,42,0.85)',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  scanningBadgeText: { color: '#38BDF8', fontSize: 16, fontWeight: '800' },
  permissionBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  permTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  permDesc: { fontSize: 14, textAlign: 'center', marginBottom: 20, lineHeight: 22 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    maxHeight: '82%',
    paddingBottom: 28,
  },
  modalHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalActionText: { fontSize: 14, fontWeight: '700' },
  modalBody: { padding: 18, gap: 12 },
  settingRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
  },
  settingLinkRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 12,
  },
  settingLabel: { fontSize: 14, fontWeight: '700' },
  segmentGroup: { flexDirection: 'row', borderRadius: 8, padding: 3, gap: 4 },
  segmentBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  segmentText: { fontSize: 12, fontWeight: '700' },
  infoBodyText: { fontSize: 14, lineHeight: 23 },
  supportActionBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  supportActionText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  versionText: { fontSize: 12 },
});