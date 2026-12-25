// How to say every English sound, for a Vietnamese speaker who does not read phonetic symbols.
//   write: the nearest Vietnamese spelling; foreign: Vietnamese has no such sound
//   name: how to refer to the sound, when the spelling is not enough; like: a word that has it
//   tip: what to do with the mouth; pose: key of MOUTHS
const SOUNDS = {
    p: { write: 'p', like: 'pen', pose: 'lips', tip: 'Mím hai môi, rồi bật ra kèm một luồng hơi mạnh. Cổ không rung.' },
    b: { write: 'b', like: 'book', pose: 'lips', tip: 'Mím hai môi rồi bật ra, cổ rung.' },
    t: { write: 't', like: 'tea', pose: 'ridge', tip: 'Đầu lưỡi chạm lợi ngay sau răng trên để chặn hơi, rồi bật ra. Cổ không rung.' },
    d: { write: 'đ', like: 'day', pose: 'ridge', tip: 'Đầu lưỡi chạm lợi ngay sau răng trên để chặn hơi, rồi bật ra, cổ rung.' },
    ɾ: { write: 'đ', like: 'water', pose: 'ridge', tip: 'Đầu lưỡi gõ rất nhanh một cái vào lợi trên, như "đ" lướt.' },
    ʔ: { write: 't', like: 'button', tip: 'Nghẹn hơi ở cổ họng một chút rồi thả ra.' },
    k: { write: 'k', like: 'book', pose: 'back', tip: 'Nâng cuống lưỡi chạm phía sau vòm miệng để chặn hơi, rồi bật ra.' },
    g: { write: 'g', like: 'go', pose: 'back', tip: 'Nâng cuống lưỡi chạm phía sau vòm miệng để chặn hơi, rồi bật ra, cổ rung.' },
    f: { write: 'f', like: 'five', pose: 'teethOnLip', tip: 'Răng trên chạm nhẹ môi dưới, thổi hơi ra liên tục. Cổ không rung.' },
    v: { write: 'v', like: 'very', pose: 'teethOnLip', tip: 'Răng trên chạm nhẹ môi dưới, đẩy hơi ra liên tục, cổ rung.' },
    θ: { write: 'th', foreign: true, like: 'think', pose: 'betweenTeeth', tip: 'Ló đầu lưỡi giữa hai hàm răng, thổi hơi ra liên tục. Cổ không rung.' },
    ð: { write: 'dh', name: 'th rung', foreign: true, like: 'this', pose: 'betweenTeeth', tip: 'Ló đầu lưỡi giữa hai hàm răng, đẩy hơi ra liên tục, cổ rung.' },
    s: { write: 's', like: 'see', pose: 'hiss', tip: 'Đầu lưỡi gần sát lợi trên nhưng không chạm, để hơi xì qua khe hẹp.' },
    z: { write: 'z', foreign: true, like: 'zoo', pose: 'hiss', tip: 'Đặt miệng như "s", nhưng cho cổ rung.' },
    ʃ: { write: 'sh', foreign: true, like: 'she', pose: 'hush', tip: 'Kéo lưỡi lùi về sau một chút, chu môi ra, xì hơi như khi bảo "suỵt".' },
    ʒ: { write: 'zh', foreign: true, like: 'vision', pose: 'hush', tip: 'Đặt miệng như "sh", nhưng cho cổ rung.' },
    tʃ: { write: 'ch', like: 'cheap', pose: 'hushStop', tip: 'Lưỡi chạm phía sau lợi trên để chặn hơi, rồi bật ra thành tiếng "sh". Môi hơi chu.' },
    dʒ: { write: 'j', foreign: true, like: 'job', pose: 'hushStop', tip: 'Đặt miệng như "ch", nhưng cho cổ rung.' },
    m: { write: 'm', like: 'me', pose: 'lipsNose', tip: 'Mím hai môi, cho hơi ra mũi.' },
    n: { write: 'n', like: 'no', pose: 'ridgeNose', tip: 'Đầu lưỡi chạm lợi ngay sau răng trên và giữ ở đó, cho hơi ra mũi.' },
    ŋ: { write: 'ng', like: 'sing', pose: 'backNose', tip: 'Nâng cuống lưỡi chạm phía sau vòm miệng và giữ ở đó, cho hơi ra mũi.' },
    l: { write: 'l', like: 'light', pose: 'side', tip: 'Đầu lưỡi chạm lợi ngay sau răng trên và giữ ở đó, cho hơi thoát ra hai bên lưỡi.' },
    ɹ: { write: 'r', like: 'red', pose: 'curl', tip: 'Nhấc lưỡi lên và lùi về sau, không chạm vào đâu cả. Môi hơi tròn, cổ rung.' },
    w: { write: 'w', like: 'we', pose: 'round', tip: 'Chu tròn môi như sắp đọc "u", rồi mở nhanh sang âm sau.' },
    j: { write: 'y', like: 'yes', pose: 'spread', tip: 'Đặt miệng như đọc "i", rồi lướt nhanh sang âm sau.' },
    h: { write: 'h', like: 'he', tip: 'Thở nhẹ một hơi ra, rồi vào âm sau ngay.' },

    i: { write: 'ii', name: 'i dài', like: 'sheep', pose: 'spread', tip: 'Bè hai mép miệng như đang cười, đọc "i" căng và kéo dài.' },
    ɪ: { write: 'i', name: 'i ngắn', like: 'ship', pose: 'loose', tip: 'Thả lỏng môi và lưỡi, đọc thật ngắn, hơi ngả về "ê".' },
    ᵻ: { write: 'i', name: 'i ngắn', like: 'roses', pose: 'loose', tip: 'Đọc "i" thật ngắn và nhẹ.' },
    ɛ: { write: 'e', like: 'bed', pose: 'mid', tip: 'Mở miệng vừa phải như đọc "e", ngắn gọn.' },
    æ: { write: 'ae', name: 'a bẹt', foreign: true, like: 'cat', pose: 'wide', tip: 'Hạ hàm xuống thật thấp, bè hai mép miệng, đọc giữa "a" và "e".' },
    ʊ: { write: 'u', name: 'u ngắn', like: 'book', pose: 'looseRound', tip: 'Môi chỉ hơi tròn, thả lỏng, đọc thật ngắn, hơi ngả về "ư".' },
    u: { write: 'uu', name: 'u dài', like: 'food', pose: 'round', tip: 'Chu tròn môi, đọc "u" căng và kéo dài.' },
    ə: { write: 'ơ' }, ɐ: { write: 'ơ' }, ʌ: { write: 'â' }, ɜ: { write: 'ơr' }, ɑ: { write: 'a' }, ɔ: { write: 'o' },
    aɪ: { write: 'ai' }, aʊ: { write: 'ao' }, eɪ: { write: 'ây' }, oʊ: { write: 'âu' }, ɔɪ: { write: 'oi' },
};

// What goes wrong, by the sound needed and the one heard: what to change first.
const CONFUSIONS = {
    θ: { t: 'Anh đang chặn hơi rồi bật ra.', s: 'Lưỡi anh đang ở sau răng.' },
    ð: { d: 'Anh đang chặn hơi rồi bật ra.', z: 'Lưỡi anh đang ở sau răng.' },
    v: { b: 'Hai môi anh đang chạm nhau.', w: 'Môi anh đang chu tròn.', j: 'Răng anh chưa chạm môi.' },
    f: { p: 'Hai môi anh đang mím lại rồi bật.' },
    ʃ: { s: 'Lưỡi anh đang quá gần răng.' },
    tʃ: { ʃ: 'Anh đang xì hơi ngay từ đầu. Chặn hơi lại trước, rồi mới bật ra.', t: 'Anh đang dừng ở "t". Bật ra xong phải xì tiếp thành "sh".' },
    dʒ: { z: 'Anh đang để hơi ra liên tục. Chặn hơi lại trước, rồi mới bật ra.', ʒ: 'Anh đang để hơi ra liên tục. Chặn hơi lại trước, rồi mới bật ra.' },
    ɹ: { l: 'Đầu lưỡi anh đang chạm lợi.', z: 'Lưỡi anh đang quá gần răng.' },
    l: { n: 'Hơi của anh đang ra mũi. Thử bịt mũi: vẫn đọc được âm này là đúng.' },
    p: { b: 'Thiếu luồng hơi bật ra. Để tay trước miệng, phải thấy hơi phả vào tay.' },
    ɪ: { i: 'Anh đang đọc dài và căng quá.' },
    i: { ɪ: 'Anh đang đọc ngắn quá.' },
    æ: { ɛ: 'Miệng anh mở chưa đủ.' },
    ʊ: { u: 'Anh đang đọc dài và chu môi quá.' },
};

// Mouth positions for vocal-tract-viz, with the place where the mouth closes or narrows. Set by hand
// and compared with the drawings in github.com/drammock/phonetics-teaching-assets: the library's own
// table draws "s" like "t" and "r" like "sh".
const HISSING = { friction: 1, flowOral: 1 };
const STOPPED = { closure: 1 };
const THROUGH_NOSE = { closure: 1, velumLower: 1, flowNasal: 1 };
const MOUTHS = {
    lips: { caption: 'hai môi mím lại', tongueFront: 0.4, tongueHeight: 0.35, tipLift: 0, jawOpen: 0, lipClose: 1, contact: [160, 445], ...STOPPED },
    lipsNose: { caption: 'hai môi mím, hơi ra mũi', tongueFront: 0.4, tongueHeight: 0.35, tipLift: 0, jawOpen: 0, lipClose: 1, contact: [160, 445], ...THROUGH_NOSE },
    teethOnLip: { caption: 'răng trên chạm môi dưới', tongueFront: 0.4, tongueHeight: 0.35, tipLift: 0, jawOpen: 0.04, lipTuck: 1, contact: [208, 446], ...HISSING },
    betweenTeeth: { caption: 'đầu lưỡi giữa hai hàm răng', tongueFront: 0.9, tongueHeight: 0.55, tipLift: 0.15, tipForward: 1, jawOpen: 0.26, contact: [226, 456], ...HISSING },
    ridge: { caption: 'đầu lưỡi chặn ở lợi trên', tongueFront: 0.85, tongueHeight: 0.6, tipLift: 1, tongueSqueeze: 0.5, jawOpen: 0.2, contact: [275, 398], ...STOPPED },
    ridgeNose: { caption: 'đầu lưỡi giữ ở lợi trên, hơi ra mũi', tongueFront: 0.85, tongueHeight: 0.6, tipLift: 1, tongueSqueeze: 0.5, jawOpen: 0.2, contact: [275, 398], ...THROUGH_NOSE },
    side: { caption: 'đầu lưỡi chạm lợi trên, hơi ra hai bên', tongueFront: 0.5, tongueHeight: 0.4, tipLift: 1, jawOpen: 0.35, closure: 1, flowOral: 1, contact: [275, 398] },
    hiss: { caption: 'đầu lưỡi gần lợi trên, có khe hẹp', tongueFront: 0.85, tongueHeight: 0.55, tipLift: 0.78, jawOpen: 0.1, contact: [275, 398], ...HISSING },
    hush: { caption: 'lưỡi lùi lại, môi chu ra', tongueFront: 0.72, tongueHeight: 0.8, tipLift: 0.5, jawOpen: 0.12, lipRound: 0.7, contact: [320, 368], ...HISSING },
    hushStop: { caption: 'lưỡi chặn sau lợi trên, môi chu ra', tongueFront: 0.78, tongueHeight: 0.75, tipLift: 0.95, tongueSqueeze: 0.8, jawOpen: 0.12, lipRound: 0.6, contact: [300, 380], ...STOPPED },
    back: { caption: 'cuống lưỡi chặn phía sau', tongueFront: 0.03, tongueHeight: 0.97, tipLift: 0, tongueSqueeze: 1, jawOpen: 0.34, contact: [620, 328], ...STOPPED },
    backNose: { caption: 'cuống lưỡi chặn phía sau, hơi ra mũi', tongueFront: 0.03, tongueHeight: 0.97, tipLift: 0, tongueSqueeze: 0.6, jawOpen: 0.3, contact: [640, 350], ...THROUGH_NOSE },
    curl: { caption: 'lưỡi nhấc lên và lùi lại, không chạm đâu', tongueFront: 0.3, tongueHeight: 0.7, tipLift: 0.65, jawOpen: 0.25, lipRound: 0.5, flowOral: 1 },
    round: { caption: 'môi chu tròn', tongueFront: 0.1, tongueHeight: 0.92, jawOpen: 0.1, lipRound: 1, flowOral: 1 },
    looseRound: { caption: 'môi hơi tròn, thả lỏng', tongueFront: 0.26, tongueHeight: 0.75, jawOpen: 0.25, lipRound: 0.5, flowOral: 1 },
    spread: { caption: 'lưỡi nâng cao, miệng gần khép', tongueFront: 1, tongueHeight: 0.85, jawOpen: 0.1, flowOral: 1 },
    loose: { caption: 'lưỡi thấp hơn, thả lỏng', tongueFront: 0.8, tongueHeight: 0.7, jawOpen: 0.28, flowOral: 1 },
    mid: { caption: 'miệng mở vừa', tongueFront: 0.82, tongueHeight: 0.5, jawOpen: 0.5, flowOral: 1 },
    wide: { caption: 'hàm hạ thật thấp', tongueFront: 0.85, tongueHeight: 0.15, jawOpen: 0.95, flowOral: 1 },
};

function soundName(sound) {
    const { name, write, like } = SOUNDS[sound] || { write: sound };
    return like ? `"${name || write}" (như trong "${like}")` : `"${write}"`;
}

// "needed" but "heard", or left out when heard is empty.
function describeMistake(expected, heard) {
    return heard ? `âm ${soundName(expected)} đang nghe giống ${soundName(heard)}` : `thiếu âm ${soundName(expected)}`;
}

function howToFix(expected, heard) {
    const change = heard ? CONFUSIONS[expected]?.[heard] : 'Đừng bỏ qua âm này.';
    return [change, SOUNDS[expected]?.tip].filter(Boolean).join(' ');
}

// "SPIA": a syllable spelled with SOUNDS[…].write; onSound(text, foreign) gets every piece in order.
function spellSyllable({ sounds, stressed }, emphasise, onSound) {
    sounds.forEach((sound, i) => {
        const { write, foreign } = SOUNDS[sound] || { write: sound };
        const glidesOn = ['i', 'ɪ', 'ʊ'].includes(sound) && sounds[i + 1] === 'ə';
        const glide = sound === 'ə' && ['i', 'ɪ', 'ʊ'].includes(sounds[i - 1]);
        const text = glide ? 'a' : glidesOn ? write[0] : write; // "experience": spia, not spiiơ
        onSound(emphasise && stressed ? text.toUpperCase() : text, Boolean(foreign));
    });
}

// Draws a mouth into host and keeps its airflow moving while it is on the page.
function drawMouth(host, pose) {
    const { caption, ...position } = MOUTHS[pose];
    const mouth = new VocalTract.VocalTract(host, { labels: false });
    mouth.element.setAttribute('viewBox', '60 190 776 620'); // without the neck
    mouth.element.setAttribute('aria-label', caption);
    mouth.set(position, 0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const move = (now) => {
        if (!mouth.element.isConnected) return;
        mouth.set({}, now);
        requestAnimationFrame(move);
    };
    requestAnimationFrame(move);
}
