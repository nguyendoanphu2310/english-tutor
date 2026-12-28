# Technical English Shadowing — luyện trình bày kỹ thuật bằng tiếng Anh

- **Mã task:** 2026122702
- **Status:** VERIFIED (PARTIAL — người học đã luyện thử và đồng ý đóng task ngày 2026-12-28, chưa kiểm hết từng tiêu chí)
- **Risk:** HIGH — thu và phát đồng thời làm thay đổi cách điều phối micro, ngắt lời và hủy lượt. Lỗi thu lẫn tiếng mẫu có thể làm sai phản hồi mà người học khó nhận ra.
- **Class:** HARD — dữ liệu giọng nói và nội dung hội thoại. Cần duyệt cách xử lý dữ liệu và kiến trúc trước khi code.
- **AI-OS:** 1.4.0
- **Cơ sở:** main tại db75ca14306663188b9e5af51198603834f8020a, 2026-12-27. Anh đã chọn 1D, 2C, 3C và cho phép ghi task lên main. Lệnh triển khai task 2026122702 ngày 2026-12-27 được hiểu là duyệt mục 5.

## 1. Yêu cầu

Người học chọn một tình huống lập trình, luyện theo giọng mẫu rồi tự giải thích bằng lời của mình. Ba nguồn bài, hai cách luyện và toàn bộ nhóm phản hồi đều thuộc phạm vi. Các chi tiết trải nghiệm và kỹ thuật dưới đây là đề xuất để duyệt.

Ví dụ câu hỏi “How do you prevent duplicate processing when a message is redelivered?” Bài mẫu “We store a message ID so we can recognize a delivery we've already processed.” Khi tự nói, người học có thể diễn đạt khác hoặc giải thích giải pháp khác có cơ sở. Không gán ví dụ này thành kinh nghiệm thật của người học.

### Tiêu chí nghiệm thu

- AC1. Nếu chọn chủ đề RabbitMQ, khi tạo bài thì có câu hỏi kỹ thuật và câu trả lời mẫu bằng tiếng Anh đúng chủ đề.
- AC2. Nếu dán đoạn tiếng Anh tự soạn, khi tạo bài thì người học xem được nguyên văn trước khi chấp nhận bất kỳ chỉnh sửa nào.
- AC3. Nếu chọn một số lượt hội thoại Việt hoặc Anh, khi tạo bài thì bản nháp tiếng Anh chỉ dùng kinh nghiệm có trong phần đã chọn và đánh dấu chi tiết cần xác nhận.
- AC4. Nếu có bản nháp, khi sửa và xác nhận thì cả văn bản luyện và audio mẫu đều theo bản đã sửa.
- AC5. Nếu bài có câu dài hơn 6 từ, khi nghe cả bài hoặc từng câu ở tốc độ chậm và thường thì không bị cắt bởi giới hạn Drill.
- AC6. Nếu ở bước đọc lại, khi mẫu kết thúc thì bắt đầu lượt thu riêng và cho nghe lại giọng vừa thu.
- AC7. Nếu ở bước nói đuổi, khi người học bắt đầu nói giữa câu thì mẫu tiếp tục phát và bản thu giữ được phần nói chồng thời gian lẫn phần cuối sau mẫu.
- AC8. Nếu đang luyện, khi chuyển từ cụm có chữ sang câu rồi cả đoạn ẩn chữ thì có thể lùi lại hoặc lặp đoạn đang chọn.
- AC9. Nếu đọc sai một từ trong mẫu kiểm có nhãn, khi nhận phản hồi phát âm thì thấy từ và âm cần luyện dựa trên âm thanh.
- AC10. Nếu đọc cùng câu ở hai tốc độ, khi so với mẫu thì kết quả chỉ đúng lượt chậm hơn và hiển thị tốc độ kèm đơn vị.
- AC11. Nếu thêm một khoảng nghỉ giữa cụm, khi xem phản hồi nhịp thì thấy vị trí ngắt khác mẫu.
- AC12. Nếu hai bản thu có hướng cao độ cuối câu trái ngược, khi xem ngữ điệu thì phản hồi phân biệt được hướng lên và xuống ở đoạn có tiếng hữu thanh.
- AC13. Nếu chuyển sang tự nói, khi ẩn bài mẫu thì vẫn thấy câu hỏi và có thể ghi một câu trả lời độc lập.
- AC14. Nếu diễn đạt khác nhưng đủ ý, khi đánh giá thì phản hồi ghi nhận ý đúng và tách nhận xét diễn đạt khỏi nhận xét kỹ thuật.
- AC15. Nếu câu trả lời trái với một ý có căn cứ trong bài kiểm, khi đánh giá thì chỉ rõ mệnh đề, căn cứ và gợi ý sửa. Khi thiếu căn cứ phải nêu phần chưa thể kết luận.
- AC16. Nếu chỉ có im lặng hoặc tiếng mẫu lọt vào mic, khi kết thúc thì không báo người học đọc đúng và có hướng dẫn thu lại.
- AC17. Nếu mất quyền mic, lỗi tổng hợp tiếng hoặc thiếu model phân tích, khi bước tương ứng thất bại thì báo rõ phần bị ảnh hưởng và cho thử lại hoặc thoát, không sinh điểm giả.
- AC18. Nếu thoát, đổi ngôn ngữ hoặc hủy giữa lượt, khi kết quả cũ về muộn thì không phát lại mẫu, ghi vào hội thoại hoặc chiếm mic của chế độ mới.
- AC19. Nếu kết thúc hoặc hủy bài, khi kiểm tra dữ liệu thì không còn bản thu luyện trên máy chủ hay URL công khai và không có yêu cầu gửi dữ liệu luyện ra dịch vụ ngoài.
- AC20. Nếu quay lại hội thoại, khi thử nói chen, nghe lại và Drill thì các hành vi cũ vẫn hoạt động theo tùy chọn trước đó.
- AC21. Sau khi đọc sau mẫu và có phản hồi, người học có thể nghe lại đúng mẫu vừa phát nhiều lần, dừng hoặc chuyển sang nghe giọng mình mà vẫn giữ bản thu và toàn bộ phân tích của lượt hiện tại.

## 2. Đã đọc và đối chiếu

Dự án không đặt mã cho các ràng buộc dưới đây. Dẫn dòng tại commit gốc.

- CLAUDE.md:3–12, .ai/CONTEXT.md:15–49. Đi theo các hàng luồng nói, ranh giới, quyết định và vị trí tài liệu. docs/HOW_TO_USE.md:18–27 quy định task và TODO.md.
- .ai/INVARIANTS.md:8 và .ai/DECISIONS.md:8 chưa có mục khóa. .ai/BOUNDARIES.md:8 và .ai/CURRENT.md:9–20 mô tả giai đoạn cũ. Đối chiếu .ai/SYSTEM_MAP.md:8–65 với code có worker và Drill.
- public/index.html:482–565,620–668,892–1030 điều phối mic, replay, Drill, hội thoại và VAD. server.js:36–37,83–138,176–204,308–354 xử lý worker, lưu âm, TTS, talk và Drill.
- speech_worker.py:60–90 có transcribe, speak, pronounce và drill. pronunciation.py:97,331–349,373 có đối chiếu âm. package.json:6–8 chỉ có test placeholder.
- TODO.md:3–11 và dòng 4 từng hồ sơ sau đều đã được đối chiếu. Header là nguồn trạng thái, gồm cả các giới hạn VERIFIED (PARTIAL).
  - docs/tasks/2026121901-multi-language-practice.md:4
  - docs/tasks/2026121902-barge-in-merge-turn.md:4
  - docs/tasks/2026121903-faster-first-reply.md:4
  - docs/tasks/2026121904-pronunciation-feedback.md:4
  - docs/tasks/2026121905-vietnamese-help-and-text-chat.md:4
  - docs/tasks/2026121906-better-english-recognition.md:4
  - docs/tasks/2026122501-replay-voice.md:4
  - docs/tasks/2026122502-pronunciation-drill.md:4
  - docs/tasks/2026122701-side-practice-input.md:4
- Đã tra theo đường dẫn, setMic, openDrill và sendTurn. Không thấy task còn chờ review hay PR mở trên GitHub lúc kiểm tra. Lịch sử liên quan gồm fba2fb1, 6f96b1d, 07ad3d9. Không thấy luồng nói đuổi hoặc đo ngữ điệu trong các file runtime trên.
- Quy chuẩn từ AI-OS.rar: AI-OS/README.md §3, CORE/RULES.md R-01 đến R-18, CORE/THINKING_STYLE.md §1–2, CORE/DECISION_POLICY.md §4–7, ENGINEERING/ARCHITECTURE.md §3, ENGINEERING/CODING_STYLE.md §2, REVIEW/ARCHITECTURE_REVIEW.md §2, REVIEW/VERIFICATION.md §3–4, REPORTING/REPORT_FORMAT.md §4.

## 3. Đã biết, suy luận và điểm cần kiểm chứng

- KNOWN — replay tắt mic. Drill giới hạn 6 từ, 60 ký tự. Luồng hội thoại xử lý ngắt lời. Bài nói đuổi cần giữ audio mẫu khi có tiếng người học.
- INFERRED — có thể dùng lại STT, TTS và so âm cho câu riêng. Độ chính xác trên lời nói đồng thời chưa được chứng minh.
- UNKNOWN — đo cao độ, căn thời gian và tách tiếng vọng có đủ tin cậy trên thiết bị đích hay không. Cần thử tai nghe và loa ngoài. Cần bộ câu có nhãn và căn cứ kỹ thuật để kiểm tra nhận xét. Không dùng transcript để suy đoán cao độ.

## 4. Ảnh hưởng và giới hạn

Trình duyệt sở hữu lượt luyện, máy chủ xử lý yêu cầu tạm thời, worker dùng chung tài nguyên với hội thoại. Phải kiểm tra phản hồi muộn, quyền mic, rò âm, thời gian chờ và giải phóng bộ nhớ. Giữ nguyên hợp đồng talk và Drill, lịch sử chat và cách chọn ngôn ngữ. Không thêm kho lưu lâu dài, dịch vụ ngoài, model hoặc dependency khi chưa duyệt. Bản thu luyện không đi vào cơ chế lưu bản ghi hội thoại, kể cả khi bật SAVE_RECORDINGS.

## 5. Kế hoạch triển khai

1. Kiểm chứng trước bằng câu có nhãn, bản thu sạch và mẫu chỉ có tiếng loa. Chốt điều kiện hỗ trợ thiết bị, giới hạn độ dài và sai số đo chấp nhận được trước khi chấm tự động. Nếu không phân biệt được tiếng mẫu, dừng phần chấm liên quan và trình phương án thay thế.
2. Trong public/index.html và server.js, thêm luồng tạo, xem lại, sửa và xác nhận bài từ ba nguồn. Chỉ dùng phần hội thoại được chọn. Tách văn bản hiển thị khỏi cách đọc viết tắt như API. Dùng yêu cầu riêng cho bài luyện, không thêm lượt vào chat.
3. Trong public/index.html, tách quyền điều khiển mic theo chế độ. Đọc lại mở thu sau mẫu. Nói đuổi bắt đầu thu có chủ đích, giữ phát khi có tiếng và cho dừng sau phần đuôi. Hủy yêu cầu cũ, bỏ kết quả sai lượt, dọn audio khi rời bài.
4. Trong server.js, speech_worker.py và nếu cần pronunciation.py, so lời đọc với văn bản đã duyệt. Đo tốc độ, vị trí nghỉ và hướng cao độ tương đối từ audio. Tách độ trễ bắt đầu khỏi nhịp nội câu. Không phạt khác biệt tông giọng tự nhiên. Dọn file tạm cả khi lỗi. Trả audio luyện trực tiếp, tránh đường dẫn công khai.
5. Tự nói dùng câu hỏi và các ý kỹ thuật đã xác nhận. Cho người học kiểm tra transcript trước khi nhận xét. Tách thiếu ý, sai có căn cứ và chưa xác định. Đưa một gợi ý nói lại cụ thể. Cập nhật .ai/SYSTEM_MAP.md và .ai/CURRENT.md theo hành vi thực tế khi triển khai.
6. Review đường dữ liệu và tranh chấp mic trước khi xác minh từng AC. Khi cần hoàn tác, gỡ riêng luồng luyện và các xử lý dành riêng cho nó, giữ nguyên talk và Drill.

**Tái sử dụng.** Dùng điều khiển nghe lại cho bản thu, xử lý WAV, transcribeAudio, textToSpeech, streamChat và checkPronunciation sau khi kiểm tra hợp đồng. Giữ phần tắt mic của replay ngoài chế độ nói đuổi. Dùng Drill để luyện từ riêng. Không nâng giới hạn Drill toàn cục.

**Phương án.** Mở rộng Drill giảm số màn hình nhưng trộn quy tắc luyện từ với cả đoạn. Dùng talk trực tiếp tận dụng chat nhưng có thể ngắt mẫu và thay đổi lịch sử. Đề xuất luồng riêng trong ứng dụng hiện có để cô lập hai hành vi, đổi lại cần kiểm thử chuyển chế độ và hủy lượt.

**Xác minh dự kiến.** AC1–5 kiểm ba nguồn, sửa bài, câu dài và audio. AC6–8,16–20 dùng mic thật, tai nghe và loa, cả hai cấu hình nói chen, thử hủy trong từng bước và kiểm tra network, file tạm, trạng thái chat. AC9–12 dùng cặp bản thu có nhãn chỉ thay một yếu tố, đối chiếu với người nghe và số đo. AC13–15 dùng ba câu trả lời cùng chủ đề gồm diễn đạt tương đương, sai có căn cứ và thiếu dữ kiện. Lưu bằng chứng theo AC, ghi rõ thiết bị và mục chưa thử. Test placeholder không chứng minh đạt. Chỉ triển khai sau khi duyệt kiến trúc, xử lý giọng nói và cách kiểm chứng.

## 6. Triển khai ngày 2026-12-27

### Bổ sung nghe lại mẫu ngày 2026-12-28

Nút Nghe lại mẫu phát WAV của lượt hiện tại ngay trong trình duyệt. Không mở mic, gửi yêu cầu tổng hợp mới hoặc xóa nhận xét. Hai nguồn âm luân phiên phát. Dừng hoặc lỗi phát mẫu giữ nguyên kết quả. Chuyển phần, đổi tốc độ, sửa bài, bắt đầu lượt thu mới hoặc thoát sẽ bỏ cặp mẫu và bản thu cũ. Nói đuổi cũng dùng được nút này.

### Sửa sau lần review thứ hai ngày 2026-12-28

- AC16. Giữ kiểm tra tương quan trực tiếp và thêm GCC-PHAT. Nếu 32 đỉnh mạnh nhất trong vùng ±150 ms quanh đỉnh chính chiếm hơn 15% năng lượng tương quan pha thì worker yêu cầu thu lại trước khi nhận dạng và chấm. Đây là ngưỡng thử nghiệm trên dữ liệu tổng hợp. Chưa hiệu chuẩn với giọng người, loa và tai nghe thực tế.
- Ca lỗi 20 đường phản xạ ở mục 7 nay chỉ trả retry và echo. Thêm đối chứng cùng nội dung ở tốc độ khác, tín hiệu độc lập và 12/30/60 đường có nhiễu. Nói đuổi vẫn chỉ nghe lại, kèm hướng dẫn thu lại nếu im lặng hoặc chỉ có mẫu. Đã sửa hướng dẫn giới hạn thu theo chế độ.
- HF_HUB_OFFLINE=1, python -B -X utf8 -m unittest -v test_practice_worker đạt 3/3. node --test test_studio_record.cjs đạt 2/2. node --check public/studio.js và git diff --check không báo lỗi. pnpm test exit 1 do script giữ chỗ. Không có bước build. Không chạy server hay test API lần này. Chờ review lại.

### Bổ sung ngày 2026-12-28 sau review mục 7

- Nói đuổi thu đến khi mẫu kết thúc cộng 5 giây, cho dừng và hủy sớm. Giữ 60 giây cho đọc riêng và tự nói.
- Worker giữ mẫu tổng hợp gần nhất trong RAM kèm mã và nội dung. Đọc riêng phải khớp mã và nội dung. Nếu tương quan chuẩn hóa vượt 0,55 ở một độ trễ, yêu cầu thu lại trước khi chấm. Mẫu đổi ở tab khác cũng cần thu lại.
- `node --test test_studio_record.cjs` đạt 2/2 với đồng hồ và thiết bị mô phỏng. `python -X utf8 -m unittest test_practice_worker` đạt 2/2 với HF_HUB_OFFLINE=1. Bản phát lại trễ 150 ms ở 30% âm lượng bị từ chối cả ở worker và khi thử riêng API.
- `node test_studio_api.cjs` ban đầu gặp 502 tại draft, chạy lại với llama-server offline trên loopback đạt exit 0. `node --check public/studio.js`, `node --check server.js`, `git diff --check` không báo lỗi. `pnpm test` exit 1 do script giữ chỗ. Không có bước build.
- Chờ review lại. Chưa đo độ chính xác của ngưỡng với giọng người thật, loa và tai nghe. Tiếng vọng biến dạng có thể lọt qua.

Đã tách luồng luyện khỏi chat. Mở **Luyện nói đuổi · Technical English** khi không có lượt đang chạy. Bài dán giữ nguyên ở ô nguồn và có thể dùng trực tiếp. Với hội thoại, mỗi ô chọn chỉ lấy nội dung chính của lượt. Kiểm tra bản dịch, câu hỏi và căn cứ trước khi xác nhận.

### Thay đổi

- public/index.html — hộp thoại, điều khiển và phối hợp với VAD khi đổi chế độ.
- public/studio.js — chọn nguồn, sửa bài, điều khiển thu/phát, nghe lại, bỏ phản hồi muộn và duyệt transcript.
- server.js — API practice riêng, schema LLM cục bộ và giới hạn đầu vào.
- speech_worker.py — WAV mẫu và PCM của người học qua bộ nhớ, dùng lại Kokoro, Whisper và bộ so âm.
- shadow_metrics.py — đo theo khung 20 ms, bỏ trễ đầu, báo nghỉ từ 240 ms và xu hướng cao độ cuối câu có tiếng hữu thanh.
- test_practice_worker.py — kiểm âm tổng hợp và worker thực.
- test_studio_api.cjs — kiểm API loopback với các model cục bộ.
- .ai/SYSTEM_MAP.md — đường đi và vòng đời dữ liệu.
- .ai/CURRENT.md — giới hạn còn mở.
- docs/tasks/2026122702-technical-english-shadowing.md — trạng thái và bằng chứng.
- docs/devlog/2026-12-27-shadowing-without-scoring-echo.md — lý do tách bản thu nói đuổi.
- docs/devlog/README.md — mục lục.

### Sai khác và giới hạn

- Mô phỏng giảm biên độ còn 30% và trễ 150 ms trên drill_lead_in.wav cho tương quan 1,0 sau căn trễ. Worker nhận đúng lời mẫu tổng hợp không có người học. Chưa có căn cứ tách tiếng loa thật. Nói đuổi chỉ thu và nghe lại trên trình duyệt. Đọc sau mẫu dùng lượt thu riêng để ước tính, không cho điểm tổng.
- Chọn 500 ký tự cho bài, 60 giây cho bản thu, tối đa 30 giây để so âm. Tốc độ dựa trên số từ mẫu sau mở rộng viết tắt. Vị trí nghỉ theo giây từ lúc bắt đầu nói. Chưa hiệu chuẩn sai số trên người thật.
- Dùng MediaRecorder riêng và URL blob tạm vì replay hội thoại điều khiển VAD. Hủy bỏ kết quả, công việc đã giao worker có thể chạy đến hết. Không tạo file audio luyện. Không thêm dependency.
- Chưa xác minh trên tai nghe và loa thật, mất quyền mic thực, hồi quy nói chen cả hai cấu hình, replay, Drill hay mọi trường hợp AC16–20. Bản nháp và nhận xét do LLM tạo cần kiểm tra. Chưa review độc lập.

### Kiểm thử

- pnpm test — exit 1, Error: no test specified (placeholder). Không có script build.
- node --check server.js, node --check public/studio.js, node --check test_studio_api.cjs và git diff --check — exit 0.
- HF_HUB_OFFLINE=1, python -X utf8 -m unittest test_practice_worker — exit 0, 2/2. Mẫu store đối chiếu score phát hiện /t/ thay /k/. Tốc độ 0,8 thấp hơn 1. Tín hiệu tổng hợp có hướng lên/xuống, khoảng nghỉ ở giây 1 và im lặng.
- node check_studio.cjs — exit 0, Chrome headless với mic giả, API mô phỏng và WAV cục bộ. Đã kiểm chọn đúng lượt, dán bài, chia cụm/câu, thu đồng thời và sau mẫu, nghe lại có URL, tự nói, transcript, nhận xét, hủy đang thu và đổi ngôn ngữ giữa mẫu. Script tạm đã gỡ.
- HF_HUB_OFFLINE=1, node test_studio_api.cjs — exit 0 với LLM và worker cục bộ. Ba nguồn tạo bài, từ chối dữ liệu không hợp lệ, audio chậm và im lặng đều đạt. Sau khi sửa prompt và schema, câu Redis giữ đúng dữ kiện và ba phản hồi lần lượt là Đúng ý, Mâu thuẫn (có trích dẫn), Chưa đủ căn cứ. Kết quả phụ thuộc model.

## 7. Review lần 3 ngày 2026-12-28 — PASS WITH FINDINGS

Tự review trên working tree. Không thấy blocker mới. Chuyển sang verify-change, chưa đóng task.

- Yêu cầu AC1–20. Đọc lại nguồn bài, xác nhận và phát mẫu (1–5), thu, nghe lại, chuyển đoạn và phản hồi âm học (6–12), tự nói và nhận xét (13–15), nhiễu, lỗi, hủy, dữ liệu và trở lại hội thoại (16–20). Hướng dẫn tại public/index.html:420 đã phân biệt đúng ba giới hạn. Ca AC16 có 20 đường phản xạ trả retry và echo, không trả điểm.
- Kiến trúc. Kiểm tra quyền mic giữa VAD và dialog, yêu cầu Node, worker dùng chung, phát lại cục bộ và luồng hủy. Đã rà tính đúng, lỗi, bảo mật, dữ liệu, hiệu năng, hồi quy, test, khả năng bảo trì và độ phức tạp bằng đọc code. Không chạy server, đo tải hay thử mic thật. Kết quả review không thay thế kiểm thử thiết bị.
- Chạy offline python -B -X utf8 -m unittest -v test_practice_worker đạt 3/3 và node --test test_studio_record.cjs đạt 2/2. Thử thêm tín hiệu 1 và 20 đường qua FFmpeg WebM/Opus 128, 64 và 32 kb/s rồi giải mã PCM 16 kHz. Cả 6 lượt đều yêu cầu thu lại. FFmpeg có cảnh báo Error parsing Opus packet header, nên chỉ coi là kiểm tra bổ sung.

[MINOR] speech_worker.py:113,125–126 và public/studio.js:275 — mẫu hết hiệu lực
- What: Worker chỉ giữ mẫu mới nhất. Khi tab B lấy mẫu trong lúc tab A đang đọc, mã mẫu A hết hiệu lực và worker trả retry như khi không nghe rõ.
- Consequence: Tab A mất phản hồi và hướng dẫn kiểm tra micro dù bản thu có thể rõ. Vẫn nghe lại được bản thu tại chỗ. Test worker đã bao phủ trường hợp mã cũ.
- Suggestion: Trả lý do riêng cho mẫu hết hiệu lực và hướng dẫn phát lại mẫu. Quyết định giữ một mẫu trong RAM cho bản đơn người dùng, theo dõi thông báo ở lần sửa Studio tiếp theo.

[MAJOR] test_practice_worker.py::test_worker và test_studio_record.cjs — thiếu đối chứng người thật
- What: Đối chứng cùng nội dung ở tốc độ khác vẫn là Kokoro. Timer và mic dùng mô phỏng. Chưa biết tỷ lệ từ chối nhầm giọng người ở ngưỡng hiện tại.
- Consequence: Có thể yêu cầu người học đọc lại dù họ đã đọc rõ, hoặc chấm tiếng loa trong điều kiện phòng khác.
- Suggestion: Giao bước verify-change kiểm tra người thật đọc cùng câu qua tai nghe và loa, im lặng, chỉ có tiếng mẫu, hủy giữa lượt, trở lại talk, replay và Drill. Ghi kết quả trước khi đóng task. Nếu có chấm nhầm, trả lại implement.

### Review lần 2 ngày 2026-12-28 — FAIL

Tự review theo yêu cầu AC1–20 và kiến trúc trình duyệt → Node → worker. Đã đọc luồng tạo bài, luyện, phản hồi, thoát và điều phối mic. Dừng ở bước yêu cầu và kiến trúc do AC16. Chưa review đầy đủ các mục 3–11 (tính đúng, xử lý lỗi, bảo mật, dữ liệu, hiệu năng, hồi quy, kiểm thử, khả năng bảo trì và độ phức tạp). Chưa xác minh trên thiết bị thật. Trả về APPROVED để sửa.

AC7: record đợi ended rồi thu thêm 5 giây. node --test test_studio_record.cjs đạt 2/2 với thiết bị và timer giả. Lỗi cắt tại giây 60 đã được sửa trong code.

[BLOCKER] shadow_metrics.py:5–19, speech_worker.py:124–141, public/studio.js:273–288 — AC16, mục 5 bước 1
- What: contains_sample kiểm tra đỉnh tương quan ở một độ trễ. Khi năng lượng trải trên nhiều phản xạ, worker vẫn có thể chấm tiếng mẫu. Mẫu đơn trễ 150 ms ở 30% âm lượng đã trả retry và echo như mong đợi.
- Tái hiện trực tiếp bằng worker với câu “We store a message ID to prevent duplicate processing.” tốc độ 1. Lấy y là PCM float nội suy về 16 kHz như test_practice_worker.py. Dùng delays = [0] + list(np.random.default_rng(42).integers(50, 1700, 19)). Tạo z = sum(np.pad(y, (2400+d, 1700-d)) for d in delays) * .3 / np.sqrt(20). Gửi (z*32000).astype('<i2') dạng base64 cùng text và sampleId vừa nhận. Không có giọng người học.
- Consequence: Không có retry. Worker trả 161 từ/phút và gán lỗi cho ID, prevent, duplicate, processing. UI hiển thị phản hồi sai thay vì hướng dẫn thu lại. Đây là phản xạ tổng hợp, chưa đo tần suất trên loa thật.
- Suggestion: Bổ sung ca này vào test, kiểm tra thành phần tiếng mẫu qua nhiều độ trễ và đối chứng với giọng thật đọc cùng câu. Khi chưa xác định được nguồn giọng, chỉ cho nghe lại và yêu cầu thu lại, bỏ phản hồi chấm âm và nhịp.

[MINOR] public/index.html, phần hướng dẫn dưới freeAnswer — AC7
- What: Hướng dẫn vẫn ghi “Thu tối đa 60 giây” cho cả nói đuổi.
- Consequence: Người học có thể chủ động dừng sớm khi mẫu dài hơn 60 giây.
- Suggestion: Ghi rõ giới hạn theo chế độ và thời gian thu thêm 5 giây khi nói đuổi.

### Review 2026-12-27 — FAIL

Tự review theo AC1–20. Trả về APPROVED để sửa. Đã xem yêu cầu và kiến trúc, gồm ranh giới trình duyệt, Node, worker và quyền sở hữu mic. Không thấy invariant khóa riêng. Hai lỗi dưới đây nằm ở hợp đồng thời lượng và cách xác định nguồn tiếng nói. Dừng ở bước 1–2 theo skill review. Chưa review đầy đủ các bước 3–11 về tính đúng đắn, lỗi, bảo mật, dữ liệu, hiệu năng, hồi quy, kiểm thử, bảo trì và độ phức tạp.

[BLOCKER] public/studio.js:211,246–265,41, public/studio.js:222 và server.js:376–381 — AC7
- What: Bộ đếm 60 giây chạy từ khi bắt đầu thu, độc lập với thời lượng mẫu. Dùng Kokoro af_heart en-us tốc độ 0,8 với ("Use HTTP or HTTPS. " * 26).strip() và mở rộng HTTP như server. Đo len(samples)/rate được 83,729 giây cho 493 ký tự hợp lệ.
- Consequence: Tự dừng thu khi mẫu còn hơn 23 giây. Khi record hoàn tất, run gọi cancel và audio cũng bị pause. Mất phần cuối mẫu lẫn phần người học nói sau mẫu.
- Suggestion: Tách giới hạn của lượt nói đuổi cục bộ khỏi giới hạn PCM gửi worker. Dựa trên thời lượng phát thực, giữ thời gian thu đuôi sau ended và cho dừng thủ công. Nếu có trần cứng, yêu cầu chia đoạn trước khi thu. Thêm test với mẫu trên 60 giây.

[BLOCKER] speech_worker.py:113–128 và public/studio.js:269–283 — AC16
- What: Lượt đọc riêng chấp nhận tín hiệu có năng lượng và transcript mà không kiểm tra tiếng mẫu. Đã thử trực tiếp worker với mẫu Kokoro “We store a message ID to prevent duplicate processing.”, nội suy 16 kHz, thêm trễ 150 ms, biên độ khoảng 30%, không có người học. Kết quả mistakes=[], wpm=169, không có retry.
- Consequence: Nếu đầu vào lượt đọc chỉ chứa bản phát lại, giao diện báo “Chưa phát hiện âm cần luyện” và hiển thị tốc độ thay vì hướng dẫn thu lại. Thử nghiệm mô phỏng đầu vào worker, chưa đo tiếng vọng trên loa thật. Lượt nói đuổi chỉ nghe lại không qua nhánh này.
- Suggestion: So với đúng mẫu đã phát, từ chối phân tích khi tín hiệu chỉ là bản sao hoặc không đủ căn cứ tách giọng và yêu cầu thu lại. Kiểm thử âm mẫu trễ, thay đổi âm lượng, im lặng và người đọc thật. Chưa cho phép kết luận dựa vào transcript trùng khớp.

## 8. Báo cáo xác minh 2026-12-28 — PARTIAL

Rủi ro HIGH. Ngày 2026-12-28, người học cho biết đã luyện thử, khá hài lòng và đồng ý đóng task. Chưa xác nhận riêng từng cấu hình mic, loa và tai nghe. Bảng dưới ghi phạm vi kiểm thử thực tế.

### 1. Phạm vi

Xác minh AC1–20 trên working tree, từ nguồn bài đến Studio và quay lại Drill.

### 2. Phương pháp

Dùng llama-server đang chạy và API Express thử nghiệm trên loopback. Chạy node test_studio_api.cjs, python -B -X utf8 -m unittest -v test_practice_worker và node --test test_studio_record.cjs với HF_HUB_OFFLINE=1. API exit 0, worker 3/3, thu âm 2/2. Dùng Chrome headless với --use-fake-device-for-media-stream và --use-fake-ui-for-media-stream, theo dõi request và sự kiện phát/thu. Không dùng micro của người dùng.

### 3. Thay đổi

Chỉ cập nhật tài liệu. Đã dọn hồ sơ Chrome thử và bốn WAV do Drill tạo. Không thay đổi server của người dùng.

### 4. Bằng chứng

Đối chiếu thủ công vì không tìm thấy trace-ac.mjs trong repo và thư mục tools của skills. E1 là quan sát trực tiếp, E3 là kiểm tra cấu trúc hoặc kiểm thử chưa có đối chứng RED trên bản gốc. E5 là phần chưa thử. Không quy kết quả mô phỏng thành kết quả trên thiết bị thật.

| AC | Quan sát | Còn thiếu |
|---|---|---|
| 1 | E1 API tạo câu hỏi và bài về dead letter exchange của RabbitMQ | — |
| 2 | E1 Chrome chọn Dán bài, Dùng nguyên văn, giữ “We keep IDs.” | — |
| 3 | E1 API dịch đúng ý dùng Redis lưu ID, không thêm TTL | E5 chi tiết chưa chắc và chọn nhiều lượt Việt/Anh |
| 4 | E1 sửa thành “We store a message ID to prevent duplicate processing.”, request và phần hiển thị đúng, phát đến ended | E5 nghe đối chiếu từng từ |
| 5 | E1 câu dài tốc độ thường và đoạn hai câu ở 0,8 và 1 phát hết | E5 từng câu ở 0,8 |
| 6 | E1 MediaRecorder bắt đầu sau ended, nghe lại blob đến ended | E5 giọng thật |
| 7 | E1 bắt đầu thu trước ended, kết thúc sau ít nhất 4,9 s, blob 189430 byte. E3 test timer 83,729 s | E5 nghe rõ giọng chồng và phần đuôi |
| 8 | E1 Chrome chia 3 cụm, chuyển tới/lùi, 2 câu và đoạn ẩn chữ | — |
| 9 | E3 test_worker phát hiện /t/ thay /k/ ở score | E5 người đọc có nhãn |
| 10 | E3 test_worker so 0,8 với 1 và test_metrics so tốc độ | E5 cùng người đọc hai tốc độ |
| 11 | E3 test_metrics xác định vị trí nghỉ 1 s | E5 người đọc và người nghe đối chiếu |
| 12 | E3 test_metrics phân biệt tín hiệu lên/xuống | E5 ngữ điệu câu thật |
| 13 | E1 Chrome giữ câu hỏi Why?, ẩn bài, thu và hủy độc lập | E5 trả lời bằng giọng thật |
| 14 | E1 API báo Đúng ý và tách nhận xét từ vựng | — |
| 15 | E1 API trích hai mệnh đề mâu thuẫn, đề xuất sửa và báo Chưa đủ căn cứ cho thông lượng | — |
| 16 | E3 im lặng, mẫu trễ đơn và 20 đường phản xạ bị từ chối trong test | E5 loa, tai nghe và giọng thật |
| 17 | E1 giả lập từ chối getUserMedia, hiển thị lỗi mic và thoát được | E5 rút mic, thiếu model và lỗi TTS |
| 18 | E1 hủy tự nói và đổi ngôn ngữ đang nói đuổi, dialog đóng, bản thu ẩn, chat không đổi | E5 phản hồi muộn ở mọi bước |
| 19 | E1 Chrome Studio chỉ gọi loopback, không upload lượt nói đuổi, uploads có 0 file trước và sau | E5 SAVE_RECORDINGS bật và kiểm tra toàn bộ lưu lượng phía worker |
| 20 | E1 VAD tải thành công, cả hai trạng thái nói chen được giữ sau khi thoát, Drill store phát mẫu, phát lại và đóng được | E5 nói chen khi tutor đang nói, replay hội thoại và chấm Drill thật |
| 21 | E1 Chrome headless với mic giả, WAV từ API cục bộ và phản hồi phân tích mô phỏng 122 từ/phút. Sau khi phát hết mẫu, dừng, chuyển qua lại hoặc giả lập lỗi phát, nội dung nhận xét và URL bản thu không đổi. Bản thu phát đến hết. Chỉ một lần lấy mẫu và mở thu cho câu đầu. Chuyển câu lấy đúng mẫu mới. node --test test_studio_record.cjs đạt 3/3 sau khi bổ sung test hồi quy. | Chưa thử giọng thật trong lần kiểm này |

### 5. Tài liệu

Ghi bằng chứng tại đây và bổ sung nhật ký về phép thử tiếng vọng.

### 6. Còn mở

Các mục E5 chưa đạt bằng chứng cần thiết cho HIGH. Có thể bỏ sót tiếng loa hoặc từ chối nhầm người đọc. Harness Chrome dùng một lần. Lỗi thông báo mẫu cũ khi dùng nhiều tab ở mục 7 còn mở.

Devlog: updated docs/devlog/2026-12-27-shadowing-without-scoring-echo.md (## Update 2026-12-28)
