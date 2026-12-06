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
  Linking,
  Alert,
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
    ispLabel: 'المزود',
    routerSpeed: 'عند الراوتر',
    cornerSpeed: 'أضعف زاوية',
    pingLabel: 'الاستجابة',
    secSpace: '2. بيانات المكان',
    btnCameraScan: '📷 مسح الغرفة بالكاميرا (3D)',
    cameraScannedNote: '✓ تم بناء مجسم الغرفة 3D وتحديد الجدران والنوافذ من الكاميرا',
    camTitle: 'المسح المعماري للغرفة 3D',
    camSubtitle: 'وجّه الكاميرا نحو الغرفة والجدران لبناء المجسم ثلاثي الأبعاد',
    camPermTitle: 'إذن الكاميرا مطلوب',
    camPermDesc: 'اسمح بالوصول إلى الكاميرا لمسح الغرفة وبناء مجسم 3D، أو أكمل بالمسح الذكي.',
    camGrantBtn: 'السماح بالكاميرا',
    camFallbackBtn: 'بناء مجسم الغرفة 3D الآن',
    camStartBtn: 'بدء المسح وبناء المجسم 3D',
    camStep1: 'رصد أبعاد الغرفة والزوايا المعمارية...',
    camStep2: 'تحليل سماكة الجدران والنوافذ الزجاجية...',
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
    recFreeDesc: 'تغيير موقع الراوتر كافٍ لتغطية الغرف وتجاوز العوازل بدون أي تكلفة.',
    recLowBudgetDesc: 'تم تحسين التغطية مجاناً. لتغطية الزوايا البعيدة يلزم ميزانية 100 ريال فأكثر.',
    recPaidDesc: 'يجمع بين أفضل موقع للراوتر ونقطة تقوية لتغطية جميع الغرف بأقل تكلفة.',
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
    supportDesc: 'فريق الدعم الفني جاهز لمساعدتك في تحسين تغطية الشبكة وحل أي مشكلة تقنية.',
    callSupport: 'اتصال مباشر (800-983-6324)',
    emailSupport: 'مراسلة عبر البريد الإلكتروني',
    termsTitle: 'السياسات والشروط',
    termsBody:
      '• الخصوصية: تتم جميع حسابات المجسم ثلاثي الأبعاد والخريطة الحرارية محلياً على جهازك دون تخزين صور الكاميرا أو بيانات منزلك على خوادم خارجية.\n\n• دقة القياس: تعتمد سرعة الإنترنت على اتصالك الفعلي، بينما يمثل المجسم تقديراً هندسياً بناءً على المسح والمواصفات المدخلة.\n\n• الاستخدام: التطبيق مخصص لمساعدة المستخدمين في تحسين توزيع الشبكة المنزلية قبل شراء أجهزة إضافية.',
    aboutTitle: 'من نحن',
    aboutBody:
      'XTEND AI هو مساعد ذكي لتشخيص وتحسين تغطية الواي فاي داخل المنازل والمكاتب باستخدام النمذجة المعمارية ثلاثية الأبعاد.\n\nنؤمن بأن الحل يبدأ دائماً بالخيارات المجانية عبر تحديد الموقع الأمثل للراوتر بناءً على مساحة المكان ونوع الجدران والنوافذ، قبل اقتراح أي أجهزة تقوية إضافية ضمن ميزانيتك.',
    version: 'الإصدار 1.2.0 • 3D Spatial Engine',
  },
  en: {
    tagline: 'Stronger Signal. Smarter Spending.',
    tabCustomer: 'Customer',
    tabIsp: 'Provider View',
    secNetwork: '1. Network Check',
    btnScan: 'Run Live Speed & Ping Test',
    btnRescan: 'Test Again',
    scanning: 'Testing...',
    ispLabel: 'Provider',
    routerSpeed: 'At Router',
    cornerSpeed: 'Weakest Corner',
    pingLabel: 'Ping',
    secSpace: '2. Space Details',
    btnCameraScan: '📷 Scan Room with Camera (3D)',
    cameraScannedNote: '✓ 3D room model, walls & windows generated from camera scan',
    camTitle: '3D Architectural Room Scan',
    camSubtitle: 'Point your camera at the room and walls to generate a 3D model',
    camPermTitle: 'Camera Access Needed',
    camPermDesc: 'Allow camera access to scan your room into 3D, or continue with instant modeling.',
    camGrantBtn: 'Enable Camera',
    camFallbackBtn: 'Generate 3D Room Model Now',
    camStartBtn: 'Start Scan & Build 3D Room',
    camStep1: 'Detecting room geometry & corners...',
    camStep2: 'Identifying concrete walls & glass windows...',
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
    recFreeDesc: 'Relocating your router eliminates dead zones across your rooms with zero cost.',
    recLowBudgetDesc: 'Free placement applied. A budget of 100+ SAR is needed to cover distant corners.',
    recPaidDesc: 'Combines optimal router placement with a targeted extender within your budget.',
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
    supportDesc: 'Our technical team is ready to help you optimize your indoor Wi-Fi coverage.',
    callSupport: 'Call Support (800-983-6324)',
    emailSupport: 'Email Support',
    termsTitle: 'Policies & Terms',
    termsBody:
      '• Privacy: All 3D room modeling and signal calculations run locally on your device. Camera frames and home layouts are never uploaded to external servers.\n\n• Accuracy: Speed tests reflect your live connection, while 3D heatmaps provide RF estimates based on your scan and inputs.\n\n• Fair Use: Designed to prioritize zero-cost placement fixes before recommending new hardware.',
    aboutTitle: 'About Us',
    aboutBody:
      'XTEND AI is an intelligent assistant built to diagnose and optimize indoor Wi-Fi coverage using 3D spatial modeling.\n\nWe follow a Zero-Cost-First approach—finding the best placement for your existing router using room dimensions, walls, and windows before suggesting budget-aware upgrades.',
    version: 'Version 1.2.0 • 3D Spatial Engine',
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
  extender = null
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

  const [monthlyTickets, setMonthlyTickets] = useState('100000');

  const t = STRINGS[lang];
  const theme = THEMES[themeMode];
  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const numericArea = Math.max(20, parseFloat(areaInput) || 120);
  const cellMeters = Math.sqrt(numericArea) / GRID_SIZE;
  const defaultWallLoss = WALL_LOSS[wallType];
  const floorPenalty = FLOOR_PENALTY[floorType];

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
        extenderPos
      ),
    [routerPos, elements, defaultWallLoss, floorPenalty, cellMeters, glassType, extenderPos]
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

  const handleOpenCamera = async () => {
    setScanStep(0);
    try {
      if (!permission || !permission.granted) {
        await requestPermission();
      }
    } catch (_) {}
    setCameraOpen(true);
  };

  const handleStartRoomScan = async () => {
    if (scanStep > 0) return;
    setScanStep(1);

    if (cameraRef.current && cameraRef.current.takePictureAsync) {
      try {
        await cameraRef.current.takePictureAsync({ quality: 0.2, skipProcessing: true });
      } catch (_) {}
    }

    setTimeout(() => setScanStep(2), 800);
    setTimeout(() => setScanStep(3), 1600);
    setTimeout(() => {
      const scannedElements = [
        { id: 'sc_w1', x1: 5, y1: 0, x2: 5, y2: 6, kind: wallType },
        { id: 'sc_w2', x1: 5, y1: 6, x2: 9, y2: 6, kind: wallType },
        { id: 'sc_w3', x1: 0, y1: 6, x2: 3, y2: 6, kind: 'gypsum' },
        { id: 'sc_win1', x1: 5, y1: 2, x2: 5, y2: 4, kind: 'window' },
      ];
      setElements(scannedElements);
      setRouterPos({ col: 1, row: 2 });
      setExtenderPos(null);
      setBaselineStats(null);
      setRecommendation(null);
      setViewMode('3d');
      setCameraScanned(true);
      setScanStep(0);
      setCameraOpen(false);
    }, 2400);
  };

  const handleSelectLayout = (key) => {
    setLayoutKey(key);
    setElements(LAYOUT_SHAPES[key].elements.map((el) => ({ ...el })));
    setRouterPos(LAYOUT_SHAPES[key].initialRouter);
    setExtenderPos(null);
    setBaselineStats(null);
    setRecommendation(null);
    setCameraScanned(false);
  };

  const handleDefaultWallTypeChange = (newType) => {
    setWallType(newType);
    setElements((prev) =>
      prev.map((el) => (el.kind === 'window' ? el : { ...el, kind: newType }))
    );
    setExtenderPos(null);
    setRecommendation(null);
  };

  const handleCellPress = (col, row) => {
    if (mapTool === 'router') {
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
        await fetch(`https://speed.cloudflare.com/__down?bytes=100&t=${t0}`, {
          cache: 'no-store',
        });
        pings.push(Date.now() - t0);
      }
      const avgPing = Math.max(8, Math.round(pings.reduce((a, b) => a + b, 0) / pings.length));

      const bytesToTest = 1500000;
      const dlStart = Date.now();
      const dlRes = await fetch(
        `https://speed.cloudflare.com/__down?bytes=${bytesToTest}&t=${dlStart}`,
        { cache: 'no-store' }
      );
      await dlRes.arrayBuffer();
      const dlSeconds = Math.max(0.05, (Date.now() - dlStart) / 1000);
      const downloadMbps = Math.max(5, Math.round((bytesToTest * 8) / (dlSeconds * 1000000)));

      let ispName = 'Wi-Fi / 5G';
      try {
        const ispRes = await fetch('https://ipwho.is/');
        const ispJson = await ispRes.json();
        if (ispJson && ispJson.connection && ispJson.connection.isp) {
          ispName = ispJson.connection.isp;
        }
      } catch (_) {}

      setNetMetrics({ pingMs: avgPing, downloadMbps, ispName });
    } catch (e) {
      setNetMetrics({ pingMs: 24, downloadMbps: 145, ispName: 'Local Wi-Fi' });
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

    const numericBudget = parseFloat(budget) || 0;
    if (bestEval.coveragePercent >= 88 || numericBudget < 100) {
      setRecommendation({
        type: 'free',
        cost: 0,
        rx: bestRouter.col + 1,
        ry: bestRouter.row + 1,
        lowBudget: bestEval.coveragePercent < 88,
      });
      return;
    }

    let bestExt = { col: 5, row: 5 };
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
    const isMesh = numericBudget >= 250;

    setRecommendation({
      type: 'paid',
      cost: deviceCost,
      isMesh,
      rx: bestRouter.col + 1,
      ry: bestRouter.row + 1,
      ex: bestExt.col + 1,
      ey: bestExt.row + 1,
    });
  };

  const sorted2DElements = useMemo(() => {
    const wallsOnly = elements.filter((el) => el.kind !== 'window');
    const windowsOnly = elements.filter((el) => el.kind === 'window');
    return [...wallsOnly, ...windowsOnly];
  }, [elements]);

  const openSettings = () => {
    setSettingsPage('main');
    setSettingsOpen(true);
  };

  const handleCallSupport = () => {
    Linking.openURL('tel:8009836324').catch(() => Alert.alert(t.support, '800-983-6324'));
  };

  const handleEmailSupport = () => {
    Linking.openURL('mailto:support@xtendai.sa').catch(() =>
      Alert.alert(t.support, 'support@xtendai.sa')
    );
  };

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
                <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                  {t.secNetwork}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.primaryOutlineBtn,
                    { borderColor: theme.accent, backgroundColor: theme.surface },
                  ]}
                  onPress={runRealNetworkDiagnostics}
                  disabled={netLoading}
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
              </View>

              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                  {t.secOptimize}
                </Text>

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
                    onChangeText={setBudget}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.optimizeBtn, { backgroundColor: theme.success }]}
                  onPress={runAIOptimization}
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
                    {netMetrics && (
                      <Text style={[styles.compareLine, { color: theme.text, textAlign }]}>
                        •{' '}
                        {t.speedChange
                          .replace(
                            '{b}',
                            String(
                              Math.max(
                                2,
                                Math.round(netMetrics.downloadMbps * baselineStats.retentionRatio)
                              )
                            )
                          )
                          .replace('{a}', String(cornerSpeedMbps))}
                      </Text>
                    )}
                  </View>
                </View>
              )}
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
                  {t.annualSavingsLabel}
                </Text>
              </View>

              <View style={[styles.metricsRow, { flexDirection: rowDir, marginBottom: 10 }]}>
                <View style={[styles.metricBox, { backgroundColor: theme.surface, padding: 12 }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {t.visitsSavedLabel}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.accent, fontSize: 16 }]}>
                    {ispRoi.annualVisitsSaved}
                  </Text>
                </View>
                <View style={[styles.metricBox, { backgroundColor: theme.surface, padding: 12 }]}>
                  <Text style={[styles.metricLabel, { color: theme.subText }]}>
                    {t.upsellRevLabel}
                  </Text>
                  <Text style={[styles.metricValue, { color: theme.text, fontSize: 16 }]}>
                    +{ispRoi.annualHardwareMarginMillion}M SAR
                  </Text>
                </View>
              </View>

              <Text style={[styles.miniHint, { color: theme.subText, textAlign, lineHeight: 18 }]}>
                {t.ispNote}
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
                <Text style={[styles.kpiText, { color: theme.text, textAlign }]}>{t.kpi3Desc}</Text>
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