const detectionRepository = require('../repositories/detectionRepository');
const { predictImage, predictVideo, predictStream } = require('../services/aiService');

const uploadAndDetect = async (req, res, next) => {
  let upload = null;
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('No image provided');
    }

    const imagePath = req.file.path;
    const publicPath = `/uploads/${req.file.filename}`;

    try {
      upload = await detectionRepository.createUpload(publicPath);
    } catch (dbErr) {
      console.warn('Database unavailable during upload tracking:', dbErr.message);
    }

    // Call FastAPI Service
    const aiResponse = await predictImage(imagePath);

    let detectionId = `local-${Date.now()}`;
    if (upload?.id) {
      try {
        const detection = await detectionRepository.createDetectionWithRelations(
          upload.id,
          aiResponse.processing_time_ms || 0,
          !!aiResponse.success,
          aiResponse.detections || []
        );
        detectionId = detection.id;
        await detectionRepository.updateUploadStatus(upload.id, aiResponse.success ? 'completed' : 'failed');
      } catch (dbErr) {
        console.warn('Database unavailable while saving detection:', dbErr.message);
      }
    }

    res.json({
      id: detectionId,
      image_path: publicPath,
      ai_result: aiResponse
    });
  } catch (error) {
    if (upload?.id) {
      await detectionRepository.updateUploadStatus(upload.id, 'failed').catch(() => {});
    }
    next(error);
  }
};

const getDetections = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const { search, className, success, sortBy, order } = req.query;

    const filters = { search, className };
    if (success !== undefined) filters.success = success === 'true';

    const sort = {};
    if (sortBy) {
      sort[sortBy] = order === 'asc' ? 'asc' : 'desc';
    } else {
      sort.createdAt = 'desc';
    }
    
    const detections = await detectionRepository.getDetections(page, limit, filters, sort);
    res.json(detections);
  } catch (error) {
    next(error);
  }
};

const uploadVideo = async (req, res, next) => {
  let upload = null;
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('No video provided');
    }

    const videoPath = req.file.path;
    const publicPath = `/uploads/${req.file.filename}`;

    try {
      upload = await detectionRepository.createUpload(publicPath);
    } catch (dbErr) {
      console.warn('Database unavailable during video upload tracking:', dbErr.message);
    }

    // Call FastAPI Video Service
    const aiResponse = await predictVideo(videoPath);

    if (aiResponse.success && aiResponse.data) {
      const data = aiResponse.data;
      if (upload?.id) {
        try {
          await detectionRepository.createVideoMetadata(
            upload.id,
            data.processing_time_ms,
            data.frame_count,
            data.fps,
            data.average_confidence,
            data.detection_summary
          );
          await detectionRepository.updateUploadStatus(upload.id, 'completed');
        } catch (dbErr) {
          console.warn('Database unavailable while saving video metadata:', dbErr.message);
        }
      }

      res.json({
        id: upload?.id || `local-video-${Date.now()}`,
        video_path: publicPath,
        processed_video: data.output_path,
        ai_result: data
      });
    } else {
      if (upload?.id) {
        await detectionRepository.updateUploadStatus(upload.id, 'failed').catch(() => {});
      }
      res.status(500);
      throw new Error('Video processing failed');
    }
  } catch (error) {
    if (upload?.id) {
      await detectionRepository.updateUploadStatus(upload.id, 'failed').catch(() => {});
    }
    next(error);
  }
};

const predictStreamFrame = async (req, res, next) => {
  try {
    const { image } = req.body;
    if (!image) {
      res.status(400);
      throw new Error('No image frame provided');
    }

    const response = await predictStream(image);
    res.json(response);
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadAndDetect, getDetections, uploadVideo, predictStreamFrame };
