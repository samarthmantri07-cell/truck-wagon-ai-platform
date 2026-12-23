const prisma = require('../config/prisma');

class DashboardRepository {
  async getTotalDetections() {
    return prisma.detection.count();
  }

  async getObjectCountByClassNames(classNames) {
    return prisma.detectionObject.count({
      where: {
        className: { in: classNames }
      }
    });
  }

  async getAverageConfidence() {
    const agg = await prisma.detectionObject.aggregate({
      _avg: { confidence: true }
    });
    return agg._avg.confidence || 0;
  }

  async getAnalyticsThroughput() {
    const detections = await prisma.detection.findMany({
      orderBy: { createdAt: 'asc' },
      include: { objects: true }
    });

    const buckets = new Map();
    for (const det of detections) {
      const dt = new Date(det.createdAt);
      const hourLabel = `${String(dt.getHours()).padStart(2, '0')}:00`;
      if (!buckets.has(hourLabel)) {
        buckets.set(hourLabel, {
          time: hourLabel,
          loaded: 0,
          empty: 0,
          trucks: 0,
          wagons: 0,
          confSum: 0,
          confCount: 0,
        });
      }
      const b = buckets.get(hourLabel);
      for (const obj of det.objects) {
        const name = (obj.className || '').toLowerCase();
        if (name.includes('loaded')) b.loaded += 1;
        if (name.includes('empty')) b.empty += 1;
        if (name.includes('truck')) b.trucks += 1;
        if (name.includes('wagon')) b.wagons += 1;
        b.confSum += obj.confidence || 0;
        b.confCount += 1;
      }
    }

    return Array.from(buckets.values()).map((b) => ({
      time: b.time,
      loaded: b.loaded,
      empty: b.empty,
      trucks: b.trucks,
      wagons: b.wagons,
      accuracy: b.confCount > 0 ? Number(((b.confSum / b.confCount) * 100).toFixed(1)) : 0,
    }));
  }
}

module.exports = new DashboardRepository();
