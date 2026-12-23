const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '../../uploads');

const storage = multer.diskStorage({
  destination(req, file, cb) {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename(req, file, cb) {
    cb(
      null,
      `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`
    );
  },
});

function checkFileType(file, cb) {
  const allowedExtensions = /\.(jpe?g|png|webp|mp4|avi|mov|mkv|webm)$/i;
  const allowedMimetypes = /^(image\/(jpeg|jpg|png|webp)|video\/(mp4|x-msvideo|avi|quicktime|x-matroska|webm)|application\/octet-stream)$/i;

  const extOk = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowedMimetypes.test(file.mimetype);

  if (extOk && mimeOk) {
    return cb(null, true);
  }
  cb(new Error('Images (JPEG, PNG, WebP) and Videos (MP4, AVI, MOV, MKV) only!'), false);
}

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

module.exports = upload;
