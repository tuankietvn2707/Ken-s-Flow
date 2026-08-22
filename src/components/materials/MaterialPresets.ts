import { TeachingMaterial } from '../../types';

export const PRESET_TEACHING_MATERIALS: TeachingMaterial[] = [
  {
    id: 'preset-math-grade-9-10',
    title: 'Toán Tư Duy & Luyện Thi Vào 10 Chuyên Sâu',
    subject: 'Toán học',
    gradeLevel: 'Lớp 9 - Ôn thi vào 10',
    description: 'Tổng hợp phương pháp giải phương trình bậc 2, hệ phương trình, đồ thị parabol, hình học phẳng đường tròn và bất đẳng thức Cauchy chọn lọc.',
    author: 'TutorFlow Academic Board',
    coverColor: '#0284c7', // Sky blue
    totalPages: 10,
    isPreset: true,
    createdAt: '2026-08-01T08:00:00.000Z',
    tags: ['Toán 9', 'Vào 10', 'Hình học', 'Đại số'],
    toc: [
      { id: 'toc-1', title: 'Chương 1: Căn thức & Rút gọn biểu thức', pageNumber: 1, level: 1 },
      { id: 'toc-2', title: 'Chương 2: Phương trình bậc hai & Định lý Vi-ét', pageNumber: 3, level: 1 },
      { id: 'toc-3', title: 'Chương 3: Hệ thức lượng & Tứ giác nội tiếp', pageNumber: 5, level: 1 },
      { id: 'toc-4', title: 'Chương 4: Bất đẳng thức & Cực trị đại số', pageNumber: 8, level: 1 },
      { id: 'toc-5', title: 'Đề thi thử tổng hợp số 01', pageNumber: 10, level: 1 }
    ],
    bookmarks: [
      { id: 'bm-1', pageNumber: 3, label: 'Định lý Vi-ét nâng cao', color: '#f59e0b', createdAt: '2026-08-01T08:00:00.000Z' }
    ],
    pages: [
      {
        pageNumber: 1,
        title: 'Chương 1: Căn bậc hai & Rút gọn biểu thức chứa căn',
        textContent: `CHƯƠNG 1: CĂN BẬC HAI & BIẾN ĐỔI BIỂU THỨC CHỨA CĂN
I. TÓM TẮT LÝ THUYẾT TRỌNG TÂM
1. Điều kiện xác định của √A là A ≥ 0.
2. Hằng đẳng thức căn bậc hai: √(A²) = |A| = { A nếu A ≥ 0, -A nếu A < 0 }.
3. Khai phương một tích: √(A · B) = √A · √B (với A ≥ 0, B ≥ 0).
4. Khai phương một thương: √(A/B) = √A / √B (với A ≥ 0, B > 0).
5. Trục căn thức ở mẫu:
   - A / √B = (A√B) / B (B > 0)
   - C / (√A ± √B) = C(√A ∓ √B) / (A - B) (A ≥ 0, B ≥ 0, A ≠ B)

II. DẠNG TOÁN 1: RÚT GỌN BIỂU THỨC CHỨA CĂN
Ví dụ 1: Cho biểu thức P = ( (√x)/(√x + 2) + 2/(√x - 2) ) : (x + 4)/(x - 4) với x ≥ 0, x ≠ 4.
a) Rút gọn biểu thức P.
b) Tìm giá trị của x để P = 2/3.
c) Tìm x nguyên để P nhận giá trị nguyên dương.`,
        summary: 'Kiến thức cốt lõi về điều kiện căn thức, 5 công thức biến đổi cơ bản và phương pháp quy đồng rút gọn phân thức đại số.'
      },
      {
        pageNumber: 2,
        title: 'Hướng dẫn giải chi tiết Ví dụ 1 & Bài tập tự luyện',
        textContent: `LỜI GIẢI CHI TIẾT VÍ DỤ 1:
Điều kiện: x ≥ 0, x ≠ 4.
Quy đồng mẫu số trong ngoặc:
P = [ √x(√x - 2) + 2(√x + 2) ] / [ (√x + 2)(√x - 2) ] · [ (x - 4) / (x + 4) ]
P = ( x - 2√x + 2√x + 4 ) / (x - 4) · (x - 4) / (x + 4)
P = (x + 4) / (x - 4) · (x - 4) / (x + 4) = 1 (với mọi x ≥ 0, x ≠ 4).

BÀI TẬP TỰ LUYỆN:
Bài 1: Rút gọn Q = ( (1/(√a - 1) - 1/√a) : ( (√a + 1)/(√a - 2) - (√a + 2)/(√a - 1) )
Bài 2: Cho biểu thức A = (√x + 1)/(√x - 3). Tìm x để A < 1.
Bài 3: Tìm giá trị nhỏ nhất của M = x - 4√x + 9 với x ≥ 0.`,
        summary: 'Các bước rút gọn chuẩn sư phạm và 3 bài tập rèn luyện kỹ năng biến đổi không sai sót.'
      },
      {
        pageNumber: 3,
        title: 'Chương 2: Phương trình bậc hai & Hệ thức Vi-ét',
        textContent: `CHƯƠNG 2: HỆ THỨC VI-ÉT VÀ ỨNG DỤNG
I. ĐỊNH LÝ VI-ÉT THUẬN
Nếu phương trình ax² + bx + c = 0 (a ≠ 0) có 2 nghiệm x₁, x₂ (tức là Δ = b² - 4ac ≥ 0) thì:
  • Tổng hai nghiệm: S = x₁ + x₂ = -b / a
  • Tích hai nghiệm: P = x₁ · x₂ = c / a

II. CÁC BIỂU THỨC ĐỐI XỨNG THƯỜNG GẶP:
1. x₁² + x₂² = (x₁ + x₂)² - 2x₁x₂ = S² - 2P
2. x₁³ + x₂³ = (x₁ + x₂)(x₁² - x₁x₂ + x₂²) = S(S² - 3P)
3. 1/x₁ + 1/x₂ = (x₁ + x₂) / (x₁x₂) = S / P
4. |x₁ - x₂| = √( (x₁ + x₂)² - 4x₁x₂ ) = √(S² - 4P)
5. (x₁ - 1)(x₂ - 1) = x₁x₂ - (x₁ + x₂) + 1 = P - S + 1`,
        summary: '5 dạng biểu thức đối xứng Vi-ét kinh điển giúp học sinh biến đổi nhanh trong 30 giây.'
      },
      {
        pageNumber: 4,
        title: 'Dạng bài: Tìm tham số m để phương trình có 2 nghiệm thỏa mãn điều kiện',
        textContent: `DẠNG TOÁN TRỌNG ĐIỂM: BIỆN LUẬN NGHIỆM THEO THAM SỐ m
Bài toán: Cho phương trình: x² - 2(m - 1)x + m² - 3 = 0 (1)
a) Tìm m để phương trình (1) có 2 nghiệm phân biệt x₁, x₂.
b) Tìm m để 2 nghiệm thỏa mãn: x₁² + x₂² + 3x₁x₂ = 16.

HƯỚNG DẪN GIẢI:
Bước 1: Tính biệt thức Δ' = (m - 1)² - 1·(m² - 3) = m² - 2m + 1 - m² + 3 = -2m + 4.
Để (1) có 2 nghiệm phân biệt ⇔ Δ' > 0 ⇔ -2m + 4 > 0 ⇔ m < 2.
Bước 2: Áp dụng hệ thức Vi-ét:
  x₁ + x₂ = 2(m - 1)
  x₁x₂ = m² - 3
Bước 3: Biến đổi điều kiện bài toán:
  (x₁ + x₂)² + x₁x₂ = 16
  ⇔ 4(m - 1)² + (m² - 3) = 16
  ⇔ 4(m² - 2m + 1) + m² - 3 - 16 = 0
  ⇔ 5m² - 8m - 15 = 0 ...`,
        summary: 'Quy trình chuẩn 3 bước tìm tham số m ăn trọn điểm 9+.'
      },
      {
        pageNumber: 5,
        title: 'Chương 3: Hình học phẳng - Tứ giác nội tiếp đường tròn',
        textContent: `CHƯƠNG 3: TỨ GIÁC NỘI TIẾP VÀ CÁC DẤU HIỆU NHẬN BIẾT
I. 4 DẤU HIỆU CHỨNG MINH TỨ GIÁC NỘI TIẾP:
1. Dấu hiệu 1 (Tổng 2 góc đối bằng 180°): Tứ giác có tổng hai góc đối diện bằng 180°.
2. Dấu hiệu 2 (Góc ngoài bằng góc đối trong): Góc ngoài tại một đỉnh bằng góc trong tại đỉnh đối diện.
3. Dấu hiệu 3 (Cùng nhìn một cạnh dưới 2 góc bằng nhau): Hai đỉnh kề nhau cùng nhìn cạnh chứa hai đỉnh còn lại dưới một góc α bằng nhau.
4. Dấu hiệu 4 (Cách đều một điểm): Tứ giác có 4 đỉnh cách đều một điểm O (điểm O chính là tâm đường tròn ngoại tiếp).

II. PHƯƠNG PHÁP TIẾP CẬN BÀI HÌNH THI VÀO 10:
- Vẽ hình chính xác, rõ ràng bằng compa và thước kẻ.
- Đánh dấu các góc bằng nhau từ giả thiết (góc vuông, tiếp tuyến, tam giác cân).
- Khai thác mối quan hệ góc nội tiếp và góc tạo bởi tiếp tuyến và dây cung.`,
        summary: 'Bản đồ tư duy 4 dấu hiệu chứng minh tứ giác nội tiếp ăn điểm câu Hình 3.5 điểm.'
      },
      {
        pageNumber: 6,
        title: 'Bài toán Hình học mẫu và kỹ thuật nối tiếp góc',
        textContent: `BÀI TOÁN HÌNH HỌC MẪU:
Đề bài: Cho đường tròn (O; R) và điểm A nằm ngoài đường tròn. Từ A kẻ hai tiếp tuyến AB, AC (B, C là các tiếp điểm). Kẻ cát tuyến ADE không đi qua O (D nằm giữa A và E).
a) Chứng minh tứ giác ABOC nội tiếp.
b) Chứng minh AB² = AD · AE.
c) Gọi H là giao điểm của AO và BC. Chứng minh AH · AO = AD · AE và tứ giác DHOE nội tiếp.

HƯỚNG DẪN CHỨNG MINH CÂU C:
- Tam giác ABO vuông tại B có đường cao BH nên: AB² = AH · AO (Hệ thức lượng).
- Từ câu b có AB² = AD · AE ⇒ AH · AO = AD · AE ⇒ AH/AD = AE/AO.
- Xét ΔAHD và ΔAEO có góc A chung, AH/AD = AE/AO ⇒ ΔAHD ~ ΔAEO (c-g-c).
- Suy ra góc AHD = góc AEO ⇒ Tứ giác DHOE nội tiếp (Góc ngoài bằng góc đối trong).`,
        summary: 'Kỹ thuật tam giác đồng dạng và hệ thức lượng giải trọn vẹn câu phân loại hình học.'
      },
      {
        pageNumber: 7,
        title: 'Kỹ thuật khai thác cát tuyến & tiếp tuyến đường tròn',
        textContent: `MỞ RỘNG KIẾN THỨC CÁT TUYẾN:
1. Định lý Phương tích của một điểm đối với đường tròn:
   Nếu A nằm ngoài (O), kẻ tiếp tuyến AB và cát tuyến ADE thì:
   Power(A, (O)) = AB² = AD · AE = AO² - R²

2. Hệ quả quan trọng:
   - Tích AD · AE không đổi với mọi cát tuyến xuất phát từ A.
   - Khi nối AO cắt (O) tại M, N thì AD · AE = AM · AN = (AO - R)(AO + R).

3. Ứng dụng trong câu điểm 10:
   - Chứng minh các điểm thẳng hàng bằng góc kề bù hoặc đường vuông góc duy nhất.
   - Chứng minh các đường thẳng đồng quy bằng định lý Ceva hoặc điểm chính giữa cung.`,
        summary: 'Công thức phương tích điểm và bí quyết xử lý các câu hình học điểm 9.5-10.'
      },
      {
        pageNumber: 8,
        title: 'Chương 4: Bất đẳng thức Cauchy (AM-GM) & Kỹ thuật chọn điểm rơi',
        textContent: `CHƯƠNG 4: BẤT ĐẲNG THỨC & CỰC TRỊ ĐẠI SỐ
I. BẤT ĐẲNG THỨC CAUCHY (AM - GM):
Cho a, b ≥ 0:
  (a + b) / 2 ≥ √(a · b)   hoặc   a + b ≥ 2√(ab)
Dấu "=" xảy ra khi và chỉ khi a = b.

Cho 3 số a, b, c ≥ 0:
  a + b + c ≥ 3 ³√(abc)
Dấu "=" xảy ra khi và chỉ khi a = b = c.

II. BẤT ĐẲNG THỨC BUNHIAKOPXKI (CAUCHY - SCHWARZ DẠNG CỘNG MẪU):
Cho các số thực x, y, z và các số dương a, b, c:
  x²/a + y²/b + z²/c ≥ (x + y + z)² / (a + b + c)
Dấu "=" xảy ra khi: x/a = y/b = z/c.

III. KỸ THUẬT CHỌN ĐIỂM RƠI:
Dự đoán giá trị của các biến khi biểu thức đạt Min/Max (thường là tâm đối xứng a = b = c = k), từ đó tách các hạng tử phù hợp.`,
        summary: '2 bất đẳng thức nền tảng Cauchy & Schwarz dạng Engel kèm phương pháp tách hạng tử điểm rơi.'
      },
      {
        pageNumber: 9,
        title: 'Ví dụ phân loại bất đẳng thức tuyển sinh vào 10 Chuyên',
        textContent: `VÍ DỤ VẬN DỤNG CAO:
Bài toán: Cho x, y, z là các số thực dương thỏa mãn x + y + z = 3.
Tìm giá trị nhỏ nhất của biểu thức:
  P = x / (1 + y²) + y / (1 + z²) + z / (1 + x²)

PHÂN TÍCH & KỸ THUẬT CAUCHY NGƯỢC DẤU:
Ta có: x / (1 + y²) = [ x(1 + y²) - xy² ] / (1 + y²) = x - (xy²) / (1 + y²)
Áp dụng Cauchy cho mẫu số: 1 + y² ≥ 2y > 0
⇒ (xy²) / (1 + y²) ≤ (xy²) / (2y) = (xy) / 2
⇒ x / (1 + y²) ≥ x - (xy) / 2.

Tương tự với 2 phân thức còn lại:
  y / (1 + z²) ≥ y - (yz) / 2
  z / (1 + x²) ≥ z - (zx) / 2

Cộng vế theo vế ta được:
  P ≥ (x + y + z) - (xy + yz + zx) / 2 = 3 - (xy + yz + zx) / 2.
Mặt khác: xy + yz + zx ≤ (x + y + z)² / 3 = 9 / 3 = 3.
⇒ P ≥ 3 - 3 / 2 = 3 / 2.
Dấu "=" xảy ra khi x = y = z = 1.
Vậy Min P = 3/2 khi x = y = z = 1.`,
        summary: 'Kỹ thuật Cauchy ngược dấu thần sầu giúp biến phân thức phức tạp thành biểu thức bậc nhất đơn giản.'
      },
      {
        pageNumber: 10,
        title: 'Đề thi thử tổng hợp số 01 - Khảo sát chất lượng',
        textContent: `ĐỀ KHẢO SÁT CHẤT LƯỢNG MÔN TOÁN 9 (Thời gian: 120 phút)

Bài 1 (2,0 điểm): Cho biểu thức A = (√x + 4)/(√x - 1) và B = 3/(√x + 1) + 1/(√x - 1) - (√x - 5)/(x - 1) với x ≥ 0, x ≠ 1.
1) Tính giá trị của A khi x = 9.
2) Rút gọn biểu thức B.
3) Đặt P = A/B. Tìm các giá trị của x để P > 2.

Bài 2 (2,0 điểm): 
1) Giải bài toán bằng cách lập phương trình hoặc hệ phương trình:
   Một tổ công nhân theo kế hoạch phải may 240 chiếc áo trong một thời gian quy định...
2) Một chiếc nón lá có đường kính đáy 40cm, độ dài đường sinh là 30cm. Tính diện tích lá cần dùng...

Bài 3 (2,0 điểm): 
1) Giải hệ phương trình: { 2/(x - 1) + 1/(y + 2) = 5 ; 3/(x - 1) - 2/(y + 2) = 4 }
2) Cho parabol (P): y = x² và đường thẳng (d): y = 2x + m - 1...

Bài 4 (3,5 điểm): Cho tam giác ABC nhọn (AB < AC) nội tiếp (O)...
Bài 5 (0,5 điểm): Cho a, b, c > 0 thỏa mãn ab + bc + ca = 1. Tìm Min S = a² + b² + c²...`,
        summary: 'Đề thi chuẩn cấu trúc Sở GD&ĐT gồm 5 bài phân loại từ nhận biết đến vận dụng cao.'
      }
    ]
  },
  {
    id: 'preset-english-ielts-grammar',
    title: 'English File & IELTS Speaking / Writing Master Guide',
    subject: 'Tiếng Anh',
    gradeLevel: 'B1 - B2 / IELTS 5.5 - 7.5',
    description: 'Giáo trình ngữ pháp tiếng Anh ứng dụng, cấu trúc câu Band 7.0+, Collocations chủ đề và dàn bài luyện phản xạ Speaking & Writing Task 2.',
    author: 'Cambridge & Oxford Curriculum Team',
    coverColor: '#8b5cf6', // Purple
    totalPages: 8,
    isPreset: true,
    createdAt: '2026-08-01T08:00:00.000Z',
    tags: ['IELTS', 'Speaking', 'Writing', 'Grammar', 'Collocations'],
    toc: [
      { id: 'toc-e1', title: 'Unit 1: Advanced Tenses & Passive Voice in Context', pageNumber: 1, level: 1 },
      { id: 'toc-e2', title: 'Unit 2: Conditionals & Inversion for Band 7.0+', pageNumber: 3, level: 1 },
      { id: 'toc-e3', title: 'Unit 3: IELTS Speaking Part 2 & 3 Strategies', pageNumber: 5, level: 1 },
      { id: 'toc-e4', title: 'Unit 4: Academic Writing Task 2 Structure & Templates', pageNumber: 7, level: 1 }
    ],
    bookmarks: [
      { id: 'bm-e1', pageNumber: 5, label: 'Công thức P.E.E.R Speaking Part 3', color: '#10b981', createdAt: '2026-08-01T08:00:00.000Z' }
    ],
    pages: [
      {
        pageNumber: 1,
        title: 'Unit 1: Perfect Tenses vs Continuous Aspects in Academic Contexts',
        textContent: `UNIT 1: MASTERING COMPLEX TENSES & NARRATIVE STRUCTURES

1. PRESENT PERFECT CONTINUOUS VS PRESENT PERFECT SIMPLE:
• Present Perfect Simple: Focuses on result, quantity, and completion.
  Example: "Scientists have developed three new vaccines this year."
• Present Perfect Continuous: Focuses on ongoing activity, duration, and process.
  Example: "Researchers have been investigating climate patterns for over a decade."

2. PAST PERFECT FOR BACKGROUND NARRATION (SPEAKING PART 2):
Use when describing an action that happened BEFORE another past event:
  "By the time I reached university, I had already mastered basic coding."
  "She felt exhausted because she had been studying around the clock."

3. PRACTICE DRILL:
Fill in the correct tense:
a) By 2030, many coastal cities _______ (experience) severe flooding.
b) I _______ (consider) switching my major until my mentor advised against it.`,
        summary: 'Phân biệt thì hoàn thành và tiếp diễn nâng cao dùng trong văn cảnh học thuật và thi cử.'
      },
      {
        pageNumber: 2,
        title: 'Unit 1 (cont.): Passive Voice & Impersonal Reporting Structures',
        textContent: `IMPERSONAL REPORTING STRUCTURES (ESSENTIAL FOR IELTS WRITING TASK 2)

Instead of using informal phrases like "Many people think that...", upgrade your essays with:
1. Structure 1: It is + past participle + that + clause
   • "It is widely believed that artificial intelligence will revolutionize education."
   • "It is often argued that governments should subsidize renewable energy."
   • "It has been claimed that early bilingualism enhances cognitive flexibility."

2. Structure 2: Subject + is/are + said / thought / considered + to + Infinitive
   • "Renewable energy is considered to be the most viable long-term solution."
   • "Early childhood education is proven to yield significant social returns."

3. Cleft Sentences for High Emphasis (Band 8.0 Grammar):
   • "What makes this issue particularly urgent is the lack of public awareness."
   • "It is not technological constraints but financial barriers that hinder progress."`,
        summary: 'Cấu trúc câu tường thuật khách quan và Cleft sentences giúp nâng điểm tiêu chí Grammatical Range.'
      },
      {
        pageNumber: 3,
        title: 'Unit 2: Advanced Conditionals & Inversion (Đảo ngữ)',
        textContent: `UNIT 2: CONDITIONALS & INVERSIONS FOR HIGH-SCORING RESPONSES

1. MIXED CONDITIONALS (Câu điều kiện hỗn hợp):
• Past Cause → Present Result:
  "If I had taken that internship last summer, I would have a full-time job now."
• Present State → Past Action:
  "If she were more confident, she would have applied for the scholarship."

2. FORMAL INVERSIONS (Đảo ngữ nâng cao):
Instead of "If you need any further information...":
  → "Should you require any further assistance, please do not hesitate to reach out."

Instead of "If he had known about the deadline...":
  → "Had he been aware of the deadline, he would have submitted the proposal."

Instead of "If the government were to implement this policy...":
  → "Were the authorities to enforce stricter regulations, carbon emissions would plummet."

3. NEGATIVE INVERSIONS:
  • "Not only did the initiative reduce waste, but it also fostered community bonding."
  • "Rarely have we witnessed such a profound shift in consumer behavior."`,
        summary: 'Bộ 3 cấu trúc đảo ngữ Should - Were - Had và đảo ngữ phủ định Not only, Seldom, Rarely.'
      },
      {
        pageNumber: 4,
        title: 'Unit 2 (cont.): High-Impact Topic Collocations & Idiomatic Lexis',
        textContent: `TOPICAL COLLOCATIONS BANK (Band 7.5+ Vocabulary)

Topic 1: Technology & Society
• cutting-edge / state-of-the-art technology (công nghệ tối tân)
• spearhead innovation (đi đầu trong đổi mới sáng tạo)
• bridge the digital divide (thu hẹp khoảng cách công nghệ số)
• become obsolete / rendered redundant (trở nên lỗi thời)

Topic 2: Environment & Sustainable Development
• dire environmental ramifications (hệ lụy môi trường khôn lường)
• carbon footprint mitigation (giảm thiểu lượng khí thải carbon)
• unbridled industrial exploitation (khai thác công nghiệp vô độ)
• transition towards green alternatives (chuyển dịch sang năng lượng xanh)

Topic 3: Education & Career
• cultivate critical thinking skills (rèn luyện tư duy phản biện)
• acquire domain-specific knowledge (tiếp thu kiến thức chuyên ngành)
• highly competitive job landscape (thị trường việc làm cạnh tranh cao)
• lifelong learning mindset (tinh thần học tập suốt đời)`,
        summary: 'Bộ từ vựng và Collocation chuyên sâu theo 3 chủ đề lớn xuất hiện nhiều nhất trong đề thi.'
      },
      {
        pageNumber: 5,
        title: 'Unit 3: IELTS Speaking Part 2 - Mindmapping & The 1-Minute Preparation Method',
        textContent: `IELTS SPEAKING PART 2 STRATEGY: THE 1-MINUTE BULLET FORMULA

When given a cue card:
"Describe a memorable challenge you successfully overcame."
You should say:
- What the challenge was
- When and where it happened
- What steps you took to tackle it
- And explain why this experience made a lasting impression on you.

THE 4-POINT NOTE-TAKING TEMPLATE:
1. Context/Hook: Final semester graduation thesis, tight deadline, team conflict.
2. Problem: Data corruption 3 days before submission. Panic mode.
3. Action: Re-ran data models, delegated tasks, pulled an all-nighter.
4. Reflection/Key takeaway: Taught me resilience, emotional regulation under pressure.

SAMPLE BAND 8.0 OPENING:
"I would like to share a story about a rather grueling ordeal I encountered during my senior year at university, which genuinely tested my limits and shaped my problem-solving mindset..."`,
        summary: 'Phương pháp ghi chú 4 góc trong 60 giây và cách mở bài Hook tự nhiên thu hút giám khảo.'
      },
      {
        pageNumber: 6,
        title: 'Unit 3 (cont.): Speaking Part 3 - The P.E.E.R Framework',
        textContent: `THE P.E.E.R FRAMEWORK FOR EXTENDED SPEAKING PART 3 RESPONSES

Whenever the examiner asks an abstract or analytical question, structure your answer using 4 steps:

P - Point (Direct Answer / Thesis Statement):
  "From my perspective, artificial intelligence is undeniably transforming modern pedagogy..."

E - Explanation (Why is this the case? Logic & mechanism):
  "This is primarily because AI-driven platforms can tailor learning materials to individual student paces, addressing specific cognitive gaps in real time..."

E - Example (Concrete scenario or real-world evidence):
  "For instance, adaptive language learning apps like Duolingo or TutorFlow calibrate exercise difficulty based on user error patterns..."

R - Result / Restatement (Wrap up & broader consequence):
  "Consequently, educators can pivot from rote lecturing to personalized mentoring."

TRY THIS PRACTICE QUESTION:
"Do you believe traditional printed textbooks will ever be completely replaced by digital interactive materials?"`,
        summary: 'Khung cấu trúc P.E.E.R giúp trả lời lưu loát từ 45 - 60 giây cho mỗi câu hỏi Part 3 không bị bí ý.'
      },
      {
        pageNumber: 7,
        title: 'Unit 4: Academic Writing Task 2 - 4-Paragraph Master Structure',
        textContent: `WRITING TASK 2: 4-PARAGRAPH ESSAY BLUEPRINT (250-280 WORDS)

PARAGRAPH 1: INTRODUCTION (2 sentences, ~45 words)
• Sentence 1 (Paraphrase Prompt): "It is often asserted that [Topic A], whereas others advocate for [Topic B]."
• Sentence 2 (Thesis + Outline): "While there are valid arguments supporting the former stance, I firmly maintain that [Your position] due to [Reason 1] and [Reason 2]."

PARAGRAPH 2: BODY 1 - FIRST ARGUMENT (4-5 sentences, ~90 words)
• Topic sentence: "On the one hand, proponents of [View A] highlight that..."
• Elaboration: "Specifically, when individuals..."
• Example: "A case in point is..."
• Mini conclusion: "Thus, this underscores the importance of..."

PARAGRAPH 3: BODY 2 - SECOND / COUNTER ARGUMENT (4-5 sentences, ~95 words)
• Topic sentence: "On the other hand, I side with the view that..."
• Elaboration: "Furthermore, the long-term ramifications of..."
• Real-life evidence: "Empirical studies from Oxford University reveal..."
• Significance: "Therefore, it is evident that..."

PARAGRAPH 4: CONCLUSION (2 sentences, ~40 words)
• Restatement: "In conclusion, although [Opposing side] carries certain merits, I reiterate my conviction that [Your stance] is far more compelling."`,
        summary: 'Khuôn mẫu dàn ý 4 đoạn chuẩn xác giúp hoàn thành bài Task 2 trong 38 phút với điểm TR 8.0.'
      },
      {
        pageNumber: 8,
        title: 'Unit 4 (cont.): Sample Essay Band 8.0 & Teacher Feedback Checklist',
        textContent: `SAMPLE BAND 8.0 ESSAY ANALYSIS:
Topic: "Some people believe that unpaid community service should be a compulsory part of high school programmes. To what extent do you agree or disagree?"

KEY STRENGTHS IN THIS ESSAY:
✓ Task Response: Clear, unequivocal stance maintained throughout all four paragraphs.
✓ Cohesion & Coherence: Logical progression using seamless discourse markers ('First and foremost', 'In contrast', 'Ultimately').
✓ Lexical Resource: Natural collocation usage ('civic responsibility', 'instill empathy', 'burgeoning academic workload').
✓ Grammatical Accuracy: Variety of complex sentences, conditionals, and non-defining relative clauses without mechanical errors.

TEACHER GRADING CHECKLIST:
[ ] Does every body paragraph start with a single, clear topic sentence?
[ ] Are all generalizations backed up by realistic examples?
[ ] Is the tone strictly academic (no contractions like don't, can't; no slang)?
[ ] Did you allocate 5 minutes at the end to proofread spelling and punctuation?`,
        summary: 'Bài mẫu phân tích theo 4 tiêu chí chấm thi của Hội Đồng Anh và bảng kiểm tự rà soát lỗi.'
      }
    ]
  },
  {
    id: 'preset-science-physics-chemistry',
    title: 'Sổ Tay Thí Nghiệm & Hiện Tượng Khoa Học Tự Nhiên',
    subject: 'Khoa học Tự nhiên',
    gradeLevel: 'Lớp 6 - 9',
    description: 'Khám phá thế giới vật lý & hóa học qua các thí nghiệm trực quan, sơ đồ phản ứng, định luật bảo toàn khối lượng và ứng dụng đời sống.',
    author: 'TutorFlow STEM Academy',
    coverColor: '#10b981', // Emerald green
    totalPages: 6,
    isPreset: true,
    createdAt: '2026-08-01T08:00:00.000Z',
    tags: ['Khoa học', 'Vật lý', 'Hóa học', 'STEM', 'Thí nghiệm'],
    toc: [
      { id: 'toc-s1', title: 'Bài 1: Cấu tạo nguyên tử & Bảng tuần hoàn Mendeleev', pageNumber: 1, level: 1 },
      { id: 'toc-s2', title: 'Bài 2: Phản ứng hóa học & Định luật bảo toàn khối lượng', pageNumber: 3, level: 1 },
      { id: 'toc-s3', title: 'Bài 3: Lực, Chuyển động & Năng lượng cơ học', pageNumber: 5, level: 1 }
    ],
    pages: [
      {
        pageNumber: 1,
        title: 'Bài 1: Mô hình nguyên tử Rutherford - Bohr',
        textContent: `BÀI 1: NGUYÊN TỬ - ĐƠN VỊ CẤU TẠO CƠ BẢN CỦA VẬT CHẤT

1. CẤU TRÚC NGUYÊN TỬ:
Nguyên tử là hạt vô cùng nhỏ bé và trung hòa về điện. Một nguyên tử gồm 2 phần:
• Hạt nhân ở tâm: Mang điện tích dương, gồm các hạt Proton (p, mang điện +) và Neutron (n, không mang điện).
• Vỏ nguyên tử: Gồm các Electron (e, mang điện -) chuyển động rất nhanh xung quanh hạt nhân và được xếp thành từng lớp.

2. ĐẶC ĐIỂM QUAN TRỌNG:
• Trong mọi nguyên tử: Số proton = Số electron (P = E = Số hiệu nguyên tử Z).
• Khối lượng nguyên tử tập trung hầu hết ở hạt nhân vì khối lượng electron vô cùng nhỏ không đáng kể (m_electron ≈ 0,00055 amu).
• Lớp electron ngoài cùng quyết định tính chất hóa học (kim loại, phi kim hay khí hiếm).`,
        summary: 'Cấu tạo hạt nhân (p, n) và lớp vỏ electron, giải thích tính trung hòa điện của nguyên tử.'
      },
      {
        pageNumber: 2,
        title: 'Bài 1 (cont.): Bảng tuần hoàn các nguyên tố hóa học',
        textContent: `BẢNG TUẦN HOÀN CÁC NGUYÊN TỐ HÓA HỌC

1. NGUYÊN TẮC SẮP XẾP:
• Các nguyên tố được sắp xếp theo chiều tăng dần của điện tích hạt nhân nguyên tử.
• Các nguyên tố có cùng số lớp electron được xếp vào cùng một hàng gọi là Chu kỳ.
• Các nguyên tố có tính chất hóa học tương tự nhau được xếp vào cùng một cột gọi là Nhóm.

2. CÁCH ĐỌC Ô NGUYÊN TỐ:
• Số hiệu nguyên tử (Z): Cho biết số proton, số electron và vị trí ô trong bảng.
• Kí hiệu hóa học: Ví dụ Na (Natri), Fe (Sắt), O (Oxi), C (Cacbon).
• Tên nguyên tố: Tên gọi theo danh pháp quốc tế IUPAC.
• Khối lượng nguyên tử: Tính bằng đơn vị amu (g/mol).

GHI NHỚ NHANH 20 NGUYÊN TỐ ĐẦU:
H - He - Li - Be - B - C - N - O - F - Ne - Na - Mg - Al - Si - P - S - Cl - Ar - K - Ca.
(Hoàng Hôn Lặng Lẽ Buông / Bắc Cực Nam Ô Phủ Nắng / Nắng Mai Ánh Sáng Phủ / Sông Cả Ai Không Cần).`,
        summary: 'Quy luật sắp xếp ô, chu kỳ, nhóm và mẹo thơ ghi nhớ 20 nguyên tố hóa học đầu tiên.'
      },
      {
        pageNumber: 3,
        title: 'Bài 2: Bản chất của phản ứng hóa học & Định luật Lomonosov - Lavoisier',
        textContent: `BÀI 2: PHẢN ỨNG HÓA HỌC & ĐỊNH LUẬT BẢO TOÀN KHỐI LƯỢNG

1. BẢN CHẤT CỦA PHẢN ỨNG HÓA HỌC:
Trong phản ứng hóa học, chỉ có liên kết giữa các nguyên tử thay đổi, làm cho phân tử này biến đổi thành phân tử khác (tạo ra chất mới). Số nguyên tử của mỗi nguyên tố được giữ nguyên trước và sau phản ứng.

2. ĐỊNH LUẬT BẢO TOÀN KHỐI LƯỢNG:
"Trong một phản ứng hóa học, tổng khối lượng của các chất sản phẩm bằng tổng khối lượng của các chất tham gia phản ứng."
Biểu thức: m_A + m_B = m_C + m_D (với phản ứng A + B → C + D).

3. VÍ DỤ ỨNG DỤNG TÍNH TOÁN:
Đốt cháy hoàn toàn 6 gam Carbon (C) trong bình chứa khí Oxygen (O₂) thu được 22 gam khí Carbon dioxide (CO₂).
Tính khối lượng khí Oxygen đã tham gia phản ứng?
Lời giải:
Phương trình chữ: Carbon + Oxygen → Carbon dioxide.
Áp dụng định luật: m_C + m_O₂ = m_CO₂
⇒ 6 + m_O₂ = 22 ⇒ m_O₂ = 22 - 6 = 16 gam.`,
        summary: 'Định luật bảo toàn khối lượng và phương pháp giải bài toán định lượng cơ bản.'
      },
      {
        pageNumber: 4,
        title: 'Bài 2 (cont.): Cân bằng phương trình hóa học và phân loại phản ứng',
        textContent: `CÁC BƯỚC CÂN BẰNG PHƯƠNG TRÌNH HÓA HỌC:

Bước 1: Viết sơ đồ phản ứng gồm công thức hóa học của các chất tham gia và sản phẩm.
Bước 2: Cân bằng số nguyên tử của mỗi nguyên tố ở hai vế (nên cân bằng kim loại trước → phi kim → hydro → cuối cùng là oxy).
Bước 3: Viết phương trình hóa học hoàn chỉnh.

CÁC DẠNG PHẢN ỨNG CƠ BẢN:
1. Phản ứng hóa hợp: Nhiều chất kết hợp tạo thành 1 chất duy nhất (2H₂ + O₂ → 2H₂O).
2. Phản ứng phân hủy: 1 chất bị nhiệt phân tạo ra nhiều chất (2KMnO₄ → K₂MnO₄ + MnO₂ + O₂↑).
3. Phản ứng thế: Nguyên tử đơn chất thay thế nguyên tử nguyên tố khác trong hợp chất (Fe + CuSO₄ → FeSO₄ + Cu↓).
4. Phản ứng trung hòa: Acid tác dụng với Base tạo muối và nước (HCl + NaOH → NaCl + H₂O).`,
        summary: 'Quy tắc 3 bước cân bằng phương trình và 4 loại phản ứng hóa học thường gặp.'
      },
      {
        pageNumber: 5,
        title: 'Bài 3: Lực, Tác dụng của lực & Chuyển động cơ học',
        textContent: `BÀI 3: LỰC VÀ BIỂU DIỄN LỰC TRONG KHÔNG GIAN

1. KHÁI NIỆM VỀ LỰC:
Lực là tác dụng đẩy hoặc kéo của vật này lên vật khác. Kí hiệu là F, đơn vị đo lực là Newton (N).
Lực là một đại lượng vectơ, được biểu diễn bằng một mũi tên có:
• Gốc: Đặt tại điểm mà lực tác dụng lên vật.
• Hướng (phương và chiều): Cùng hướng với lực tác dụng.
• Độ dài: Biểu thị độ lớn của lực theo một tỉ xích cho trước.

2. CÁC LỰC THƯỜNG GẶP TRONG ĐỜI SỐNG:
• Trọng lực (P = 10 · m): Lực hút của Trái Đất tác dụng lên vật, phương thẳng đứng, chiều hướng về tâm Trái Đất.
• Lực ma sát (trượt, lăn, nghỉ): Cản trở chuyển động của vật khi tiếp xúc với bề mặt khác.
• Lực đàn hồi: Xuất hiện khi vật bị biến dạng và có xu hướng đưa vật trở về hình dạng ban đầu.
• Lực đẩy Archimedes (F_A = d · V): Lực nâng của chất lỏng tác dụng lên vật nhúng trong lòng nó.`,
        summary: 'Đặc trưng vectơ lực (điểm đặt, phương, chiều, độ lớn) và 4 lực cơ bản trong vật lý.'
      },
      {
        pageNumber: 6,
        title: 'Bài 3 (cont.): Năng lượng, Công cơ học và Bảo toàn cơ năng',
        textContent: `CÔNG CƠ HỌC VÀ ĐỊNH LUẬT BẢO TOÀN CƠ NĂNG

1. ĐIỀU KIỆN CÓ CÔNG CƠ HỌC:
Công cơ học chỉ xuất hiện khi có lực tác dụng vào vật và làm vật dịch chuyển theo quãng đường s.
Công thức: A = F · s
(Trong đó: A là công tính bằng Jun (J), F là lực tác dụng tính bằng Newton (N), s là quãng đường tính bằng mét (m)).

2. CÔNG SUẤT (TỐC ĐỘ SINH CÔNG):
P = A / t
(Đơn vị công suất là Oát (W), 1 kW = 1000 W).

3. ĐỊNH LUẬT BẢO TOÀN VÀ CHUYỂN HÓA CƠ NĂNG:
Trong quá trình chuyển động dưới tác dụng của trọng lực:
• Động năng (năng lượng do chuyển động) và Thế năng (năng lượng do độ cao) có thể chuyển hóa qua lại cho nhau.
• Tổng động năng và thế năng (Cơ năng) của vật luôn được bảo toàn nếu bỏ qua ma sát:
  W = W_đ + W_t = const.`,
        summary: 'Công thức tính công A = F·s, công suất P = A/t và định luật bảo toàn cơ năng.'
      }
    ]
  }
];
