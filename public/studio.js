(() => {
    const $ = id => document.getElementById(id);
    const studio = $('studio');
    const take = $('take');
    const note = text => { $('studioNote').textContent = text; };
    let job;
    let index = 0;
    let parts = [];
    let takeSample;
    let replay;
    const INTERVIEWS_KEY = 'generatedInterviews';
    let builtInQuestions;
    let interviews = []; // [{id, title, items: [{id, title, question, followUp}]}]; the built-in one has no id
    let interviewSet;
    let interview;
    let question = '';
    let answerAudio = '';

    function stopSample() {
        if (replay) replay.pause();
        replay = null;
        $('listenSample').textContent = takeSample ? 'Nghe lại mẫu' : 'Nghe mẫu';
    }

    take.onplay = stopSample;
    $('listenSample').onclick = () => {
        if (job) return;
        if (!takeSample) return run(signal => practice('listen', signal));
        if (replay) return stopSample();
        take.pause();
        const player = new Audio('data:audio/wav;base64,' + takeSample);
        replay = player;
        $('listenSample').textContent = 'Dừng mẫu';
        player.onended = () => {
            if (replay === player) stopSample();
        };
        player.onerror = () => {
            if (replay !== player) return;
            stopSample();
            $('listenSample').textContent = 'Lỗi phát mẫu · Thử lại';
        };
        player.play().catch(player.onerror);
    };

    function clearTake() {
        answerAudio = '';
        takeSample = null;
        stopSample();
        take.pause();
        if (take.src) URL.revokeObjectURL(take.src);
        take.removeAttribute('src');
        take.load();
        take.hidden = $('transcriptBox').hidden = true;
        $('transcript').value = '';
        note('');
    }

    function cancel() {
        job?.abort();
        job = null;
        $('settings').disabled = false;
        $('abortTake').hidden = $('finishTake').hidden = true;
        $('evaluate').disabled = $('transcript').disabled = false;
    }

    async function run(work, keep = false) {
        if (job) return;
        take.pause();
        if (!keep) clearTake();
        job = new AbortController();
        const { signal } = job;
        $('abortTake').hidden = false;
        $('settings').disabled = $('evaluate').disabled = $('transcript').disabled = true;
        try {
            await work(signal);
        } catch (error) {
            if (!signal.aborted) note(error.message + ' Thử lại hoặc thoát.');
        } finally {
            if (!signal.aborted) cancel();
        }
    }

    async function request(action, data, signal) {
        const errors = {
            draft: 'Không tạo được bài. Kiểm tra mô hình hội thoại cục bộ.',
            questions: 'Không tạo được buổi phỏng vấn. Kiểm tra mô hình hội thoại cục bộ.',
            interview: 'Không nhận xét được. Kiểm tra mô hình hội thoại cục bộ.',
            review: 'Không nhận xét được. Kiểm tra mô hình hội thoại cục bộ.',
            sample: 'Không tổng hợp được giọng mẫu.',
            read: 'Không phân tích được bản đọc.',
            answer: 'Không nhận dạng được câu trả lời.'
        };
        note('Đang xử lý…');
        try {
            const response = await fetch('/api/practice/' + action, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]),
                body: JSON.stringify(data)
            });
            if (!response.ok) throw new Error();
            const result = await response.json();
            signal.throwIfAborted();
            return result;
        } catch {
            throw new Error(errors[action]);
        }
    }

    $('openStudio').onclick = () => {
        if (drill || replayLocked()) {
            statusEl.textContent = 'Hãy kết thúc lượt hội thoại hoặc Drill trước khi luyện nói đuổi.';
            return;
        }
        stopReplay();
        studio.showModal();
        if (myvad) setMic(false);
        for (const bubble of chatEl.querySelectorAll('.msg')) {
            const label = document.createElement('label');
            label.style.display = 'block';
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.value = (bubble.classList.contains('user') ? 'User: ' : 'Tutor: ') + bubble.firstChild.textContent;
            label.append(check, check.value);
            $('turns').append(label);
        }
        if (!$('turns').childElementCount) $('turns').textContent = 'Chưa có hội thoại.';
    };

    function leave() {
        if (!studio.open) return;
        cancel();
        clearTake();
        studio.close();
        $('turns').replaceChildren();
        studio.querySelectorAll('textarea').forEach(el => { el.value = ''; });
        studio.querySelectorAll('select').forEach(el => { el.selectedIndex = 0; });
        $('sourceKind').onchange();
        $('questionText').textContent = $('passage').textContent = '';
        parts = [];
        $('lesson').hidden = true;
        $('prepare').hidden = false;
        if (myvad) setMic(true);
        listening();
    }
    studio.oncancel = event => { event.preventDefault(); leave(); };
    $('leaveStudio').onclick = leave;
    window.addEventListener('pagehide', leave);
    $('abortTake').onclick = () => { cancel(); clearTake(); };

    $('sourceKind').onchange = () => {
        const source = $('sourceKind').value;
        $('material').hidden = source === 'chat';
        $('turns').hidden = source !== 'chat';
        $('original').hidden = source !== 'paste';
        $('draft').hidden = source === 'interview';
        $('interviewTopic').hidden = $('createInterview').hidden = source !== 'interview';
        $('material').placeholder = source === 'interview' ? 'Hoặc nhập chủ đề, vị trí, tin tuyển dụng để tạo buổi mới' : source === 'paste' ? 'Dán nguyên văn bài tiếng Anh' : 'Ví dụ RabbitMQ';
        $('editor').hidden = true;
        note('');
        if (source === 'interview') return loadInterviews();
    };
    $('material').oninput = $('turns').onchange = () => { $('editor').hidden = true; };

    function edit({ question, text, facts }) {
        $('promptText').value = question;
        $('scriptText').value = text;
        $('claims').value = facts;
        $('editor').hidden = false;
        note('Kiểm tra câu hỏi, bài mẫu và từng ý trước khi xác nhận.');
    }
    async function loadInterviews() {
        const topic = $('interviewTopic');
        topic.replaceChildren(new Option('Đang tải câu hỏi…', ''));
        try {
            if (!builtInQuestions) {
                const response = await fetch('/interview.json');
                if (!response.ok) throw new Error();
                builtInQuestions = await response.json();
            }
            listInterviews();
        } catch {
            topic.replaceChildren(new Option('Không tải được câu hỏi', ''));
            note('Không tải được bài phỏng vấn. Kiểm tra máy chủ rồi chọn lại nguồn.');
        }
    }
    const savedInterviews = () => JSON.parse(localStorage.getItem(INTERVIEWS_KEY) || '[]');
    const saveInterviews = saved => localStorage.setItem(INTERVIEWS_KEY, JSON.stringify(saved));

    // Generated questions are listed by number: their text would give the listening away.
    function listInterviews() {
        interviews = [{ title: 'Câu có sẵn', items: builtInQuestions }, ...savedInterviews().map(({ id, title, questions }) => ({
            id, title: title + ' · ' + new Date(Number(id)).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }),
            items: questions.map((asked, i) => ({ ...asked, id: id + ':' + i, title: 'Câu ' + (i + 1) }))
        }))];
        $('interviewTopic').replaceChildren(new Option('Chọn câu hỏi', ''), ...interviews.map(({ title, items }) => {
            const group = document.createElement('optgroup');
            group.label = title;
            group.append(...items.map(item => new Option(item.title, item.id)));
            return group;
        }));
    }
    function openInterview(set, position) {
        interviewSet = set;
        interview = set.items[position];
        $('interviewName').textContent = set.title + ' · ' + (position + 1) + ' / ' + set.items.length;
        $('nextQuestion').disabled = position === set.items.length - 1;
        $('deleteInterview').hidden = !set.id;
        openLesson(interview.question);
    }
    $('interviewTopic').onchange = () => {
        for (const set of interviews) {
            const position = set.items.findIndex(({ id }) => id === $('interviewTopic').value);
            if (position >= 0) return openInterview(set, position);
        }
    };
    $('nextQuestion').onclick = () => openInterview(interviewSet, interviewSet.items.indexOf(interview) + 1);
    $('deleteInterview').onclick = () => {
        if (!confirm('Xóa buổi "' + interviewSet.title + '"? Không khôi phục được.')) return;
        saveInterviews(savedInterviews().filter(({ id }) => id !== interviewSet.id));
        listInterviews();
        $('editLesson').onclick();
    };
    $('createInterview').onclick = () => run(async signal => {
        const topic = $('material').value.trim();
        if (!topic || topic.length > 4000) return note('Nhập từ 1 đến 4000 ký tự.');
        const saved = savedInterviews();
        const isSame = set => set.topic.toLowerCase() === topic.toLowerCase();
        const avoid = [...saved.filter(isSame), ...saved.filter(set => !isSame(set))]
            .flatMap(({ questions }) => questions.flatMap(({ question, followUp }) => [question, followUp])).slice(0, 60);
        const { title, questions } = await request('questions', { text: topic, avoid }, signal);
        const id = String(Date.now());
        try {
            saveInterviews([{ id, topic, title, questions }, ...savedInterviews()]);
        } catch {
            throw new Error('Trình duyệt không lưu được buổi phỏng vấn. Xóa bớt buổi cũ.');
        }
        $('material').value = '';
        listInterviews();
        openInterview(interviews.find(set => set.id === id), 0);
    });

    // An interview question is heard first: its text stays hidden until the learner asks for it.
    function ask(text) {
        question = text;
        $('questionText').textContent = text;
        $('interviewTools').hidden = !interview;
        showQuestion(!interview);
    }
    function showQuestion(visible) {
        $('questionText').hidden = !visible;
        $('showQuestion').textContent = visible ? 'Ẩn chữ' : 'Hiện chữ';
    }
    $('showQuestion').onclick = () => showQuestion($('questionText').hidden);
    $('followUp').onclick = () => {
        const main = question === interview.followUp;
        clearTake();
        ask(main ? interview.question : interview.followUp);
        $('followUp').textContent = main ? 'Câu hỏi xoáy' : 'Câu hỏi chính';
    };
    $('hearQuestion').onclick = () => run(async signal => {
        const feedback = $('studioNote').textContent;
        const sample = await request('sample', { text: question, speed: Number($('tempo').value) }, signal);
        note('Đang hỏi…');
        await play(sample, signal);
        if (!signal.aborted) note(feedback);
    }, true);

    $('original').onclick = () => edit({ question: '', text: $('material').value, facts: '' });
    $('draft').onclick = () => run(async signal => {
        const source = $('sourceKind').value;
        const text = source === 'chat'
            ? [...$('turns').querySelectorAll(':checked')].map(el => el.value).join('\n')
            : $('material').value;
        if (!text.trim() || text.length > 4000) return note('Nhập hoặc chọn từ 1 đến 4000 ký tự.');
        edit(await request('draft', { source, text }, signal));
    });
    $('confirmLesson').onclick = () => {
        for (const id of ['promptText', 'scriptText', 'claims']) {
            const field = $(id);
            if (!field.value.trim() || field.value.length > field.maxLength || (id === 'claims' && field.value.includes('[?]'))) {
                field.focus();
                return note('Kiểm tra mục đang chọn, bỏ dấu [?] sau khi xác minh. Tối đa ' + field.maxLength + ' ký tự.');
            }
        }
        interview = null;
        openLesson($('promptText').value);
    };
    // The learner works out interview answers alone, so there is no sample to read first.
    function openLesson(text) {
        ask(text);
        $('followUp').textContent = 'Câu hỏi xoáy';
        $('prepare').hidden = true;
        $('lesson').hidden = false;
        $('editLesson').textContent = interview ? 'Đổi chủ đề' : 'Sửa bài';
        $('level').hidden = $('practiceHint').hidden = Boolean(interview);
        $('level').selectedIndex = interview ? 3 : 0;
        $('level').onchange();
    }
    $('editLesson').onclick = () => {
        clearTake();
        $('prepare').hidden = false;
        $('lesson').hidden = true;
        $('interviewTopic').selectedIndex = 0;
    };

    function showPart(i) {
        clearTake();
        index = i;
        $('position').textContent = (i + 1) + ' / ' + parts.length;
        $('prevPart').disabled = i === 0;
        $('nextPart').disabled = i === parts.length - 1;
        $('passage').textContent = $('level').selectedIndex < 2 ? parts[i] : '';
    }
    $('prevPart').onclick = () => showPart(index - 1);
    $('nextPart').onclick = () => showPart(index + 1);
    $('tempo').onchange = clearTake;
    $('level').onchange = () => {
        const level = $('level').selectedIndex;
        $('guided').hidden = level === 3;
        $('freeAnswer').hidden = level !== 3;
        const text = $('scriptText').value.trim();
        const sentences = [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)]
            .map(s => s.segment.trim()).filter(Boolean);
        parts = level >= 2 ? [text] : level === 1 ? sentences :
            sentences.flatMap(s => s.match(/(?:\S+\s*){1,6}/g));
        showPart(0);
    };

    async function microphone(mode, signal) {
        note('Đang mở micro…');
        await micQueue;
        signal.throwIfAborted();
        // Shadowing talks over the sample: echo cancellation would cut the learner's voice with it.
        const audio = mode === 'shadow' ? { echoCancellation: false, noiseSuppression: false } : { echoCancellation: true };
        const stream = await navigator.mediaDevices.getUserMedia({ audio })
            .catch(() => { throw new Error('Không mở được micro. Kiểm tra quyền thu âm.'); });
        const stop = () => stream.getTracks().forEach(track => track.stop());
        if (signal.aborted) stop();
        signal.throwIfAborted();
        signal.addEventListener('abort', stop, { once: true });
        return stream;
    }

    function record(stream, signal, shadowSample) {
        return new Promise((resolve, reject) => {
            const recorder = new MediaRecorder(stream);
            const chunks = [];
            let timer;
            const finish = () => {
                clearTimeout(timer);
                if (recorder.state !== 'inactive') recorder.stop();
                stream.getTracks().forEach(track => track.stop());
                $('finishTake').hidden = true;
            };
            const fail = () => {
                reject(new Error('Mất kết nối micro.'));
                finish();
            };
            stream.getAudioTracks()[0].onended = fail;
            recorder.onerror = fail;
            recorder.ondataavailable = e => chunks.push(e.data);
            recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }));
            recorder.start();
            signal.addEventListener('abort', finish, { once: true });
            if (shadowSample) {
                play(shadowSample, signal).then(() => {
                    if (!signal.aborted && recorder.state !== 'inactive') timer = setTimeout(finish, 5000);
                }, error => { reject(error); finish(); });
            } else {
                timer = setTimeout(finish, 60000);
            }
            $('finishTake').hidden = false;
            $('finishTake').onclick = finish;
            note('Đang thu… Bấm Dừng thu khi nói xong.');
        });
    }

    function play(sample, signal) {
        return new Promise((resolve, reject) => {
            const player = new Audio('data:audio/wav;base64,' + sample.audio);
            signal.addEventListener('abort', () => { player.pause(); resolve(); }, { once: true });
            player.onended = resolve;
            player.onerror = () => reject(new Error('Không phát được mẫu.'));
            player.play().catch(reject);
        });
    }

    async function encode(blob) {
        const context = new OfflineAudioContext(1, 1, 16000);
        const decoded = await context.decodeAudioData(await blob.arrayBuffer());
        const wav = float32ToWav(decoded.getChannelData(0).subarray(0, 960000));
        const bytes = new Uint8Array(await wav.arrayBuffer(), 44);
        let raw = '';
        for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
        return btoa(raw);
    }

    function describe(metrics) {
        if (!metrics) return 'không đủ tín hiệu';
        return metrics.wpm + ' từ/phút · nghỉ sau ' +
            (metrics.pauses.length ? metrics.pauses.join(' s, ') + ' s' : '—') +
            ' · cuối câu ' + (metrics.contour || 'chưa rõ');
    }

    // null when the sounds could not be checked.
    function describeMistakes(mistakes) {
        return mistakes && (mistakes.map(m => m.word + ' · ' + describeMistake(m.expected, m.heard)).join('\n')
            || 'Chưa phát hiện âm cần luyện.');
    }

    async function practice(mode, signal) {
        const text = parts[index];
        const sample = mode === 'answer' ? null : await request('sample', { text, speed: Number($('tempo').value) }, signal);
        signal.throwIfAborted();
        if (mode === 'listen' || mode === 'read') {
            note('Đang phát mẫu…');
            await play(sample, signal);
            signal.throwIfAborted();
            if (mode === 'listen') return note('Mẫu · ' + describe(sample.metrics));
        }
        const stream = await microphone(mode, signal);
        signal.throwIfAborted();
        const blob = await record(stream, signal, mode === 'shadow' && sample);
        signal.throwIfAborted();
        take.src = URL.createObjectURL(blob);
        take.hidden = false;
        if (sample) {
            takeSample = sample.audio;
            $('listenSample').textContent = 'Nghe lại mẫu';
        }
        if (mode === 'shadow') return note('Nghe lại để kiểm tra. Nếu chỉ nghe tiếng mẫu hoặc im lặng, hãy đeo tai nghe, kiểm tra micro và thu lại. Chọn Đọc sau mẫu để phân tích riêng.');
        const audio = await encode(blob);
        signal.throwIfAborted();
        const result = await request(mode, { audio, text: mode === 'read' ? text : '', sampleId: sample?.sampleId, interview: Boolean(interview) }, signal);
        if (result.echo) return note('Chưa tách được giọng bạn khỏi tiếng mẫu. Hãy đeo tai nghe và thu lại.');
        if (result.retry) return note('Chưa nghe rõ giọng nói. Kiểm tra micro và thu lại.');
        if (mode === 'answer') {
            answerAudio = audio;
            $('transcriptBox').hidden = false;
            $('transcript').value = result.heard;
            return note('Kiểm tra lời nhận dạng trước khi nhận xét.');
        }
        const mistakes = describeMistakes(result.mistakes);
        const difference = sample.metrics && result.metrics.wpm - sample.metrics.wpm;
        const pace = !difference ? '' : (difference > 0 ? 'Nhanh hơn ' : 'Chậm hơn ') +
            Math.abs(difference) + ' từ/phút so với mẫu.';
        note(['Nghe được · ' + result.heard, 'Mẫu · ' + describe(sample.metrics),
            'Bạn · ' + describe(result.metrics), pace, 'Ước tính theo số từ mẫu, tính từ lúc bắt đầu nói.',
            mistakes ??
                'Không phân tích được âm. Thử câu dưới 30 giây hoặc kiểm tra model.'].join('\n'));
    }
    for (const [id, mode] of Object.entries({ repeatSample: 'read', shadowSample: 'shadow', freeAnswer: 'answer' })) {
        $(id).onclick = () => run(signal => practice(mode, signal));
    }
    $('evaluate').onclick = () => run(async signal => {
        const text = $('transcript').value.trim();
        if (!text || text.length > 2000) return note('Kiểm tra lời đã nói, tối đa 2000 ký tự.');
        if (interview) {
            const { language, mistakes } = await request('interview', { text, question, audio: answerAudio }, signal);
            return note([
                ...language ? ['Chính tả\n' + language.spelling, 'Ngữ pháp\n' + language.grammar, 'Câu đã sửa\n' + language.corrected]
                    : ['Chưa sửa được chính tả và ngữ pháp. Kiểm tra mô hình hội thoại cục bộ rồi bấm nhận xét lại.'],
                'Phát âm\n' + (describeMistakes(mistakes) ?? 'Chưa chấm được phát âm. Kiểm tra model phân tích âm.')
            ].join('\n\n'));
        }
        const result = await request('review', { text, question, facts: $('claims').value }, signal);
        note(['Diễn đạt · ' + result.language, 'Kỹ thuật · ' + result.technical, 'Nói lại · ' + result.retry].join('\n\n'));
    }, true);
})();
