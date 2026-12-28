(() => {
    const studio = document.getElementById('studio');
    const tip = document.createElement('aside');
    tip.setAttribute('role', 'status');
    tip.lang = 'vi';
    tip.style.cssText = 'position:fixed;z-index:9999;box-sizing:border-box;width:max-content;max-width:min(330px,calc(100vw - 24px));padding:12px 16px;border-radius:12px;background:#172538;color:white;box-shadow:0 5px 20px #0003;font:15px/1.5 system-ui;pointer-events:none;overflow-wrap:anywhere;user-select:none';
    Object.assign(tip.style, { overflowY: 'auto', overscrollBehavior: 'contain' });
    const title = document.createElement('strong');
    const ipa = document.createElement('div');
    ipa.style.color = '#99f6e4';
    const meaning = document.createElement('div');
    tip.append(title, ipa, meaning);
    const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });
    let timer, request, activeRange;

    function dismiss() {
        clearTimeout(timer);
        request?.abort();
        request = null;
        activeRange = null;
        tip.remove();
    }

    function position(range) {
        const box = range.getBoundingClientRect();
        const viewport = window.visualViewport;
        const { offsetLeft: x, offsetTop: y, width, height } = viewport ||
            { offsetLeft: 0, offsetTop: 0, width: innerWidth, height: innerHeight };
        const above = box.top - y - 12;
        const below = y + height - box.bottom - 12;
        tip.style.maxWidth = Math.min(330, width - 24) + 'px';
        tip.style.maxHeight = Math.min(height - 16, Math.max(80, above - 8, below - 8)) + 'px';
        const { offsetWidth: w, offsetHeight: h } = tip;
        tip.style.pointerEvents = tip.scrollHeight > tip.clientHeight ? 'auto' : 'none';
        tip.style.left = Math.max(x + 12, Math.min(x + width - w - 12, box.left + (box.width - w) / 2)) + 'px';
        const top = above >= h + 8 || above > below ? box.top - h - 12 : box.bottom + 12;
        tip.style.top = Math.max(y + 8, Math.min(y + height - h - 8, top)) + 'px';
    }

    async function lookup() {
        const selection = getSelection();
        if (!selection.rangeCount || selection.isCollapsed || (!studio.open && document.getElementById('language').value !== 'en')) return;
        const range = selection.getRangeAt(0);
        const node = range.commonAncestorContainer;
        const root = (node.nodeType === 1 ? node : node.parentElement)?.closest(
            studio.open ? '#passage, #questionText' : '.msg > div:first-child'
        );
        if (!root || !root.getClientRects().length) return;
        const raw = range.toString();
        const text = raw.trim();
        if (!/[a-z]/i.test(text) || text.length > 120) return;
        const prefix = range.cloneRange();
        prefix.selectNodeContents(root);
        prefix.setEnd(range.startContainer, range.startOffset);
        const start = prefix.toString().length + raw.indexOf(text);
        const part = sentences.segment(root.textContent).containing(start);
        const inSentence = part && part.segment.length <= 500 && part.segment.startsWith(text, start - part.index);
        const sentence = inSentence ? part.segment : text;
        const offset = inSentence ? start - part.index : 0;
        const controller = request = new AbortController();
        activeRange = range;
        title.textContent = text;
        ipa.textContent = '';
        meaning.textContent = 'Đang tra…';
        (studio.open ? studio : document.body).append(tip);
        tip.scrollTop = 0;
        position(range);
        const data = {};
        function render(done) {
            if (controller.signal.aborted) return;
            if (data.ipa || data.meaning) {
                ipa.textContent = data.ipa ? '/' + data.ipa + '/' : done ? 'Chưa có IPA' : 'Đang tra IPA…';
                meaning.textContent = data.meaning || (done ? 'Chưa có nghĩa tiếng Việt' : 'Đang tra nghĩa…');
            } else if (done) {
                meaning.textContent = 'Không tra được. Chọn lại để thử.';
            }
            position(range);
        }
        try {
            const response = await fetch('/api/lookup', {
                method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
                body: JSON.stringify({ text, sentence, offset }), signal: controller.signal
            });
            if (response.ok && response.headers?.get('Content-Type')?.includes('application/x-ndjson')) {
                for await (const update of readEvents(response)) {
                    if (controller.signal.aborted) return;
                    Object.assign(data, update);
                    render(false);
                }
            } else if (response.ok) Object.assign(data, await response.json());
        } catch { /* Show the retry hint below. */ }
        render(true);
    }

    document.addEventListener('selectionchange', () => {
        dismiss();
        if (!getSelection().isCollapsed) timer = setTimeout(lookup, 260);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            if (tip.isConnected) event.preventDefault();
            dismiss();
        }
    });
    // The dialog close event can arrive a frame after the response.
    new MutationObserver(dismiss).observe(studio, { attributes: true, attributeFilter: ['open'] });
    studio.addEventListener('change', dismiss);
    studio.addEventListener('click', event => {
        if (event.target.closest('button')) dismiss();
    });
    const reposition = () => { if (activeRange) position(activeRange); };
    window.addEventListener('resize', reposition);
    window.visualViewport?.addEventListener('resize', reposition);
    window.visualViewport?.addEventListener('scroll', reposition);
    tip.addEventListener('mousedown', event => event.preventDefault());
    document.addEventListener('scroll', event => {
        if (event.target !== tip) dismiss();
    }, true);
})();
