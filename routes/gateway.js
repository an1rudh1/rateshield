const express = require('express');
const router = express.Router();

const TARGET = 'http://localhost:4000'; // comes from the database in phase 4

// keep the body as it is, we only pass it along
router.use(express.raw({ type: '*/*' }));

router.use(async (req, res) => {
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';

  try {
    const reply = await fetch(TARGET + req.originalUrl, {
      method: req.method,
      headers: { 'content-type': req.get('content-type') || 'application/json' },
      body: hasBody ? req.body : undefined,
      signal: AbortSignal.timeout(5000), // don't wait forever
    });

    const data = Buffer.from(await reply.arrayBuffer());
    res.status(reply.status);
    res.type(reply.headers.get('content-type') || 'text/plain');
    res.send(data);
  } catch (err) {
    console.log('Backend error:', err.message);
    res.status(502).json({ error: 'Backend not reachable' });
  }
});

module.exports = router;
