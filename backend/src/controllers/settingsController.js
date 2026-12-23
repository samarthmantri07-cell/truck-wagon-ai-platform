const prisma = require('../config/prisma');

const DEFAULT_SETTINGS = {
  camera_source: 'laptop',
  rtsp_url: 'rtsp://192.168.1.10:554/cam1',
  auto_reconnect: 'true',
  record_detections: 'false',
  confidence_threshold: '80',
  model_version: 'YOLO11',
  enable_ocr: 'true',
  load_classification: 'true',
  alert_unauthorized: 'true',
  alert_camera_fault: 'true',
  alert_low_confidence: 'false',
  alert_shift_reminder: 'true',
  language: 'English',
  theme: 'System',
  retention_days: '30 days',
  export_format: 'PDF',
};

const getSettings = async (req, res, next) => {
  try {
    const rows = await prisma.systemSetting.findMany();
    const map = { ...DEFAULT_SETTINGS };
    for (const r of rows) {
      map[r.key] = r.value;
    }
    res.json(map);
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      res.status(400);
      throw new Error('Invalid settings payload');
    }

    const entries = Object.entries(payload).filter(([k]) => typeof k === 'string' && k.length > 0 && k.length <= 64);

    await prisma.$transaction(
      entries.map(([key, val]) =>
        prisma.systemSetting.upsert({
          where: { key },
          update: { value: String(val) },
          create: { key, value: String(val) },
        })
      )
    );

    const rows = await prisma.systemSetting.findMany();
    const map = { ...DEFAULT_SETTINGS };
    for (const r of rows) {
      map[r.key] = r.value;
    }
    res.json(map);
  } catch (error) {
    next(error);
  }
};

module.exports = { getSettings, updateSettings };
