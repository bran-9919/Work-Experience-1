const path = require('path');
const express = require('express');
const { sendToSupport } = require('./support');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

const MIN_FILL_MS = 3000;

function isSpamSubmission(body) {
  const honeypot = String(body.website || '').trim();
  if (honeypot) {
    return true;
  }

  const loadedAt = Number(body.formLoadedAt);
  if (!Number.isFinite(loadedAt)) {
    return true;
  }

  return Date.now() - loadedAt < MIN_FILL_MS;
}

app.post('/contact', (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();
  const message = (req.body.message || '').trim();

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: 'Please fill in your name, email and message.' });
  }

  // Drop spam quietly: bots that see the same success message as real users move on.
  if (isSpamSubmission(req.body)) {
    return res.json({ ok: true });
  }

  sendToSupport({ name, email, message });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Calico Media site running at http://localhost:${PORT}`);
});
