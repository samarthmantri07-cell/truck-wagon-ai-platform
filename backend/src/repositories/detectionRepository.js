const prisma = require('../config/prisma');

class DetectionRepository {
  async createUpload(filePath) {
    return prisma.upload.create({
      data: { filePath }
    });
  }

  async updateUploadStatus(uploadId, status) {
    return prisma.upload.update({
      where: { id: uploadId },
      data: { status }
    });
  }

  async createDetectionWithRelations(uploadId, processingTimeMs, success, objects) {
    return prisma.detection.create({
      data: {
        uploadId,
        processingTimeMs,
        success,
        objects: {
          create: objects.map(obj => ({
            className: obj.class_name || obj.class || 'unknown',
            confidence: obj.confidence,
            x1: (obj.bbox && obj.bbox.x1) || 0,
            y1: (obj.bbox && obj.bbox.y1) || 0,
            x2: (obj.bbox && obj.bbox.x2) || 0,
            y2: (obj.bbox && obj.bbox.y2) || 0
          }))
        }
      },
      include: {
        objects: true,
        upload: true
      }
    });
  }

  async getDetections(page = 1, limit = 50, filters = {}, sort = { createdAt: 'desc' }) {
    const skip = (page - 1) * limit;

    // Combine className and search filters via AND so both apply cleanly together
    const andConditions = [];
    if (filters.className) {
      andConditions.push({
        objects: {
          some: { className: { contains: filters.className, mode: 'insensitive' } }
        }
      });
    }
    if (filters.success !== undefined) {
      andConditions.push({ success: filters.success });
    }
    if (filters.search) {
      andConditions.push({
        OR: [
          { id: { contains: filters.search, mode: 'insensitive' } },
          {
            objects: {
              some: { className: { contains: filters.search, mode: 'insensitive' } }
            }
          }
        ]
      });
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    const [data, total] = await Promise.all([
      prisma.detection.findMany({
        where,
        skip,
        take: limit,
        orderBy: sort,
        include: {
          upload: true,
          objects: true
        }
      }),
      prisma.detection.count({ where })
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async createVideoMetadata(uploadId, processingTimeMs, frameCount, fps, avgConfidence, detectionSummary) {
    return prisma.videoMetadata.create({
      data: {
        uploadId,
        processingTimeMs,
        frameCount,
        fps,
        avgConfidence,
        detectionSummary
      }
    });
  }
}

module.exports = new DetectionRepository();
