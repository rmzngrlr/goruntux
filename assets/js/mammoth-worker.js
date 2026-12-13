importScripts('/x-mammoth.js');
self.onmessage = function (e) {
  var d = e.data || {}, id = d.id, buf = d.buf;
  if (!buf) { self.postMessage({ id: id, ok: false, error: 'bos arraybuffer' }); return; }
  try {
    self.mammoth.convertToHtml({ arrayBuffer: buf }, { ignoreEmptyParagraphs: false })
      .then(function (r) { self.postMessage({ id: id, ok: true, html: (r && r.value) || '' }); })
      .catch(function (err) { self.postMessage({ id: id, ok: false, error: String(err && err.message || err) }); });
  } catch (err) { self.postMessage({ id: id, ok: false, error: String(err && err.message || err) }); }
};
