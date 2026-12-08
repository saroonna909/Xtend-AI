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
    warning: '#F59E0B',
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
    warning: '#D97706',
    danger: '#DC2626',
    statusBar: 'dark-content',
  },
};

const STRINGS = {
  ar: {
    tagline: 'تغطية أقوى.. وإنفاق أذكى',
    pageNavNetwork: '1. الشبكة',
    pageNavSpace: '2. المكان',
    pageNavMap: '3. مجسم 3D',
    pageNavOptimize: '4. التحسين',
    nextToSpace: 'التالي: مسح الغرفة وبيانات المكان ←',
    nextToMap: 'التالي: مجسم الغرفة التفاعلي 3D ←',
    nextToOptimize: 'التالي: التحسين الذكي ←',
    viewOnMapBtn: 'معاينة التوزيع على مجسم 3D',
    secNetwork: '1. فحص سرعة وجودة الإنترنت',
    btnScan: 'فحص الشبكة الآن',
    btnRescan: 'إعادة الفحص',
    scanning: 'جاري قياس جودة الاتصال...',
    explainToggleOpen: 'ℹ️ وش تعني هذي القراءات؟',
    explainToggleClose: '▲ إخفاء التوضيح',
    explainRouterTitle: '• سرعة التحميل والرفع:',
    explainRouterDesc:
      'تقيس السرعة الفعلية الواصلة من شركة الاتصالات إلى جهازك في مكانك الحالي.',
    explainCornerTitle: '• السرعة في أبعد زاوية:',
    explainCornerDesc:
      'توضح كم يتبقى من السرعة في أبعد زاوية بالغرفة بعد عبور الإشارة من الجدران والنوافذ.',
    explainDiagGood:
      'النتيجة: جودة الشبكة ممتازة وموزعة بشكل متوازن في المكان.',
    explainDiagWallLoss:
      'النتيجة: الإنترنت سريع عند الراوتر، لكن الجدران تضعفه في الزوايا — انتقل للتحسين الذكي.',
    ispLabel: 'شركة الاتصالات',
    routerSpeed: 'سرعة التحميل',
    uploadSpeed: 'سرعة الرفع',
    cornerSpeed: 'أبعد زاوية',
    qualityLabel: 'حالة الاتصال',
    ratingExcellent: 'ممتازة',
    ratingFair: 'متوسطة',
    ratingWeak: 'ضعيفة',
    secSpace: '2. مسح الغرفة وبيانات المكان',
    btnWalkScan: '🚶‍♀️ ابدأ المسح بالمشي لاكتشاف أقوى نقطة شبكة',
    btnCameraScan: '📷 المعاينة المكانية الذكية وبناء المجسم 3D',
    walkScannedNote:
      '✓ تم المسح ({steps} خطوات) • أقوى نقطة اتصال: {bestPlace} ({score}% - {rating})',
    walkTitle: 'المسح الذكي بالمشي',
    walkSensorBtnIdle: '📡 تفعيل الحساسات التلقائية (حركة وبوصلة الآيفون)',
    walkSensorBtnActive: '✅ الحساسات نشطة — امشِ الآن وسيُرسَم مسارك تلقائياً',
    walkSensorBtnFallback: 'ℹ️ وضع اللمس والأزرار نشط (المس أي مربع أو استخدم الأزرار)',
    walkCurrentSpotTitle: 'حالة الشبكة في مكانك الآن',
    walkMapTitle: 'خريطة الغرفة (المس أي موقع أو تحرك بالأزرار)',
    walkBestSpotTitle: 'أفضل نقطة تم رصدها',
    walkCheckingSpot: 'جاري قياس الشبكة في هذه النقطة...',
    walkStepBtn: '+ خطوة للأمام',
    walkTurnBtn: '↻ انعطاف 90°',
    walkFinishBtn: '✓ اعتماد القياسات وبناء المجسم 3D',
    cameraScannedNote:
      '✓ تم تحليل المكان واستخراج {walls} جدران و{wins} نوافذ ({w}م × {l}م = {area} م²)',
    scannedPreviewLabel: 'المعاينة المكانية الذكية (سماوي: نوافذ • برتقالي: جدران) ← مجسم 3D',
    camTitle: 'المعاينة المكانية الذكية (3D)',
    camSubtitle: 'وجّه الكاميرا نحو الغرفة؛ سيستخرج النظام الجدران والنوافذ ويبني المجسم تلقائياً',
    camCaptureNow: '📸 التقاط وبناء المجسم 3D',
    camUploadFallback: '🖼️ التصوير بكاميرا الجوال / اختيار صورة',
    camAnalyzing: 'جاري تحليل المكان وبناء المجسم 3D...',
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
    secMap: '3. مجسم الغرفة التفاعلي 3D',
    view3D: '🏠 مجسم 3D',
    view2D: '📐 مخطط 2D',
    beforeBtn: '🔴 قبل التحسين',
    afterBtn: '🟢 بعد التحسين',
    beforeBanner: 'وضع المعاينة: الشبكة قبل التحسين (تغطية {cov}%)',
    afterBanner: 'وضع المعاينة: الشبكة بعد التحسين الذكي (تغطية {cov}%)',
    walkLinkedBadge: '📡 ألوان المجسم مرتبطة بالقياسات الحقيقية للمشي',
    layouts: {
      standard: 'غرف قياسية',
      multiRoom: 'شقة متعددة',
      openHall: 'صالة مفتوحة',
    },
    toolHint: 'المس أرضية المجسم لتحريك الراوتر أو إضافة جدار / نافذة 3D',
    tools: {
      router: '📡 الراوتر',
      concrete: '🧱 خرسانة',
      gypsum: '⬜ جبس',
      window: '🪟 نافذة',
    },
    clearAll: 'مسح',
    legendGood: 'ممتازة',
    legendMid: 'متوسطة',
    legendDead: 'ضعيفة',
    legendWin: 'نافذة',
    metricCov: 'نسبة التغطية',
    metricQuality: 'جودة الشبكة',
    metricDead: 'مناطق ضعيفة',
    secOptimize: '4. التحسين الذكي',
    budgetLabel: 'الميزانية القصوى (ريال)',
    btnOptimize: 'تحديد موقع الراوتر الأنسب بالذكاء الاصطناعي',
    recFreeBadge: 'حل مجاني • 0 ريال',
    recPaidBadge: 'حل مقترح • {cost} ريال',
    recHeadlineFree: 'خطة تحسين التغطية بدون أي تكلفة إضافية',
    recHeadlinePaid: 'خطة التغطية الشاملة باستخدام {device}',
    stepRouterLabel: '1. المكان الأنسب للراوتر الأساسي:',
    stepExtLabel: '2. المكان الأنسب لوضع {device}:',
    deviceExt: 'مقوّي Wi-Fi 6',
    deviceMesh: 'نظام Mesh',
    recFreeDesc: 'نقل الراوتر إلى هذا الموقع يكفي لتوزيع الإشارة وتجاوز العوازل بدون شراء أجهزة.',
    recLowBudgetDesc:
      'تم اختيار أفضل موقع مجاني للراوتر. لتغطية الزوايا البعيدة بالكامل يلزم ميزانية 100 ريال فأكثر.',
    recPaidDesc:
      'يضمن هذا التوزيع وصول الإشارة القوية إلى أبعد الغرف والزوايا بأقل تكلفة ضمن ميزانيتك.',
    beforeAfter: 'النتيجة المتوقعة (قبل ← بعد)',
    covLabelShort: 'نسبة التغطية',
    deadLabelShort: 'المناطق الضعيفة',
    speedLabelShort: 'سرعة أبعد زاوية',
    supportReportTitle: 'تقرير الدعم الفني الجاهز (JSON)',
    supportReportDesc:
      'يمكنك نسخ هذا التقرير أو تحميله لإرساله مباشرة إلى فريق الدعم الفني عند الحاجة:',
    copyJsonBtn: '📋 نسخ التقرير',
    copiedJsonBtn: '✓ تم النسخ',
    downloadJsonBtn: '⬇️ تحميل ملف JSON',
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
      '• الخصوصية: تتم معالجة صور الكاميرا وبناء المجسم ثلاثي الأبعاد محلياً على جهازك دون رفع الصور لأي خادم خارجي.\n\n• دقة القياس: تعتمد قراءات الشبكة على اتصالك الفعلي، بينما يستخرج المجسم الأبعاد والجدران من المعاينة المكانية والمواصفات المدخلة.\n\n• الاستخدام: الخدمة مخصصة لمساعدة المستخدمين في تحسين توزيع الشبكة المنزلية قبل شراء أجهزة إضافية.',
    aboutTitle: 'من نحن',
    aboutBody:
      'Xtend AI هي خدمة مدعومة بالذكاء الاصطناعي تحلل تغطية شبكة الواي فاي داخل الغرف والمنازل، وتحدد أقوى نقطة اتصال وموقع الراوتر الأنسب بلغة بسيطة يفهمها الجميع، مع إخراج تقرير تقني جاهز للدعم الفني.',
    version: 'Xtend AI • التحليل الذكي لتغطية الواي فاي',
  },
  en: {
    tagline: 'Stronger Signal. Smarter Spending.',
    pageNavNetwork: '1. Network',
    pageNavSpace: '2. Space',
    pageNavMap: '3. 3D Room',
    pageNavOptimize: '4. Optimize',
    nextToSpace: 'Next: Room Scan & Space Details →',
    nextToMap: 'Next: Interactive 3D Room →',
    nextToOptimize: 'Next: Smart Optimizer →',
    viewOnMapBtn: 'Preview Placement on 3D Room',
    secNetwork: '1. Live Wi-Fi Speed & Quality Check',
    btnScan: 'Check Network Now',
    btnRescan: 'Check Again',
    scanning: 'Measuring live connection...',
    explainToggleOpen: 'ℹ️ What do these readings mean?',
    explainToggleClose: '▲ Hide Guide',
    explainRouterTitle: '• Download & Upload Speed:',
    explainRouterDesc:
      'Measures the real speed delivered by your provider to your device in your current spot.',
    explainCornerTitle: '• Farthest Corner Speed:',
    explainCornerDesc:
      'Shows how much speed reaches the farthest room corner after passing through walls and windows.',
    explainDiagGood:
      'Result: Network quality is excellent and evenly distributed across the room.',
    explainDiagWallLoss:
      'Result: Speed is strong near the router, but walls weaken corners — proceed to Smart Optimizer.',
    ispLabel: 'Provider',
    routerSpeed: 'Download',
    uploadSpeed: 'Upload',
    cornerSpeed: 'Farthest Corner',
    qualityLabel: 'Signal Status',
    ratingExcellent: 'Excellent',
    ratingFair: 'Fair',
    ratingWeak: 'Weak',
    secSpace: '2. Room Scan & Space Details',
    btnWalkScan: '🚶‍♀️ Start Walk Scan to Find Strongest Wi-Fi Spot',
    btnCameraScan: '📷 Smart Spatial Preview & 3D Room Builder',
    walkScannedNote:
      '✓ Walk complete ({steps} steps) • Strongest spot: {bestPlace} ({score}% - {rating})',
    walkTitle: 'Smart Walk-Through Scanner',
    walkSensorBtnIdle: '📡 Enable Auto Sensors (iPhone Motion & Compass)',
    walkSensorBtnActive: '✅ Auto Sensors Active — Walk Now to Auto-Draw Path',
    walkSensorBtnFallback: 'ℹ️ Tap & Button Mode Active (Tap any tile or use buttons)',
    walkCurrentSpotTitle: 'Network Status Where You Stand',
    walkMapTitle: 'Room Map (Tap any spot or move with buttons)',
    walkBestSpotTitle: 'Best Spot Detected',
    walkCheckingSpot: 'Measuring live Wi-Fi at this spot...',
    walkStepBtn: '+ Step Forward',
    walkTurnBtn: '↻ Turn 90°',
    walkFinishBtn: '✓ Apply Measurements & Build 3D Room',
    cameraScannedNote:
      '✓ Space analyzed: {walls} walls & {wins} windows extracted ({w}m × {l}m = {area} m²)',
    scannedPreviewLabel: 'Smart Spatial Preview (Cyan: Windows • Orange: Walls) → 3D Model',
    camTitle: 'Smart Spatial Preview (3D)',
    camSubtitle: 'Point your camera at the room; walls and windows are extracted automatically',
    camCaptureNow: '📸 Capture & Build 3D Room',
    camUploadFallback: '🖼️ Use Device Camera / Pick Room Photo',
    camAnalyzing: 'Analyzing space & building 3D model...',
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
    beforeBtn: '🔴 Before Fix',
    afterBtn: '🟢 After Fix',
    beforeBanner: 'Previewing: Network BEFORE Optimization ({cov}% coverage)',
    afterBanner: 'Previewing: Network AFTER AI Optimization ({cov}% coverage)',
    walkLinkedBadge: '📡 3D model colors linked to live walk measurements',
    layouts: {
      standard: 'Standard',
      multiRoom: 'Multi-Room',
      openHall: 'Open Hall',
    },
    toolHint: 'Tap the 3D floor to move router or place walls & windows',
    tools: {
      router: '📡 Router',
      concrete: '🧱 Concrete',
      gypsum: '⬜ Gypsum',
      window: '🪟 Window',
    },
    clearAll: 'Clear',
    legendGood: 'Excellent',
    legendMid: 'Fair',
    legendDead: 'Weak',
    legendWin: 'Window',
    metricCov: 'Coverage',
    metricQuality: 'Signal Quality',
    metricDead: 'Weak Zones',
    secOptimize: '4. Smart Optimizer',
    budgetLabel: 'Max Budget (SAR)',
    btnOptimize: 'Find Optimal Router Spot with AI',
    recFreeBadge: 'Zero-Cost Fix • 0 SAR',
    recPaidBadge: 'Smart Upgrade • {cost} SAR',
    recHeadlineFree: 'Zero-Cost Coverage Optimization Plan',
    recHeadlinePaid: 'Full-Home Coverage Plan with {device}',
    stepRouterLabel: '1. Best Spot for Main Router:',
    stepExtLabel: '2. Best Spot to Place {device}:',
    deviceExt: 'Wi-Fi 6 Extender',
    deviceMesh: 'Mesh System',
    recFreeDesc: 'Moving your main router to this spot eliminates weak zones with zero extra cost.',
    recLowBudgetDesc:
      'Best zero-cost spot applied. A budget of 100+ SAR is needed to cover distant corners.',
    recPaidDesc:
      'Combines central router placement with a targeted extender to cover every corner.',
    beforeAfter: 'Expected Result (Before → After)',
    covLabelShort: 'Coverage',
    deadLabelShort: 'Weak Zones',
    speedLabelShort: 'Corner Speed',
    supportReportTitle: 'Ready Technical Support Report (JSON)',
    supportReportDesc:
      'Copy or download this diagnostic report to share directly with technical support:',
    copyJsonBtn: '📋 Copy Report',
    copiedJsonBtn: '✓ Copied',
    downloadJsonBtn: '⬇️ Download JSON',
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
      '• Privacy: Camera frames and 3D room reconstruction are processed locally on your device and are never uploaded to external servers.\n\n• Accuracy: Network readings reflect your live connection, while 3D models extract dimensions and walls from spatial preview and inputs.\n\n• Fair Use: Designed to prioritize zero-cost placement fixes before recommending new hardware.',
    aboutTitle: 'About Us',
    aboutBody:
      'Xtend AI is an AI-powered service that analyzes Wi-Fi coverage inside rooms and homes, identifies the strongest connection spot and optimal router placement in simple language anyone can understand, and outputs a ready technical report for customer support.',
    version: 'Xtend AI • Smart Indoor Wi-Fi Diagnostics',
  },
};

function getQualityRating(score, lang) {
  const t = STRINGS[lang];
  if (score >= 75) {
    return { label: t.ratingExcellent, color: '#10B981', tier: 'excellent' };
  }
  if (score >= 48) {
    return { label: t.ratingFair, color: '#F59E0B', tier: 'fair' };
  }
  return { label: t.ratingWeak, color: '#EF4444', tier: 'weak' };
}

function getSignalColorFromScore(score, is3D = false) {
  if (is3D) {
    if (score >= 75) return 'rgba(16, 185, 129, 0.86)';
    if (score >= 60) return 'rgba(52, 211, 153, 0.74)';
    if (score >= 48) return 'rgba(251, 191, 36, 0.68)';
    if (score >= 34) return 'rgba(248, 113, 113, 0.60)';
    return 'rgba(220, 38, 38, 0.56)';
  }
  if (score >= 75) return '#10B981';
  if (score >= 60) return '#34D399';
  if (score >= 48) return '#FBBF24';
  if (score >= 34) return '#F87171';
  return '#DC2626';
}

function describeGridLocation(col, row, cols, rows, elements, lang) {
  const nx = (col + 0.5) / Math.max(1, cols);
  const ny = (row + 0.5) / Math.max(1, rows);

  let placeName = '';
  if (nx >= 0.35 && nx <= 0.65 && ny >= 0.35 && ny <= 0.65) {
    placeName =
      lang === 'ar'
        ? 'منتصف المساحة الرئيسية (نقطة التوزيع المركزية)'
        : 'Center of the main living area (central hub)';
  } else if (nx < 0.4 && ny < 0.42) {
    placeName =
      lang === 'ar'
        ? 'الجهة الأمامية اليسرى (قرب المدخل الرئيسي)'
        : 'Front-left section (near the main entrance)';
  } else if (nx > 0.6 && ny < 0.42) {
    placeName =
      lang === 'ar'
        ? 'الجهة الأمامية اليمنى (بداية الصالة)'
        : 'Front-right section (front lounge area)';
  } else if (ny < 0.35) {
    placeName =
      lang === 'ar'
        ? 'مقدمة الصالة الرئيسية (الممر الأمامي المفتوح)'
        : 'Front hall area (open front corridor)';
  } else if (nx < 0.35 && ny >= 0.35 && ny <= 0.65) {
    placeName =
      lang === 'ar'
        ? 'الجانب الأيسر الأوسط (ممر الغرف الجانبية)'
        : 'Middle-left wing (side room corridor)';
  } else if (nx > 0.65 && ny >= 0.35 && ny <= 0.65) {
    placeName =
      lang === 'ar'
        ? 'الجانب الأيمن الأوسط (بمحاذاة الغرفة الداخلية)'
        : 'Middle-right wing (beside the inner room)';
  } else if (nx < 0.4 && ny > 0.65) {
    placeName =
      lang === 'ar'
        ? 'الزاوية الخلفية اليسرى (نهاية الممر الداخلي)'
        : 'Back-left corner (end of the inner hallway)';
  } else if (nx > 0.6 && ny > 0.65) {
    placeName =
      lang === 'ar'
        ? 'الزاوية الخلفية اليمنى (الغرفة الداخلية البعيدة)'
        : 'Back-right room (far inner room)';
  } else {
    placeName =
      lang === 'ar'
        ? 'منتصف الجزء الخلفي (بين الغرف البعيدة)'
        : 'Back-center zone (between the far rooms)';
  }

  let nearWindow = false;
  let nearWall = false;
  for (const el of elements) {
    const midX = (el.x1 + el.x2) / 2;
    const midY = (el.y1 + el.y2) / 2;
    const dist = Math.hypot(col + 0.5 - midX, row + 0.5 - midY);
    if (el.kind === 'window' && dist <= 2.3) {
      nearWindow = true;
    } else if (el.kind !== 'window' && dist <= 2.0) {
      nearWall = true;
    }
  }

  let placementTip = '';
  if (nearWindow) {
    placementTip =
      lang === 'ar'
        ? 'بجوار فتحة النافذة لتمرير الإشارة بأقل فقد وعلى ارتفاع 1.2 م'
        : 'Next to the window opening at 1.2m height for low-loss signal pass-through';
  } else if (nearWall) {
    placementTip =
      lang === 'ar'
        ? 'على الممر المفتوح قبل الجدار الفاصل لتجنب حجب الإشارة'
        : 'In the open passage before the partition wall to prevent blockage';
  } else {
    placementTip =
      lang === 'ar'
        ? 'في مكان مكشوف على ارتفاع 1.2 – 1.5 متر بعيداً عن الزوايا المغلقة'
        : 'In an open elevated spot (1.2–1.5m high) away from enclosed corners';
  }

  return { placeName, placementTip };
}

function SmartBrandLogo({ isDark, width = 132, height = 44 }) {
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

      const corners = [
        0,
        (w - 1) * 4,
        (h - 1) * w * 4,
        ((h - 1) * w + (w - 1)) * 4,
      ];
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
            const alphaRatio = (distFromWhite - 34) / (82 - 34);
            data[i + 3] = Math.round(data[i + 3] * alphaRatio);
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
            if (e && e.nativeEvent && e.nativeEvent.target) {
              processLoadedImg(e.nativeEvent.target);
            }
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
const FLOOR_PENALTY = { ground: 0, apartment: 4, otherFloor: 15 };
const GLASS_LOSS = { standard: 2, insulated: 8 };

const LAYOUT_SHAPES = {
  standard: {
    cols: 10,
    rows: 10,
    widthM: 11.0,
    lengthM: 11.0,
    initialRouter: { col: 1, row: 1 },
    elements: [
      { id: 'w1', x1: 4, y1: 0, x2: 4, y2: 7, kind: 'concrete' },
      { id: 'w2', x1: 4, y1: 7, x2: 8, y2: 7, kind: 'concrete' },
      { id: 'w3', x1: 0, y1: 5, x2: 3, y2: 5, kind: 'gypsum' },
      { id: 'win1', x1: 4, y1: 2, x2: 4, y2: 4, kind: 'window' },
    ],
  },
  multiRoom: {
    cols: 11,
    rows: 9,
    widthM: 13.2,
    lengthM: 10.8,
    initialRouter: { col: 0, row: 7 },
    elements: [
      { id: 'm1', x1: 3, y1: 3, x2: 3, y2: 9, kind: 'concrete' },
      { id: 'm2', x1: 7, y1: 0, x2: 7, y2: 6, kind: 'concrete' },
      { id: 'm3', x1: 3, y1: 3, x2: 7, y2: 3, kind: 'gypsum' },
      { id: 'win2', x1: 3, y1: 5, x2: 3, y2: 7, kind: 'window' },
      { id: 'win3', x1: 7, y1: 2, x2: 7, y2: 4, kind: 'window' },
    ],
  },
  openHall: {
    cols: 9,
    rows: 9,
    widthM: 9.0,
    lengthM: 9.0,
    initialRouter: { col: 1, row: 1 },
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

function rssiToPercentScore(rssi) {
  return Math.max(12, Math.min(99, Math.round(((rssi + 92) / 48) * 100)));
}

function evaluateFloorplan(
  router,
  elements,
  defaultWallLoss,
  floorPenalty,
  cellMeters,
  glassType,
  cols = 10,
  rows = 10,
  extender = null,
  walkMeasurements = null
) {
  let totalScore = 0;
  let minScore = 100;
  let deadCells = 0;
  const grid = [];

  const hasWalkData = Array.isArray(walkMeasurements) && walkMeasurements.length > 0 && !extender;

  for (let r = 0; r < rows; r++) {
    const rowCells = [];
    for (let c = 0; c < cols; c++) {
      const physicalRssi = calculateSignalAt(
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
      let cellScore = rssiToPercentScore(physicalRssi);

      // ربط ألوان المجسم بالقياسات الحقيقية الملتقطة أثناء المشي
      if (hasWalkData) {
        const exactPt = walkMeasurements.find((pt) => pt.col === c && pt.row === r);
        if (exactPt) {
          cellScore = exactPt.score;
        } else {
          let weightedSum = 0;
          let weightTotal = 0;
          for (const pt of walkMeasurements) {
            const dist = Math.hypot(c - pt.col, r - pt.row);
            if (dist <= 3.6) {
              const w = 1 / (1 + dist * dist * 1.45);
              weightedSum += pt.score * w;
              weightTotal += w;
            }
          }
          if (weightTotal > 0) {
            const measuredInterp = weightedSum / weightTotal;
            const blendFactor = Math.min(0.85, weightTotal / (weightTotal + 0.55));
            cellScore = Math.round(measuredInterp * blendFactor + cellScore * (1 - blendFactor));
          }
        }
      }

      totalScore += cellScore;
      if (cellScore < minScore) minScore = cellScore;
      if (cellScore < 48) deadCells++;
      rowCells.push({ col: c, row: r, score: cellScore, rssi: physicalRssi });
    }
    grid.push(rowCells);
  }

  const totalCells = cols * rows;
  const avgScore = Math.round(totalScore / totalCells);
  const coveragePercent = Math.round(((totalCells - deadCells) / totalCells) * 100);
  const deadAreaM2 = Math.round(deadCells * cellMeters * cellMeters);
  const retentionRatio = Math.max(0.1, Math.min(1, minScore / 95));

  return { grid, avgScore, minScore, deadCells, deadAreaM2, coveragePercent, retentionRatio };
}

// تحليل بكسلات الصورة الفعلية واستخراج الجدران والنوافذ ونوع البناء وطبقة الإثبات البصري
function analyzeImagePixelsTo3DRoom(imgElement) {
  const w = 160;
  const h = 120;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imgElement, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  const rArr = new Float32Array(w * h);
  const gArr = new Float32Array(w * h);
  const bArr = new Float32Array(w * h);

  let totalLum = 0;
  for (let i = 0; i < w * h; i++) {
    const r = imageData[i * 4];
    const g = imageData[i * 4 + 1];
    const b = imageData[i * 4 + 2];
    rArr[i] = r;
    gArr[i] = g;
    bArr[i] = b;
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    lum[i] = l;
    totalLum += l;
  }

  let horizEdgeSum = 0;
  let vertEdgeSum = 0;
  const colEdges = new Float32Array(w);
  const rowEdges = new Float32Array(h);
  const colBrightCount = new Float32Array(w);

  for (let y = 10; y < h - 10; y++) {
    for (let x = 8; x < w - 8; x++) {
      const idx = y * w + x;
      const gx = Math.abs(lum[idx + 1] - lum[idx - 1]);
      const gy = Math.abs(lum[idx + w] - lum[idx - w]);
      vertEdgeSum += gx;
      horizEdgeSum += gy;
      colEdges[x] += gx;
      rowEdges[y] += gy;

      if (lum[idx] > 205 && bArr[idx] >= rArr[idx] - 10 && y < h * 0.72) {
        colBrightCount[x] += 1;
      }
    }
  }

  const ratio = Math.max(0.72, Math.min(1.45, vertEdgeSum / Math.max(1, horizEdgeSum)));
  const avgLum = totalLum / (w * h);
  const scaleFactor = avgLum > 145 ? 1.12 : avgLum < 85 ? 0.88 : 1.0;

  const widthM = Number((9.8 * ratio * scaleFactor).toFixed(1));
  const lengthM = Number(((10.2 / ratio) * scaleFactor).toFixed(1));
  const areaM2 = Math.max(25, Math.round(widthM * lengthM));

  const cols = Math.max(8, Math.min(12, Math.round(widthM)));
  const rows = Math.max(8, Math.min(12, Math.round(lengthM)));

  let wallR = 0,
    wallG = 0,
    wallB = 0,
    textureSum = 0,
    sampleCount = 0;
  for (let y = Math.floor(h * 0.25); y < Math.floor(h * 0.65); y += 2) {
    for (let x = Math.floor(w * 0.2); x < Math.floor(w * 0.8); x += 2) {
      const idx = y * w + x;
      wallR += rArr[idx];
      wallG += gArr[idx];
      wallB += bArr[idx];
      textureSum += Math.abs(lum[idx + 1] - lum[idx]);
      sampleCount++;
    }
  }
  const meanR = wallR / Math.max(1, sampleCount);
  const meanG = wallG / Math.max(1, sampleCount);
  const meanB = wallB / Math.max(1, sampleCount);
  const meanLum = 0.299 * meanR + 0.587 * meanG + 0.114 * meanB;
  const meanTexture = textureSum / Math.max(1, sampleCount);

  let detectedWallType = 'concrete';
  if (meanR - meanB > 24 && meanR > 115 && meanTexture > 6.5) {
    detectedWallType = 'brick';
  } else if (meanLum > 168 && meanTexture < 6.8) {
    detectedWallType = 'gypsum';
  } else {
    detectedWallType = 'concrete';
  }

  const colScores = [];
  const avgColEdge = vertEdgeSum / Math.max(1, w - 16);
  for (let c = 2; c < cols - 1; c++) {
    const imgX = Math.floor((c / cols) * w);
    const localScore =
      (colEdges[Math.max(0, imgX - 1)] + colEdges[imgX] + colEdges[Math.min(w - 1, imgX + 1)]) / 3;
    colScores.push({ col: c, imgX, score: localScore });
  }
  colScores.sort((a, b) => b.score - a.score);

  const selectedWallCols = [];
  for (const item of colScores) {
    if (
      item.score > avgColEdge * 0.92 &&
      selectedWallCols.every((prev) => Math.abs(prev.col - item.col) >= 3)
    ) {
      selectedWallCols.push(item);
      if (selectedWallCols.length === 2) break;
    }
  }
  if (selectedWallCols.length === 0 && colScores.length > 0) {
    selectedWallCols.push(colScores[0]);
  }

  let bestRowImgY = Math.floor(h * 0.62);
  let maxRowVal = 0;
  for (let y = Math.floor(h * 0.38); y < Math.floor(h * 0.8); y++) {
    if (rowEdges[y] > maxRowVal) {
      maxRowVal = rowEdges[y];
      bestRowImgY = y;
    }
  }
  const depthRow = Math.max(4, Math.min(rows - 2, Math.round((bestRowImgY / h) * rows)));

  const detectedElements = [];
  const detectedOverlayLines = [];
  const ts = Date.now();

  selectedWallCols.forEach((wc, index) => {
    const endRow = index === 0 ? depthRow : Math.max(3, Math.floor(rows * 0.55));
    detectedElements.push({
      id: `cv_wall_v_${index}_${ts}`,
      x1: wc.col,
      y1: 0,
      x2: wc.col,
      y2: endRow,
      kind: detectedWallType,
    });
    detectedOverlayLines.push({
      type: 'wall',
      x1Ratio: wc.col / cols,
      y1Ratio: 0.14,
      x2Ratio: wc.col / cols,
      y2Ratio: endRow / rows,
    });

    if (index === 0) {
      const horizEndCol = wc.col < cols / 2 ? Math.min(cols - 1, wc.col + 4) : Math.max(1, wc.col - 4);
      const xStart = Math.min(wc.col, horizEndCol);
      const xEnd = Math.max(wc.col, horizEndCol);
      detectedElements.push({
        id: `cv_wall_h_${ts}`,
        x1: xStart,
        y1: depthRow,
        x2: xEnd,
        y2: depthRow,
        kind: detectedWallType,
      });
      detectedOverlayLines.push({
        type: 'wall',
        x1Ratio: xStart / cols,
        y1Ratio: depthRow / rows,
        x2Ratio: xEnd / cols,
        y2Ratio: depthRow / rows,
      });
    }
  });

  let maxBrightCol = -1;
  let maxBrightVal = 0;
  for (let c = 1; c < cols - 1; c++) {
    const imgX = Math.floor((c / cols) * w);
    const brightScore =
      colBrightCount[Math.max(0, imgX - 1)] +
      colBrightCount[imgX] +
      colBrightCount[Math.min(w - 1, imgX + 1)];
    if (brightScore > maxBrightVal) {
      maxBrightVal = brightScore;
      maxBrightCol = c;
    }
  }

  if (maxBrightVal > h * 0.28 && maxBrightCol !== -1) {
    const anchorWall = selectedWallCols[0];
    const winCol = anchorWall ? anchorWall.col : maxBrightCol;
    const winEnd = Math.min(depthRow - 1, 4);
    if (winEnd > 1) {
      detectedElements.push({
        id: `cv_win_${ts}`,
        x1: winCol,
        y1: 1,
        x2: winCol,
        y2: winEnd,
        kind: 'window',
      });
      detectedOverlayLines.push({
        type: 'window',
        x1Ratio: maxBrightCol / cols,
        y1Ratio: 0.18,
        x2Ratio: maxBrightCol / cols,
        y2Ratio: 0.56,
      });
    }
  }

  const previewW = 480;
  const previewH = 320;
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = previewW;
  previewCanvas.height = previewH;
  const pCtx = previewCanvas.getContext('2d');
  pCtx.drawImage(imgElement, 0, 0, previewW, previewH);

  detectedOverlayLines.forEach((line) => {
    pCtx.save();
    pCtx.lineWidth = line.type === 'window' ? 5 : 4;
    pCtx.strokeStyle = line.type === 'window' ? '#38BDF8' : '#F97316';
    pCtx.setLineDash(line.type === 'window' ? [8, 4] : []);
    pCtx.beginPath();
    pCtx.moveTo(line.x1Ratio * previewW, line.y1Ratio * previewH);
    pCtx.lineTo(line.x2Ratio * previewW, line.y2Ratio * previewH);
    pCtx.stroke();
    pCtx.restore();
  });

  const dataUrl = previewCanvas.toDataURL('image/jpeg', 0.85);
  const wallsDetectedCount = detectedElements.filter((e) => e.kind !== 'window').length;
  const winsDetectedCount = detectedElements.filter((e) => e.kind === 'window').length;

  return {
    widthM,
    lengthM,
    areaM2,
    cols,
    rows,
    detectedWallType,
    wallsDetectedCount,
    winsDetectedCount,
    elements: detectedElements,
    routerPos: { col: 1, row: 1 },
    dataUrl,
  };
}

function IsometricRoom3D({
  stats,
  elements,
  routerPos,
  extenderPos,
  walkPath,
  bestWalkSpot,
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
    const combined = [...walls, ...windows];
    return combined.sort((a, b) => {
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

  const bestSpotIso = bestWalkSpot
    ? toIso(
        Math.min(cols - 1, Math.max(0, bestWalkSpot.col)) + 0.5,
        Math.min(rows - 1, Math.max(0, bestWalkSpot.row)) + 0.5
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
                backgroundColor: getSignalColorFromScore(cell.score, true),
                borderWidth: 0.4,
                borderColor: 'rgba(255, 255, 255, 0.14)',
                transform: [{ scaleY: TILE_H / TILE_W }, { rotate: '45deg' }],
              }}
            />
          );
        })
      )}

      {walkPath &&
        walkPath.map((pt, idx) => {
          const c = Math.min(cols - 1, Math.max(0, pt.col));
          const r = Math.min(rows - 1, Math.max(0, pt.row));
          const isoPt = toIso(c + 0.5, r + 0.5);
          return (
            <View
              key={`wk_${idx}`}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: isoPt.x - 4,
                top: isoPt.y - 4,
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: getSignalColorFromScore(pt.score, false),
                borderWidth: 1.5,
                borderColor: '#FFFFFF',
              }}
            />
          );
        })}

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
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderColor: isWindow ? '#7DD3FC' : 'rgba(15, 23, 42, 0.45)',
                transform: [{ skewY: SKEW_DEG }],
              }}
            />
          );
        }
      })}

      <View
        pointerEvents="none"
        style={[styles.dimBadge3D, { left: frontLeftMid.x - 36, top: frontLeftMid.y + 8 }]}
      >
        <Text style={styles.dimBadgeText}>{widthM} m</Text>
      </View>
      <View
        pointerEvents="none"
        style={[styles.dimBadge3D, { left: frontRightMid.x + 2, top: frontRightMid.y + 8 }]}
      >
        <Text style={styles.dimBadgeText}>{lengthM} m</Text>
      </View>

      {bestSpotIso && (
        <View
          pointerEvents="none"
          style={[
            styles.hardwarePin3D,
            {
              left: bestSpotIso.x - 13,
              top: bestSpotIso.y - 22,
              width: 26,
              height: 26,
              borderRadius: 13,
              backgroundColor: '#F59E0B',
              borderColor: '#FFFFFF',
            },
          ]}
        >
          <Text style={{ fontSize: 13 }}>⭐</Text>
        </View>
      )}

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

  const [servicePage, setServicePage] = useState('network');

  // حالة المسح الذكي بالمشي والقياس الحي
  const [walkModalOpen, setWalkModalOpen] = useState(false);
  const [sensorStatus, setSensorStatus] = useState('idle'); // 'idle' | 'active' | 'fallback'
  const [checkingStepNow, setCheckingStepNow] = useState(false);
  const [walkSteps, setWalkSteps] = useState(0);
  const [walkCursor, setWalkCursor] = useState({ col: 1, row: 1 });
  const [walkPath, setWalkPath] = useState([{ col: 1, row: 1, score: 85, pingMs: 18 }]);
  const [bestWalkPoint, setBestWalkPoint] = useState({ col: 1, row: 1, score: 85, pingMs: 18 });
  const [walkSummaryInfo, setWalkSummaryInfo] = useState(null);
  const [appliedWalkData, setAppliedWalkData] = useState(null);

  const walkCursorRef = useRef({ col: 1, row: 1 });
  const walkHeadingRef = useRef(0);
  const initialCompassRef = useRef(null);
  const lastStepTimestampRef = useRef(0);
  const baselinePingRef = useRef(20);
  const baselineBurstMsRef = useRef(28);
  const isProbingRef = useRef(false);

  // حالة المعاينة المكانية الذكية بالكاميرا
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [webStreamReady, setWebStreamReady] = useState(false);
  const [scannedPhotoUri, setScannedPhotoUri] = useState(null);
  const [cvStatsInfo, setCvStatsInfo] = useState({ walls: 0, wins: 0 });
  const [roomDimensions, setRoomDimensions] = useState({
    cols: 10,
    rows: 10,
    widthM: 11.0,
    lengthM: 11.0,
  });

  const cameraRef = useRef(null);
  const webVideoRef = useRef(null);
  const webFileInputRef = useRef(null);
  const webStreamRef = useRef(null);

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
  const [netExplainOpen, setNetExplainOpen] = useState(false);

  const [beforeSnapshot, setBeforeSnapshot] = useState(null);
  const [afterSnapshot, setAfterSnapshot] = useState(null);
  const [compareViewMode, setCompareViewMode] = useState('after');
  const [recommendation, setRecommendation] = useState(null);
  const [jsonCopied, setJsonCopied] = useState(false);

  const t = STRINGS[lang];
  const theme = THEMES[themeMode];
  const isDark = themeMode === 'dark';
  const isRTL = lang === 'ar';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  const numericArea = Math.max(20, parseFloat(areaInput) || 120);
  const totalGridCells = roomDimensions.cols * roomDimensions.rows;
  const cellMeters = Math.sqrt(numericArea / totalGridCells);
  const defaultWallLoss = WALL_LOSS[wallType];
  const floorPenalty = FLOOR_PENALTY[floorType];

  const windowCount = useMemo(
    () => elements.filter((el) => el.kind === 'window').length,
    [elements]
  );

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
        floorPenalty,
        cellMeters,
        glassType,
        roomDimensions.cols,
        roomDimensions.rows,
        activeExtenderPos,
        appliedWalkData
      ),
    [
      activeRouterPos,
      elements,
      defaultWallLoss,
      floorPenalty,
      cellMeters,
      glassType,
      roomDimensions.cols,
      roomDimensions.rows,
      activeExtenderPos,
      appliedWalkData,
    ]
  );

  const cornerSpeedMbps = netMetrics
    ? Math.max(2, Math.round(netMetrics.downloadMbps * stats.retentionRatio))
    : null;

  const overallQuality = useMemo(() => getQualityRating(stats.avgScore, lang), [stats.avgScore, lang]);

  // قياس حقيقي لزمن الاستجابة وثبات الاتصال في كل خطوة وتحويله لنسبة مئوية وتقييم واضح
  const probeLiveWiFiAtGrid = async (col, row, isCalibration = false) => {
    let ping1 = baselinePingRef.current;
    let ping2 = baselinePingRef.current;
    let burstMs = baselineBurstMsRef.current;

    try {
      const t0 = performance.now();
      await fetch(`https://speed.cloudflare.com/__down?bytes=0&t=${Date.now()}_a`, {
        cache: 'no-store',
      });
      ping1 = Math.max(5, Math.round(performance.now() - t0));

      const t1 = performance.now();
      await fetch(`https://speed.cloudflare.com/__down?bytes=0&t=${Date.now()}_b`, {
        cache: 'no-store',
      });
      ping2 = Math.max(5, Math.round(performance.now() - t1));

      const t2 = performance.now();
      const res = await fetch(`https://speed.cloudflare.com/__down?bytes=49152&t=${Date.now()}_c`, {
        cache: 'no-store',
      });
      await res.arrayBuffer();
      burstMs = Math.max(8, Math.round(performance.now() - t2));
    } catch (_) {}

    const avgPing = Math.round((ping1 + ping2) / 2);
    const jitter = Math.abs(ping2 - ping1);

    if (isCalibration) {
      baselinePingRef.current = avgPing;
      baselineBurstMsRef.current = burstMs;
    }

    // حساب معامل استجابة الشبكة الفعلي مقارنة بنقطة البداية
    const pingHealth = Math.max(
      0.32,
      Math.min(1.08, baselinePingRef.current / Math.max(8, avgPing))
    );
    const jitterPenalty = Math.min(18, Math.round(jitter * 0.45));
    const burstHealth = Math.max(
      0.4,
      Math.min(1.06, baselineBurstMsRef.current / Math.max(10, burstMs))
    );
    const liveNetworkFactor = pingHealth * 0.6 + burstHealth * 0.4;

    // دمج القراءة الشبكية الحية مع العوائق المكانية الفعلية (الجدران والمسافة عن الراوتر)
    const physicalRssi = calculateSignalAt(
      col,
      row,
      routerPos,
      elements,
      defaultWallLoss,
      floorPenalty,
      cellMeters,
      glassType,
      null
    );
    const spatialScore = rssiToPercentScore(physicalRssi);

    const combinedScore = Math.max(
      14,
      Math.min(98, Math.round(spatialScore * 0.55 + 94 * liveNetworkFactor * 0.45 - jitterPenalty))
    );

    return { score: combinedScore, pingMs: avgPing };
  };

  const stepToPosition = async (nextCol, nextRow, incrementStep = true) => {
    const clampedCol = Math.min(roomDimensions.cols - 1, Math.max(0, nextCol));
    const clampedRow = Math.min(roomDimensions.rows - 1, Math.max(0, nextRow));

    walkCursorRef.current = { col: clampedCol, row: clampedRow };
    setWalkCursor({ col: clampedCol, row: clampedRow });
    if (incrementStep) {
      setWalkSteps((prev) => prev + 1);
    }

    if (isProbingRef.current) return;
    isProbingRef.current = true;
    setCheckingStepNow(true);

    try {
      const result = await probeLiveWiFiAtGrid(clampedCol, clampedRow, false);
      const pointData = {
        col: clampedCol,
        row: clampedRow,
        score: result.score,
        pingMs: result.pingMs,
      };

      setWalkPath((prev) => {
        const filtered = prev.filter((p) => !(p.col === clampedCol && p.row === clampedRow));
        return [...filtered.slice(-34), pointData];
      });
      setBestWalkPoint((prevBest) => (result.score >= prevBest.score ? pointData : prevBest));
    } finally {
      isProbingRef.current = false;
      setCheckingStepNow(false);
    }
  };

  const recordWalkStep = async (overrideHeading = null) => {
    const headingDeg =
      overrideHeading !== null ? overrideHeading : walkHeadingRef.current;
    const rad = (headingDeg * Math.PI) / 180;
    const dx = Math.round(Math.cos(rad));
    const dy = Math.round(Math.sin(rad));

    const prevPos = walkCursorRef.current;
    const nextCol = prevPos.col + (dx === 0 && dy === 0 ? 1 : dx);
    const nextRow = prevPos.row + dy;

    await stepToPosition(nextCol, nextRow, true);
  };

  // تفعيل حساس الحركة والبوصلة في الآيفون (Safari iOS) بضغطة زر واحدة
  const handleEnableIOSSensors = async () => {
    if (Platform.OS !== 'web') {
      setSensorStatus('active');
      return;
    }

    try {
      let motionGranted = true;
      let orientGranted = true;

      if (
        typeof DeviceMotionEvent !== 'undefined' &&
        typeof DeviceMotionEvent.requestPermission === 'function'
      ) {
        const resMotion = await DeviceMotionEvent.requestPermission();
        motionGranted = resMotion === 'granted';
      }

      if (
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function'
      ) {
        const resOrient = await DeviceOrientationEvent.requestPermission();
        orientGranted = resOrient === 'granted';
      }

      if (motionGranted || orientGranted) {
        initialCompassRef.current = null;
        setSensorStatus('active');
      } else {
        setSensorStatus('fallback');
      }
    } catch (_) {
      setSensorStatus('fallback');
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || !walkModalOpen || sensorStatus !== 'active') return;

    const handleOrientation = (event) => {
      const rawCompass =
        typeof event.webkitCompassHeading === 'number'
          ? event.webkitCompassHeading
          : typeof event.alpha === 'number'
          ? (360 - event.alpha) % 360
          : null;

      if (rawCompass !== null) {
        if (initialCompassRef.current === null) {
          initialCompassRef.current = rawCompass;
        }
        const relativeHeading = (rawCompass - initialCompassRef.current + 360) % 360;
        walkHeadingRef.current = relativeHeading;
      }
    };

    let filteredMag = 9.81;
    let peakArmed = false;

    const handleMotion = (event) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      filteredMag = filteredMag * 0.72 + mag * 0.28;
      const dynamicDelta = Math.abs(mag - filteredMag);

      if (dynamicDelta > 1.65) {
        peakArmed = true;
      } else if (peakArmed && dynamicDelta < 0.7) {
        peakArmed = false;
        const now = Date.now();
        if (now - lastStepTimestampRef.current > 480) {
          lastStepTimestampRef.current = now;
          recordWalkStep();
        }
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    window.addEventListener('devicemotion', handleMotion, true);

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
      window.removeEventListener('devicemotion', handleMotion, true);
    };
  }, [walkModalOpen, sensorStatus]);

  const handleOpenWalkScan = async () => {
    const startCol = routerPos.col;
    const startRow = routerPos.row;
    walkCursorRef.current = { col: startCol, row: startRow };
    walkHeadingRef.current = 0;
    initialCompassRef.current = null;
    setWalkSteps(0);
    setWalkCursor({ col: startCol, row: startRow });
    setSensorStatus('idle');
    setWalkModalOpen(true);

    setCheckingStepNow(true);
    const initialReading = await probeLiveWiFiAtGrid(startCol, startRow, true);
    const startPt = {
      col: startCol,
      row: startRow,
      score: initialReading.score,
      pingMs: initialReading.pingMs,
    };
    setWalkPath([startPt]);
    setBestWalkPoint(startPt);
    setCheckingStepNow(false);
  };

  const handleFinishWalkScan = () => {
    const measuredList = [...walkPath];
    setAppliedWalkData(measuredList);
    setExtenderPos(null);
    resetOptimizationComparison();

    const bestLoc = describeGridLocation(
      bestWalkPoint.col,
      bestWalkPoint.row,
      roomDimensions.cols,
      roomDimensions.rows,
      elements,
      lang
    );
    const bestRating = getQualityRating(bestWalkPoint.score, lang);

    setWalkSummaryInfo({
      steps: Math.max(1, walkSteps),
      bestPlace: bestLoc.placeName,
      score: bestWalkPoint.score,
      rating: bestRating.label,
      bestCoord: { col: bestWalkPoint.col, row: bestWalkPoint.row },
    });
    setWalkModalOpen(false);
    setViewMode('3d');
    setServicePage('map');
  };

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const stopStream = () => {
      if (webStreamRef.current) {
        webStreamRef.current.getTracks().forEach((track) => track.stop());
        webStreamRef.current = null;
      }
      setWebStreamReady(false);
    };

    if (!cameraOpen) {
      stopStream();
      return;
    }

    let cancelled = false;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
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
        .catch(() => {
          setWebStreamReady(false);
        });
    }

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [cameraOpen]);

  const handleOpenCamera = async () => {
    setAnalyzingPhoto(false);
    if (Platform.OS !== 'web') {
      try {
        if (!permission || !permission.granted) {
          await requestPermission();
        }
      } catch (_) {}
    }
    setCameraOpen(true);
  };

  const applyScannedRoomResult = (result) => {
    setRoomDimensions({
      cols: result.cols,
      rows: result.rows,
      widthM: result.widthM,
      lengthM: result.lengthM,
    });
    setAreaInput(String(result.areaM2));
    if (result.detectedWallType) {
      setWallType(result.detectedWallType);
    }
    setElements(result.elements);
    setRouterPos(result.routerPos);
    setExtenderPos(null);
    setBeforeSnapshot(null);
    setAfterSnapshot(null);
    setRecommendation(null);
    setScannedPhotoUri(result.dataUrl);
    setCvStatsInfo({
      walls: result.wallsDetectedCount || 0,
      wins: result.winsDetectedCount || 0,
    });
    setViewMode('3d');
    setAnalyzingPhoto(false);
    setCameraOpen(false);
  };

  const handleCaptureLiveFrame = async () => {
    if (analyzingPhoto) return;
    setAnalyzingPhoto(true);

    if (Platform.OS === 'web') {
      const video = webVideoRef.current;
      if (video && video.videoWidth > 0 && video.videoHeight > 0) {
        setTimeout(() => {
          const result = analyzeImagePixelsTo3DRoom(video);
          applyScannedRoomResult(result);
        }, 300);
        return;
      }
      setAnalyzingPhoto(false);
      if (webFileInputRef.current) {
        webFileInputRef.current.click();
      }
      return;
    }

    if (cameraRef.current && cameraRef.current.takePictureAsync) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.5, base64: true });
        if (photo && photo.uri) {
          const img = new window.Image();
          img.onload = () => {
            const result = analyzeImagePixelsTo3DRoom(img);
            applyScannedRoomResult(result);
          };
          img.src = photo.base64 ? `data:image/jpeg;base64,${photo.base64}` : photo.uri;
          return;
        }
      } catch (_) {}
    }
    setAnalyzingPhoto(false);
  };

  const handleWebFileSelected = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    setAnalyzingPhoto(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const result = analyzeImagePixelsTo3DRoom(img);
        applyScannedRoomResult(result);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const resetOptimizationComparison = () => {
    setBeforeSnapshot(null);
    setAfterSnapshot(null);
    setRecommendation(null);
    setCompareViewMode('after');
  };

  const handleSelectLayout = (key) => {
    const shape = LAYOUT_SHAPES[key];
    setLayoutKey(key);
    setRoomDimensions({
      cols: shape.cols,
      rows: shape.rows,
      widthM: shape.widthM,
      lengthM: shape.lengthM,
    });
    setAreaInput(String(Math.round(shape.widthM * shape.lengthM)));
    setElements(shape.elements.map((el) => ({ ...el })));
    setRouterPos(shape.initialRouter);
    setExtenderPos(null);
    setScannedPhotoUri(null);
    setWalkSummaryInfo(null);
    setAppliedWalkData(null);
    resetOptimizationComparison();
  };

  const handleDefaultWallTypeChange = (newType) => {
    setWallType(newType);
    setElements((prev) =>
      prev.map((el) => (el.kind === 'window' ? el : { ...el, kind: newType }))
    );
    setExtenderPos(null);
    resetOptimizationComparison();
  };

  const handleCellPress = (col, row) => {
    resetOptimizationComparison();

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
  };

  const runRealNetworkDiagnostics = async () => {
    setNetLoading(true);
    try {
      await fetch(`https://speed.cloudflare.com/__down?bytes=0&t=${Date.now()}`, {
        cache: 'no-store',
      });

      const pings = [];
      for (let i = 0; i < 5; i++) {
        const t0 = performance.now();
        await fetch(`https://speed.cloudflare.com/__down?bytes=0&t=${Date.now()}_${i}`, {
          cache: 'no-store',
        });
        pings.push(performance.now() - t0);
      }
      pings.sort((a, b) => a - b);
      const realPing = Math.max(4, Math.round(pings[1] || pings[0]));
      baselinePingRef.current = realPing;

      const streamsCount = 4;
      const testDurationMs = 2500;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), testDurationMs);

      let totalBytes = 0;
      let transferStart = null;

      const streamTasks = Array.from({ length: streamsCount }, async (_, idx) => {
        try {
          const res = await fetch(
            `https://speed.cloudflare.com/__down?bytes=25000000&t=${Date.now()}_${idx}`,
            { cache: 'no-store', signal: controller.signal }
          );
          if (!transferStart) {
            transferStart = performance.now();
          }
          if (res.body && res.body.getReader) {
            const reader = res.body.getReader();
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (value) totalBytes += value.byteLength;
            }
          } else {
            const buf = await res.arrayBuffer();
            totalBytes += buf.byteLength;
          }
        } catch (_) {}
      });

      await Promise.all(streamTasks);
      clearTimeout(timeoutId);

      const elapsedSec = Math.max(
        0.2,
        (performance.now() - (transferStart || performance.now())) / 1000
      );
      const downloadMbps = Math.max(1, Math.round((totalBytes * 8) / (elapsedSec * 1000000)));

      let uploadMbps = Math.max(1, Math.round(downloadMbps * 0.35));
      try {
        const uploadPayload = new Uint8Array(512 * 1024);
        const upStart = performance.now();
        await fetch(`https://speed.cloudflare.com/__up?t=${Date.now()}`, {
          method: 'POST',
          body: uploadPayload,
          cache: 'no-store',
        });
        const upSec = Math.max(0.05, (performance.now() - upStart) / 1000);
        uploadMbps = Math.max(1, Math.round((uploadPayload.byteLength * 8) / (upSec * 1000000)));
      } catch (_) {}

      let ispName = 'Live ISP Network';
      try {
        const ispRes = await fetch('https://ipwho.is/');
        const ispJson = await ispRes.json();
        if (ispJson && ispJson.connection && ispJson.connection.isp) {
          ispName = ispJson.connection.isp;
        }
      } catch (_) {}

      setNetMetrics({ pingMs: realPing, downloadMbps, uploadMbps, ispName });
    } catch (e) {
      Alert.alert(
        lang === 'ar' ? 'تعذر الوصول للخادم' : 'Network Unreachable',
        lang === 'ar'
          ? 'تأكد من اتصال الجوال بالإنترنت وأعد المحاولة.'
          : 'Please verify your internet connection and retry.'
      );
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
      floorPenalty,
      cellMeters,
      glassType,
      cols,
      rows,
      extenderPos,
      appliedWalkData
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
        const result = evaluateFloorplan(
          candidate,
          elements,
          defaultWallLoss,
          floorPenalty,
          cellMeters,
          glassType,
          cols,
          rows,
          null,
          null
        );
        if (
          result.coveragePercent > bestEval.coveragePercent ||
          (result.coveragePercent === bestEval.coveragePercent &&
            result.avgScore > bestEval.avgScore)
        ) {
          bestEval = result;
          bestRouter = candidate;
        }
      }
    }

    const numericBudget = parseFloat(budget) || 0;
    if (bestEval.coveragePercent >= 88 || numericBudget < 100) {
      setRouterPos(bestRouter);
      setExtenderPos(null);
      setBeforeSnapshot(beforeData);
      setAfterSnapshot({
        routerPos: { ...bestRouter },
        extenderPos: null,
        stats: bestEval,
      });
      setCompareViewMode('after');
      setRecommendation({
        type: 'free',
        cost: 0,
        routerCoord: { col: bestRouter.col, row: bestRouter.row },
        extCoord: null,
        lowBudget: bestEval.coveragePercent < 88,
      });
      return;
    }

    let bestExt = { col: Math.floor(cols / 2), row: Math.floor(rows / 2) };
    let bestWithExt = bestEval;

    for (let r = 0; r < rows; r += 2) {
      for (let c = 0; c < cols; c += 2) {
        const candidateExt = { col: c, row: r };
        const result = evaluateFloorplan(
          bestRouter,
          elements,
          defaultWallLoss,
          floorPenalty,
          cellMeters,
          glassType,
          cols,
          rows,
          candidateExt,
          null
        );
        if (result.coveragePercent > bestWithExt.coveragePercent) {
          bestWithExt = result;
          bestExt = candidateExt;
        }
      }
    }

    setRouterPos(bestRouter);
    setExtenderPos(bestExt);
    setBeforeSnapshot(beforeData);
    setAfterSnapshot({
      routerPos: { ...bestRouter },
      extenderPos: { ...bestExt },
      stats: bestWithExt,
    });
    setCompareViewMode('after');

    const deviceCost = numericBudget >= 250 ? 229 : 119;
    const isMesh = numericBudget >= 250;

    setRecommendation({
      type: 'paid',
      cost: deviceCost,
      isMesh,
      routerCoord: { col: bestRouter.col, row: bestRouter.row },
      extCoord: { col: bestExt.col, row: bestExt.row },
    });
  };

  const routerLocationInfo = useMemo(() => {
    if (!recommendation || !recommendation.routerCoord) return null;
    return describeGridLocation(
      recommendation.routerCoord.col,
      recommendation.routerCoord.row,
      roomDimensions.cols,
      roomDimensions.rows,
      elements,
      lang
    );
  }, [recommendation, roomDimensions.cols, roomDimensions.rows, elements, lang]);

  const extenderLocationInfo = useMemo(() => {
    if (!recommendation || !recommendation.extCoord) return null;
    return describeGridLocation(
      recommendation.extCoord.col,
      recommendation.extCoord.row,
      roomDimensions.cols,
      roomDimensions.rows,
      elements,
      lang
    );
  }, [recommendation, roomDimensions.cols, roomDimensions.rows, elements, lang]);

  const sorted2DElements = useMemo(() => {
    const wallsOnly = elements.filter((el) => el.kind !== 'window');
    const windowsOnly = elements.filter((el) => el.kind === 'window');
    return [...wallsOnly, ...windowsOnly];
  }, [elements]);

  const bestWalkLocText = useMemo(() => {
    return describeGridLocation(
      bestWalkPoint.col,
      bestWalkPoint.row,
      roomDimensions.cols,
      roomDimensions.rows,
      elements,
      lang
    ).placeName;
  }, [bestWalkPoint, roomDimensions.cols, roomDimensions.rows, elements, lang]);

  const currentWalkPoint =
    walkPath.length > 0 ? walkPath[walkPath.length - 1] : { score: 85, pingMs: 18 };
  const currentWalkRating = getQualityRating(currentWalkPoint.score, lang);
  const bestWalkRating = getQualityRating(bestWalkPoint.score, lang);

  // بناء تقرير الدعم الفني الجاهز بصيغة JSON
  const technicalSupportJson = useMemo(() => {
    const wallsCount = elements.filter((el) => el.kind !== 'window').length;
    const windowsCount = elements.filter((el) => el.kind === 'window').length;
    const payload = {
      service: 'Xtend AI',
      provider: netMetrics ? netMetrics.ispName : 'بانتظار فحص الشبكة',
      download_mbps: netMetrics ? netMetrics.downloadMbps : null,
      upload_mbps: netMetrics ? netMetrics.uploadMbps : null,
      ping_ms: netMetrics ? netMetrics.pingMs : null,
      room_size_m: `${roomDimensions.widthM}x${roomDimensions.lengthM}`,
      wall_type: wallType,
      walls_count: wallsCount,
      windows_count: windowsCount,
      walk_points_measured: appliedWalkData ? appliedWalkData.length : 0,
      best_measured_spot: walkSummaryInfo
        ? `${walkSummaryInfo.bestPlace} (${walkSummaryInfo.score}% - ${walkSummaryInfo.rating})`
        : null,
      coverage_before: beforeSnapshot
        ? `${beforeSnapshot.stats.coveragePercent}%`
        : `${stats.coveragePercent}%`,
      coverage_after: afterSnapshot
        ? `${afterSnapshot.stats.coveragePercent}%`
        : 'بانتظار التحسين',
      recommended_router_spot: routerLocationInfo ? routerLocationInfo.placeName : null,
    };
    return JSON.stringify(payload, null, 2);
  }, [
    netMetrics,
    roomDimensions,
    wallType,
    elements,
    appliedWalkData,
    walkSummaryInfo,
    beforeSnapshot,
    afterSnapshot,
    stats.coveragePercent,
    routerLocationInfo,
  ]);

  const handleCopyJsonReport = () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(technicalSupportJson).catch(() => {});
      } else {
        const ta = document.createElement('textarea');
        ta.value = technicalSupportJson;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
    }
    setJsonCopied(true);
    setTimeout(() => setJsonCopied(false), 2400);
  };

  const handleDownloadJsonReport = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([technicalSupportJson], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'xtend-ai-support-report.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      Alert.alert(t.supportReportTitle, technicalSupportJson);
    }
  };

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
        <View
          style={[
            styles.headerBar,
            { flexDirection: rowDir, borderBottomColor: theme.border, backgroundColor: theme.bg },
          ]}
        >
          <View style={[styles.brandCluster, { flexDirection: rowDir }]}>
            <SmartBrandLogo isDark={isDark} width={132} height={46} />
            <View style={[styles.taglineDivider, { backgroundColor: theme.border }]} />
            <Text style={[styles.brandSub, { color: theme.subText, textAlign }]} numberOfLines={1}>
              {t.tagline}
            </Text>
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
              styles.serviceNavBar,
              { flexDirection: rowDir, backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            {[
              { id: 'network', label: t.pageNavNetwork },
              { id: 'space', label: t.pageNavSpace },
              { id: 'map', label: t.pageNavMap },
              { id: 'optimize', label: t.pageNavOptimize },
            ].map((srv) => {
              const active = servicePage === srv.id;
              return (
                <TouchableOpacity
                  key={srv.id}
                  style={[
                    styles.serviceNavBtn,
                    active && { backgroundColor: theme.accentBg },
                  ]}
                  onPress={() => setServicePage(srv.id)}
                >
                  <Text
                    style={[
                      styles.serviceNavText,
                      { color: active ? '#FFFFFF' : theme.subText },
                    ]}
                    numberOfLines={1}
                  >
                    {srv.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 1. صفحة فحص الشبكة */}
          {servicePage === 'network' && (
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
                        {t.qualityLabel}
                      </Text>
                      <Text style={[styles.metricValue, { color: overallQuality.color }]}>
                        {stats.avgScore}% ({overallQuality.label})
                      </Text>
                    </View>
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
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.explainToggleBtn,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
                onPress={() => setNetExplainOpen((prev) => !prev)}
              >
                <Text style={[styles.explainToggleText, { color: theme.accent, textAlign }]}>
                  {netExplainOpen ? t.explainToggleClose : t.explainToggleOpen}
                </Text>
              </TouchableOpacity>

              {netExplainOpen && (
                <View
                  style={[
                    styles.explainBox,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.explainHeading, { color: theme.text, textAlign }]}>
                    {t.explainRouterTitle}
                  </Text>
                  <Text style={[styles.explainDesc, { color: theme.subText, textAlign }]}>
                    {t.explainRouterDesc}
                  </Text>

                  <Text style={[styles.explainHeading, { color: theme.text, textAlign }]}>
                    {t.explainCornerTitle}
                  </Text>
                  <Text style={[styles.explainDesc, { color: theme.subText, textAlign }]}>
                    {t.explainCornerDesc}
                  </Text>

                  {netMetrics && (
                    <View
                      style={[
                        styles.explainDiagPill,
                        {
                          backgroundColor:
                            cornerSpeedMbps < netMetrics.downloadMbps * 0.45
                              ? 'rgba(239,68,68,0.14)'
                              : 'rgba(16,185,129,0.14)',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color:
                            cornerSpeedMbps < netMetrics.downloadMbps * 0.45
                              ? theme.danger
                              : theme.success,
                          textAlign,
                        }}
                      >
                        {cornerSpeedMbps < netMetrics.downloadMbps * 0.45
                          ? t.explainDiagWallLoss
                          : t.explainDiagGood}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              <TouchableOpacity
                style={[styles.nextPageBtn, { backgroundColor: theme.accentBg }]}
                onPress={() => setServicePage('space')}
              >
                <Text style={styles.nextPageBtnText}>{t.nextToSpace}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 2. صفحة مسح الغرفة وبيانات المكان */}
          {servicePage === 'space' && (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text, textAlign }]}>
                {t.secSpace}
              </Text>

              <TouchableOpacity
                style={[styles.cameraScanBtn, { backgroundColor: theme.accentBg, marginBottom: 8 }]}
                onPress={handleOpenWalkScan}
              >
                <Text style={styles.cameraScanBtnText}>{t.btnWalkScan}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.primaryOutlineBtn,
                  { borderColor: theme.accent, backgroundColor: theme.surface },
                ]}
                onPress={handleOpenCamera}
              >
                <Text style={[styles.primaryOutlineText, { color: theme.accent }]}>
                  {t.btnCameraScan}
                </Text>
              </TouchableOpacity>

              {walkSummaryInfo && (
                <View
                  style={[
                    styles.scannedPreviewCard,
                    {
                      flexDirection: rowDir,
                      backgroundColor: theme.surface,
                      borderColor: theme.success,
                    },
                  ]}
                >
                  <Text style={[styles.scannedSuccessText, { color: theme.success, textAlign }]}>
                    {t.walkScannedNote
                      .replace('{steps}', String(walkSummaryInfo.steps))
                      .replace('{bestPlace}', walkSummaryInfo.bestPlace)
                      .replace('{score}', String(walkSummaryInfo.score))
                      .replace('{rating}', walkSummaryInfo.rating)}
                  </Text>
                </View>
              )}

              {scannedPhotoUri && (
                <View
                  style={[
                    styles.scannedPreviewCard,
                    {
                      flexDirection: rowDir,
                      backgroundColor: theme.surface,
                      borderColor: theme.success,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: scannedPhotoUri }}
                    style={styles.scannedThumb}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1, paddingHorizontal: 10 }}>
                    <Text style={[styles.scannedSuccessText, { color: theme.success, textAlign }]}>
                      {t.cameraScannedNote
                        .replace('{walls}', String(cvStatsInfo.walls))
                        .replace('{wins}', String(cvStatsInfo.wins))
                        .replace('{w}', String(roomDimensions.widthM))
                        .replace('{l}', String(roomDimensions.lengthM))
                        .replace('{area}', String(areaInput))}
                    </Text>
                    <Text
                      style={[
                        styles.miniHint,
                        { color: theme.subText, textAlign, marginTop: 3, marginBottom: 0 },
                      ]}
                    >
                      {t.scannedPreviewLabel}
                    </Text>
                  </View>
                </View>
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
                    const num = Math.max(20, parseFloat(val) || 120);
                    const side = Number(Math.sqrt(num).toFixed(1));
                    setRoomDimensions((prev) => ({
                      ...prev,
                      widthM: side,
                      lengthM: side,
                    }));
                    setExtenderPos(null);
                    resetOptimizationComparison();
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
                        resetOptimizationComparison();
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
                        resetOptimizationComparison();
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

              <TouchableOpacity
                style={[styles.nextPageBtn, { backgroundColor: theme.accentBg }]}
                onPress={() => setServicePage('map')}
              >
                <Text style={styles.nextPageBtnText}>{t.nextToMap}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 3. صفحة مجسم الغرفة التفاعلي 3D */}
          {servicePage === 'map' && (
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

              {appliedWalkData && appliedWalkData.length > 0 && (
                <View
                  style={[
                    styles.walkLinkedBanner,
                    { backgroundColor: 'rgba(16, 185, 129, 0.14)', borderColor: theme.success },
                  ]}
                >
                  <Text style={{ color: theme.success, fontSize: 11.5, fontWeight: '800', textAlign }}>
                    {t.walkLinkedBadge}
                  </Text>
                </View>
              )}

              {beforeSnapshot && afterSnapshot && (
                <View style={{ marginBottom: 10 }}>
                  <View
                    style={[
                      styles.compareSwitchBar,
                      {
                        flexDirection: rowDir,
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={[
                        styles.compareSwitchTab,
                        compareViewMode === 'before' && { backgroundColor: theme.danger },
                      ]}
                      onPress={() => setCompareViewMode('before')}
                    >
                      <Text
                        style={[
                          styles.compareSwitchText,
                          { color: compareViewMode === 'before' ? '#FFFFFF' : theme.subText },
                        ]}
                      >
                        {t.beforeBtn} ({beforeSnapshot.stats.coveragePercent}%)
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.compareSwitchTab,
                        compareViewMode === 'after' && { backgroundColor: theme.success },
                      ]}
                      onPress={() => setCompareViewMode('after')}
                    >
                      <Text
                        style={[
                          styles.compareSwitchText,
                          { color: compareViewMode === 'after' ? '#FFFFFF' : theme.subText },
                        ]}
                      >
                        {t.afterBtn} ({afterSnapshot.stats.coveragePercent}%)
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text
                    style={[
                      styles.compareStatusHint,
                      {
                        color: compareViewMode === 'before' ? theme.danger : theme.success,
                        textAlign: 'center',
                      },
                    ]}
                  >
                    {compareViewMode === 'before'
                      ? t.beforeBanner.replace(
                          '{cov}',
                          String(beforeSnapshot.stats.coveragePercent)
                        )
                      : t.afterBanner.replace(
                          '{cov}',
                          String(afterSnapshot.stats.coveragePercent)
                        )}
                  </Text>
                </View>
              )}

              <View style={[styles.chipRow, { flexDirection: rowDir }]}>
                {Object.keys(LAYOUT_SHAPES).map((key) => {
                  const active = layoutKey === key && !scannedPhotoUri;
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
                      resetOptimizationComparison();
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
                    routerPos={activeRouterPos}
                    extenderPos={activeExtenderPos}
                    walkPath={appliedWalkData}
                    bestWalkSpot={walkSummaryInfo ? walkSummaryInfo.bestCoord : null}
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
                            activeRouterPos.col === cell.col &&
                            activeRouterPos.row === cell.row;
                          const isExt =
                            activeExtenderPos &&
                            activeExtenderPos.col === cell.col &&
                            activeExtenderPos.row === cell.row;
                          const isBestSpot =
                            walkSummaryInfo &&
                            walkSummaryInfo.bestCoord &&
                            walkSummaryInfo.bestCoord.col === cell.col &&
                            walkSummaryInfo.bestCoord.row === cell.row;
                          return (
                            <TouchableOpacity
                              key={cell.col}
                              activeOpacity={0.7}
                              onPress={() => handleCellPress(cell.col, cell.row)}
                              style={[
                                styles.cell2D,
                                { backgroundColor: getSignalColorFromScore(cell.score, false) },
                              ]}
                            >
                              {isRouter && <Text style={styles.iconText}>📡</Text>}
                              {!isRouter && isExt && <Text style={styles.iconText}>📶</Text>}
                              {!isRouter && !isExt && isBestSpot && (
                                <Text style={styles.iconText}>⭐</Text>
                              )}
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ))}

                    {sorted2DElements.map((el) => {
                      const cellSize = 26;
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
                    {t.metricQuality}
                  </Text>
                  <Text style={[styles.metricValue, { color: overallQuality.color }]}>
                    {stats.avgScore}% ({overallQuality.label})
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
                style={[styles.nextPageBtn, { backgroundColor: theme.accentBg }]}
                onPress={() => setServicePage('optimize')}
              >
                <Text style={styles.nextPageBtnText}>{t.nextToOptimize}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 4. صفحة التحسين الذكي + تقرير الدعم الفني (JSON) */}
          {servicePage === 'optimize' && (
            <>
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

              {recommendation && beforeSnapshot && afterSnapshot && routerLocationInfo && (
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

                  <Text style={[styles.recHeadline, { color: theme.text, textAlign }]}>
                    {recommendation.type === 'free'
                      ? t.recHeadlineFree
                      : t.recHeadlinePaid.replace(
                          '{device}',
                          recommendation.isMesh ? t.deviceMesh : t.deviceExt
                        )}
                  </Text>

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
                    <View style={[styles.metricsRow, { flexDirection: rowDir }]}>
                      <View style={[styles.metricBox, { backgroundColor: theme.card }]}>
                        <Text style={[styles.metricLabel, { color: theme.subText }]}>
                          {t.covLabelShort}
                        </Text>
                        <Text style={[styles.metricValue, { color: theme.success, fontSize: 13 }]}>
                          {beforeSnapshot.stats.coveragePercent}% ←{' '}
                          {afterSnapshot.stats.coveragePercent}%
                        </Text>
                      </View>

                      <View style={[styles.metricBox, { backgroundColor: theme.card }]}>
                        <Text style={[styles.metricLabel, { color: theme.subText }]}>
                          {t.deadLabelShort}
                        </Text>
                        <Text style={[styles.metricValue, { color: theme.text, fontSize: 13 }]}>
                          {beforeSnapshot.stats.deadAreaM2} ← {afterSnapshot.stats.deadAreaM2} m²
                        </Text>
                      </View>

                      {netMetrics && (
                        <View style={[styles.metricBox, { backgroundColor: theme.card }]}>
                          <Text style={[styles.metricLabel, { color: theme.subText }]}>
                            {t.speedLabelShort}
                          </Text>
                          <Text style={[styles.metricValue, { color: theme.accent, fontSize: 13 }]}>
                            {Math.max(
                              2,
                              Math.round(
                                netMetrics.downloadMbps * beforeSnapshot.stats.retentionRatio
                              )
                            )}{' '}
                            ←{' '}
                            {Math.max(
                              2,
                              Math.round(
                                netMetrics.downloadMbps * afterSnapshot.stats.retentionRatio
                              )
                            )}{' '}
                            Mbps
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.primaryOutlineBtn,
                      { borderColor: theme.accent, backgroundColor: theme.surface, marginTop: 12 },
                    ]}
                    onPress={() => setServicePage('map')}
                  >
                    <Text style={[styles.primaryOutlineText, { color: theme.accent }]}>
                      🏠 {t.viewOnMapBtn}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* بطاقة تقرير الدعم الفني الجاهز (JSON) مع أزرار النسخ والتحميل */}
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text, textAlign, marginBottom: 6 }]}>
                  {t.supportReportTitle}
                </Text>
                <Text style={[styles.miniHint, { color: theme.subText, textAlign, lineHeight: 18 }]}>
                  {t.supportReportDesc}
                </Text>

                <View style={styles.jsonCodeBox}>
                  <Text style={styles.jsonCodeText}>{technicalSupportJson}</Text>
                </View>

                <View style={[styles.jsonActionsRow, { flexDirection: rowDir }]}>
                  <TouchableOpacity
                    style={[
                      styles.jsonActionBtn,
                      { backgroundColor: jsonCopied ? theme.success : theme.accentBg },
                    ]}
                    onPress={handleCopyJsonReport}
                  >
                    <Text style={styles.jsonActionBtnText}>
                      {jsonCopied ? t.copiedJsonBtn : t.copyJsonBtn}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.jsonActionBtn,
                      {
                        backgroundColor: theme.surface,
                        borderWidth: 1,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={handleDownloadJsonReport}
                  >
                    <Text style={[styles.jsonActionBtnText, { color: theme.text }]}>
                      {t.downloadJsonBtn}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </View>

      {/* نافذة المسح الذكي بالمشي (3 عناصر واضحة + حساس الآيفون + اللمس على الخريطة) */}
      <Modal
        visible={walkModalOpen}
        animationType="slide"
        onRequestClose={() => setWalkModalOpen(false)}
      >
        <View style={[styles.cameraContainer, { backgroundColor: '#090E1A' }]}>
          <SafeAreaView style={styles.cameraOverlay}>
            <View style={[styles.cameraTopBar, { flexDirection: rowDir }]}>
              <Text style={styles.cameraTitleText}>{t.walkTitle}</Text>
              <TouchableOpacity
                onPress={() => setWalkModalOpen(false)}
                style={styles.cameraCloseBtn}
              >
                <Text style={styles.cameraCloseText}>{t.close}</Text>
              </TouchableOpacity>
            </View>

            {/* زر تفعيل حساس الحركة والبوصلة في الآيفون (Safari) */}
            <TouchableOpacity
              style={[
                styles.sensorPermBtn,
                {
                  backgroundColor:
                    sensorStatus === 'active'
                      ? 'rgba(16, 185, 129, 0.2)'
                      : 'rgba(0, 82, 255, 0.85)',
                  borderColor: sensorStatus === 'active' ? '#10B981' : '#38BDF8',
                },
              ]}
              onPress={handleEnableIOSSensors}
            >
              <Text
                style={[
                  styles.sensorPermBtnText,
                  { color: sensorStatus === 'active' ? '#10B981' : '#FFFFFF' },
                ]}
              >
                {sensorStatus === 'active'
                  ? t.walkSensorBtnActive
                  : sensorStatus === 'fallback'
                  ? t.walkSensorBtnFallback
                  : t.walkSensorBtnIdle}
              </Text>
            </TouchableOpacity>

            <ScrollView contentContainerStyle={styles.walkSimpleContent}>
              {/* العنصر 1: حالة الشبكة في مكانك الآن */}
              <View style={styles.walkFocusCard}>
                <Text style={styles.walkCardHeader}>{t.walkCurrentSpotTitle}</Text>
                {checkingStepNow ? (
                  <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <ActivityIndicator color="#38BDF8" size="small" />
                    <Text style={{ color: '#94A3B8', fontSize: 13, fontWeight: '700' }}>
                      {t.walkCheckingSpot}
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.walkLiveScoreRow, { flexDirection: rowDir }]}>
                    <Text
                      style={[
                        styles.walkBigPercent,
                        { color: currentWalkRating.color },
                      ]}
                    >
                      {currentWalkPoint.score}%
                    </Text>
                    <View
                      style={[
                        styles.walkRatingPill,
                        { backgroundColor: `${currentWalkRating.color}24` },
                      ]}
                    >
                      <Text style={{ color: currentWalkRating.color, fontSize: 15, fontWeight: '800' }}>
                        {currentWalkRating.label}
                      </Text>
                    </View>
                  </View>
                )}
              </View>

              {/* العنصر 2: خريطة الغرفة التفاعلية */}
              <View style={styles.walkFocusCard}>
                <Text style={styles.walkCardHeader}>{t.walkMapTitle}</Text>
                <View
                  style={[
                    styles.walkGridBoard,
                    {
                      width: roomDimensions.cols * 22,
                      height: roomDimensions.rows * 22,
                    },
                  ]}
                >
                  {Array.from({ length: roomDimensions.rows }).map((_, rIdx) => (
                    <View key={rIdx} style={{ flexDirection: 'row' }}>
                      {Array.from({ length: roomDimensions.cols }).map((__, cIdx) => {
                        const visited = walkPath.find(
                          (pt) => pt.col === cIdx && pt.row === rIdx
                        );
                        const isHere = walkCursor.col === cIdx && walkCursor.row === rIdx;
                        const isBest =
                          bestWalkPoint.col === cIdx && bestWalkPoint.row === rIdx;

                        const tileBg = visited
                          ? `${getSignalColorFromScore(visited.score, false)}55`
                          : 'rgba(30, 41, 59, 0.7)';

                        return (
                          <TouchableOpacity
                            key={cIdx}
                            activeOpacity={0.7}
                            onPress={() => stepToPosition(cIdx, rIdx, true)}
                            style={[
                              styles.walkGridCell,
                              {
                                backgroundColor: tileBg,
                                borderColor: isHere
                                  ? '#38BDF8'
                                  : isBest
                                  ? '#10B981'
                                  : 'rgba(148, 163, 184, 0.18)',
                                borderWidth: isHere || isBest ? 1.5 : 0.5,
                              },
                            ]}
                          >
                            {isHere ? (
                              <Text style={{ fontSize: 12 }}>📍</Text>
                            ) : isBest ? (
                              <Text style={{ fontSize: 11 }}>⭐</Text>
                            ) : visited ? (
                              <View
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: 3,
                                  backgroundColor: getSignalColorFromScore(visited.score, false),
                                }}
                              />
                            ) : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ))}

                  {/* رسم الجدران والنوافذ على خريطة المشي لتوجيه المستخدم */}
                  {elements.map((el) => {
                    const cellSz = 22;
                    const isVert = el.x1 === el.x2;
                    const isWin = el.kind === 'window';
                    return (
                      <View
                        key={`wm_${el.id}`}
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          left: el.x1 * cellSz - (isVert ? 1.5 : 0),
                          top: el.y1 * cellSz - (isVert ? 0 : 1.5),
                          width: isVert ? 3 : (el.x2 - el.x1) * cellSz,
                          height: isVert ? (el.y2 - el.y1) * cellSz : 3,
                          backgroundColor: isWin ? '#38BDF8' : '#94A3B8',
                        }}
                      />
                    );
                  })}
                </View>
              </View>

              {/* العنصر 3: أفضل نقطة تم رصدها */}
              <View
                style={[
                  styles.walkFocusCard,
                  {
                    backgroundColor: 'rgba(16, 185, 129, 0.14)',
                    borderColor: '#10B981',
                  },
                ]}
              >
                <Text style={[styles.walkCardHeader, { color: '#10B981' }]}>
                  ⭐ {t.walkBestSpotTitle}
                </Text>
                <Text style={styles.walkBestValue}>
                  {bestWalkLocText} — {bestWalkPoint.score}% ({bestWalkRating.label})
                </Text>
              </View>
            </ScrollView>

            {/* أزرار الحركة اليدوية كبديل مضمون وقت العرض + زر الاعتماد */}
            <View style={styles.cameraBottomBar}>
              <View style={[styles.walkCtrlRow, { flexDirection: rowDir }]}>
                <TouchableOpacity
                  style={styles.walkCtrlBtn}
                  onPress={() => recordWalkStep()}
                >
                  <Text style={styles.walkCtrlText}>{t.walkStepBtn}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.walkCtrlBtn}
                  onPress={() => {
                    const nextDeg = (walkHeadingRef.current + 90) % 360;
                    walkHeadingRef.current = nextDeg;
                    recordWalkStep(nextDeg);
                  }}
                >
                  <Text style={styles.walkCtrlText}>{t.walkTurnBtn}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.cameraCaptureBtn, { backgroundColor: '#10B981', marginTop: 10 }]}
                onPress={handleFinishWalkScan}
              >
                <Text style={styles.cameraCaptureText}>{t.walkFinishBtn}</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </View>
      </Modal>

      {/* شاشة المعاينة المكانية الذكية بالكاميرا 3D */}
      <Modal
        visible={cameraOpen}
        animationType="slide"
        onRequestClose={() => setCameraOpen(false)}
      >
        <View style={styles.cameraContainer}>
          {Platform.OS === 'web' ? (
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

              <View style={styles.webVideoWrapper}>
                {webStreamReady ? (
                  React.createElement('video', {
                    ref: webVideoRef,
                    autoPlay: true,
                    playsInline: true,
                    muted: true,
                    style: {
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: 16,
                    },
                  })
                ) : (
                  <View style={styles.webCamFallbackBox}>
                    <Text style={{ fontSize: 38, marginBottom: 10 }}>📷</Text>
                    <Text style={styles.scanFrameHint}>{t.camSubtitle}</Text>
                  </View>
                )}

                <View pointerEvents="none" style={styles.scanOverlayCorners}>
                  <View style={styles.scanCornerTL} />
                  <View style={styles.scanCornerTR} />
                  <View style={styles.scanCornerBL} />
                  <View style={styles.scanCornerBR} />
                </View>

                {React.createElement('input', {
                  ref: webFileInputRef,
                  type: 'file',
                  accept: 'image/*',
                  capture: 'environment',
                  onChange: handleWebFileSelected,
                  style: { display: 'none' },
                })}
              </View>

              <View style={styles.cameraBottomBar}>
                {analyzingPhoto ? (
                  <View style={styles.scanningBadge}>
                    <ActivityIndicator color="#38BDF8" size="small" />
                    <Text style={styles.scanningBadgeText}>{t.camAnalyzing}</Text>
                  </View>
                ) : (
                  <View style={{ width: '100%', alignItems: 'center', gap: 10 }}>
                    {webStreamReady && (
                      <TouchableOpacity
                        style={[styles.cameraCaptureBtn, { backgroundColor: theme.accentBg }]}
                        onPress={handleCaptureLiveFrame}
                      >
                        <Text style={styles.cameraCaptureText}>{t.camCaptureNow}</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={[
                        styles.cameraCaptureBtn,
                        { backgroundColor: webStreamReady ? '#1E293B' : theme.accentBg },
                      ]}
                      onPress={() => {
                        if (webFileInputRef.current) {
                          webFileInputRef.current.click();
                        }
                      }}
                    >
                      <Text style={styles.cameraCaptureText}>{t.camUploadFallback}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </SafeAreaView>
          ) : permission && permission.granted ? (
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
                    {analyzingPhoto ? t.camAnalyzing : t.camSubtitle}
                  </Text>
                </View>

                <View style={styles.cameraBottomBar}>
                  {analyzingPhoto ? (
                    <View style={styles.scanningBadge}>
                      <ActivityIndicator color="#38BDF8" size="small" />
                      <Text style={styles.scanningBadgeText}>{t.camAnalyzing}</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.cameraCaptureBtn, { backgroundColor: theme.accentBg }]}
                      onPress={handleCaptureLiveFrame}
                    >
                      <Text style={styles.cameraCaptureText}>{t.camCaptureNow}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </SafeAreaView>
            </>
          ) : (
            <SafeAreaView style={[styles.permissionBox, { backgroundColor: theme.bg }]}>
              <Text style={[styles.permTitle, { color: theme.text }]}>{t.camTitle}</Text>
              <Text style={[styles.permDesc, { color: theme.subText }]}>{t.camSubtitle}</Text>
              <TouchableOpacity
                style={[styles.cameraCaptureBtn, { backgroundColor: theme.accentBg }]}
                onPress={requestPermission}
              >
                <Text style={styles.cameraCaptureText}>{t.camCaptureNow}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ marginTop: 18 }} onPress={() => setCameraOpen(false)}>
                <Text style={{ color: theme.subText, fontWeight: '700' }}>{t.close}</Text>
              </TouchableOpacity>
            </SafeAreaView>
          )}
        </View>
      </Modal>

      {/* شاشة الإعدادات */}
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
                <View
                  style={[
                    styles.aboutLogoCard,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <SmartBrandLogo isDark={isDark} width={220} height={88} />
                  <Text style={{ fontSize: 12, color: theme.subText, marginTop: 6 }}>
                    {t.tagline}
                  </Text>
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
  brandCluster: {
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  transparentLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  transparentLogoImg: {
    width: '100%',
    height: '100%',
  },
  taglineDivider: {
    width: 1,
    height: 22,
  },
  aboutLogoCard: {
    alignItems: 'center',
    marginBottom: 14,
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  brandSub: { fontSize: 11.5, fontWeight: '600', flexShrink: 1 },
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
  serviceNavBar: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
    gap: 4,
  },
  serviceNavBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
  },
  serviceNavText: {
    fontWeight: '800',
    fontSize: 11.5,
  },
  nextPageBtn: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 11,
    alignItems: 'center',
  },
  nextPageBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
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
  explainToggleBtn: {
    marginTop: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
  },
  explainToggleText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  explainBox: {
    marginTop: 8,
    padding: 12,
    borderRadius: 11,
    borderWidth: 1,
  },
  explainHeading: {
    fontSize: 12.5,
    fontWeight: '800',
    marginTop: 6,
    marginBottom: 2,
  },
  explainDesc: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 4,
  },
  explainDiagPill: {
    marginTop: 8,
    padding: 9,
    borderRadius: 8,
  },
  cameraScanBtn: {
    paddingVertical: 12,
    borderRadius: 11,
    alignItems: 'center',
  },
  cameraScanBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  scannedPreviewCard: {
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: 'center',
  },
  scannedThumb: {
    width: 78,
    height: 58,
    borderRadius: 8,
  },
  scannedSuccessText: { fontSize: 12, fontWeight: '800', lineHeight: 17 },
  walkLinkedBanner: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderWidth: 1,
    marginBottom: 10,
  },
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
  compareSwitchBar: {
    borderRadius: 11,
    borderWidth: 1,
    padding: 4,
    gap: 6,
  },
  compareSwitchTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  compareSwitchText: {
    fontSize: 12,
    fontWeight: '800',
  },
  compareStatusHint: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
  },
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
  dimBadge3D: {
    position: 'absolute',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dimBadgeText: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '800',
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
    borderWidth: 1.5,
    position: 'relative',
  },
  gridRow: { flexDirection: 'row' },
  cell2D: {
    width: 26,
    height: 26,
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
  metricsRow: { justifyContent: 'space-between', marginTop: 8, gap: 6 },
  metricBox: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  metricLabel: { fontSize: 9.5, marginBottom: 3, textAlign: 'center' },
  metricValue: { fontSize: 12.5, fontWeight: '800', textAlign: 'center' },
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
  recHeadline: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
  },
  actionStepCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  actionStepTag: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 4,
  },
  actionStepPlace: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 3,
  },
  actionStepTip: {
    fontSize: 12,
    lineHeight: 18,
  },
  recDesc: { fontSize: 13, lineHeight: 20, marginBottom: 6 },
  compareHeader: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  jsonCodeBox: {
    backgroundColor: '#060A12',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 12,
    marginTop: 4,
  },
  jsonCodeText: {
    color: '#38BDF8',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 11.5,
    lineHeight: 17,
    textAlign: 'left',
  },
  jsonActionsRow: {
    gap: 10,
    marginTop: 10,
  },
  jsonActionBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  jsonActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  sensorPermBtn: {
    marginTop: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: 'center',
  },
  sensorPermBtnText: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  walkSimpleContent: {
    paddingVertical: 12,
    gap: 12,
    alignItems: 'center',
  },
  walkFocusCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#131C2E',
    borderWidth: 1,
    borderColor: '#22304A',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  walkCardHeader: {
    color: '#94A3B8',
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  walkLiveScoreRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  walkBigPercent: {
    fontSize: 34,
    fontWeight: '900',
  },
  walkRatingPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
  },
  walkGridBoard: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    backgroundColor: '#0D1525',
    overflow: 'hidden',
    position: 'relative',
  },
  walkGridCell: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walkBestValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 20,
  },
  walkCtrlRow: {
    width: '100%',
    maxWidth: 360,
    gap: 10,
  },
  walkCtrlBtn: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#38BDF8',
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  walkCtrlText: { color: '#38BDF8', fontSize: 13, fontWeight: '800' },
  cameraContainer: { flex: 1, backgroundColor: '#000000' },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 18,
  },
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
  webVideoWrapper: {
    flex: 1,
    marginVertical: 16,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webCamFallbackBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  scanOverlayCorners: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    bottom: 16,
  },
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
    top: 0,
    left: 0,
    width: 26,
    height: 26,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#38BDF8',
    borderTopLeftRadius: 12,
  },
  scanCornerTR: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 26,
    height: 26,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#38BDF8',
    borderTopRightRadius: 12,
  },
  scanCornerBL: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 26,
    height: 26,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#38BDF8',
    borderBottomLeftRadius: 12,
  },
  scanCornerBR: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: '#38BDF8',
    borderBottomRightRadius: 12,
  },
  scanFrameHint: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  cameraBottomBar: { alignItems: 'center', paddingBottom: 10 },
  cameraCaptureBtn: {
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
  },
  cameraCaptureText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800' },
  scanningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(15,23,42,0.9)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  scanningBadgeText: { color: '#38BDF8', fontSize: 13.5, fontWeight: '800' },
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