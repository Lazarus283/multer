const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const crypto = require('crypto');
const File = require('./models/File');

const app = express();
const PORT = 8000;

mongoose.connect('mongodb://localhost:27017/myFileStorage')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB error:', err));

const upload = multer({ storage: multer.memoryStorage() });

function computeHash(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const buffer = req.file.buffer;
    const hash = computeHash(buffer);

    const exists = await File.findOne({ hash });
    if (exists) return res.status(409).send('Duplicate file');

    const file = new File({
      filename: req.file.originalname,
      contentType: req.file.mimetype,
      hash,
      data: buffer
    });

    await file.save();
    res.send('File uploaded');
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).send('Upload error');
  }
});

app.get('/download/:filename', async (req, res) => {
  try {
    const file = await File.findOne({ filename: req.params.filename });
    if (!file) return res.status(404).send('File not found');

    res.set({
      'Content-Type': file.contentType,
      'Content-Disposition': `attachment; filename="${file.filename}"`
    });
    res.send(file.data);
  } catch (err) {
    console.error('Download error:', err);
    res.status(500).send('Download error');
  }
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
