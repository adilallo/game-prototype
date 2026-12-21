// Optional localhost-only live copy preview. No gameplay state crosses
// origins. Keep the ordinary standalone journey independent of the editor.
(() => {
  if (location.origin !== 'http://127.0.0.1:8093' || new URLSearchParams(location.search).get('atlas') !== '1') return;
  const atlas = 'http://127.0.0.1:8072';
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Connected Atlas wording';
  frame.referrerPolicy = 'no-referrer';
  window.addEventListener('message', event => {
    if (event.origin !== atlas || event.source !== frame.contentWindow ||
        event.data?.type !== 'connected-wording' || !Array.isArray(event.data.edits)) return;
    const reader = window.PLEB_CONNECTED;
    reader.previewEdits(event.data.edits);
    const dialog = document.querySelector('#channel[open]');
    if (!dialog) return;
    for (const row of dialog.querySelectorAll('[data-atlas-line]')) {
      const line = window.PLEB_ATLAS[row.dataset.atlasLine];
      row.querySelector('[data-utterance]').textContent = reader.display(line);
    }
    const choices = dialog.querySelectorAll('[data-atlas-choice]');
    if (choices.length>1) for (const button of choices) {
      button.textContent = reader.display(window.PLEB_ATLAS[button.dataset.atlasChoice]);
    }
  });
  frame.src = atlas + '/narrative/wording.html';
  document.body.append(frame);
})();
