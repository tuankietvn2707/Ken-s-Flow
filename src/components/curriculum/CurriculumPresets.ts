export interface CurriculumPreset {
  id: string;
  title: string;
  category: string;
  level: string;
  coverColor: string;
  units: {
    title: string;
    description?: string;
    subUnits?: { title: string; description?: string }[];
  }[];
}

export const CURRICULUM_PRESETS: CurriculumPreset[] = [
  {
    id: 'ef-elem',
    title: 'English File Elementary (4th Edition)',
    category: 'General English',
    level: 'A1 - A2',
    coverColor: '#0284c7', // Sky
    units: [
      {
        title: 'Unit 1: Welcome to the class',
        description: 'Verb be, possessive adjectives, greetings',
        subUnits: [
          { title: '1.1 Vocabulary: Days of the week & Numbers 0-20', description: 'Từ vựng số đếm và ngày trong tuần' },
          { title: '1.2 Grammar: Verb be (positive, negative, questions)', description: 'Cấu trúc câu với động từ To Be' },
          { title: '1.3 Practical English: Classroom language & Greetings', description: 'Giao tiếp thực hành trong lớp học' },
        ]
      },
      {
        title: 'Unit 2: Where are you from?',
        description: 'Countries, nationalities, simple questions',
        subUnits: [
          { title: '2.1 Vocabulary: Countries & Nationalities', description: 'Tên quốc gia và quốc tịch phổ biến' },
          { title: '2.2 Grammar: Possessive adjectives (my, your, his, her...)', description: 'Tính từ sở hữu và đại từ' },
          { title: '2.3 Speaking: Asking and telling where you are from', description: 'Luyện nói và hỏi đáp xuất thân' },
        ]
      },
      {
        title: 'Unit 3: Things in your bag',
        description: 'Singular and plural nouns, this/that/these/those',
        subUnits: [
          { title: '3.1 Vocabulary: Everyday objects & Small things', description: 'Đồ dùng cá nhân mang theo hàng ngày' },
          { title: '3.2 Grammar: Singular/Plural nouns & Demonstratives', description: 'Danh từ số ít/nhiều và This/That/These/Those' },
          { title: '3.3 Pronunciation: /s/, /z/, and /iz/ endings', description: 'Luyện phát âm đuôi -s/-es' },
        ]
      },
      {
        title: 'Unit 4: Family and friends',
        description: 'Possessive ’s, family vocabulary, adjectives',
        subUnits: [
          { title: '4.1 Vocabulary: Family members & Relationships', description: 'Thành viên trong gia đình' },
          { title: '4.2 Grammar: Possessive ’s & Whose...?', description: 'Sở hữu cách và câu hỏi Whose' },
          { title: '4.3 Reading & Listening: Describing people & Appearance', description: 'Miêu tả ngoại hình và tính cách' },
        ]
      },
      {
        title: 'Unit 5: Daily Life & Routines',
        description: 'Present simple affirmative & negative, daily activities',
        subUnits: [
          { title: '5.1 Vocabulary: Daily routine verbs', description: 'Các hoạt động thường nhật từ sáng đến tối' },
          { title: '5.2 Grammar: Present simple (I/You/We/They & He/She/It)', description: 'Thì hiện tại đơn câu khẳng định & phủ định' },
          { title: '5.3 Speaking: A typical day in my life', description: 'Luyện nói về một ngày bận rộn' },
        ]
      },
      { title: 'Unit 6: Jobs & Places of Work', description: 'Present simple questions, jobs, telling the time' },
      { title: 'Unit 7: Free Time & Hobbies', description: 'Can/can’t, like/love/hate + -ing, leisure activities' },
      { title: 'Unit 8: Shopping & Clothes', description: 'Object pronouns, clothes vocabulary, prices' },
      { title: 'Unit 9: Food & Restaurants', description: 'Countable/uncountable, a/an, some/any, food' },
      { title: 'Unit 10: Travel & Transport', description: 'Past simple of be, transport words, holiday activities' },
      { title: 'Unit 11: Past Events & Stories', description: 'Past simple regular and irregular verbs' },
      { title: 'Unit 12: Future Plans & Dreams', description: 'Be going to (plans & predictions), future time expressions' },
    ]
  },
  {
    id: 'ef-pre-int',
    title: 'English File Pre-Intermediate (4th Edition)',
    category: 'General English',
    level: 'A2 - B1',
    coverColor: '#059669', // Emerald
    units: [
      { title: 'Unit 1: Where are you from?', description: 'Word order in questions, describing people' },
      { title: 'Unit 2: Spending time', description: 'Present simple vs continuous, clothes, prepositions of time' },
      { title: 'Unit 3: We are all connected', description: 'Be going to, present continuous for future, airports' },
      { title: 'Unit 4: House & Home', description: 'Present perfect + yet/already, house chores, rooms' },
      { title: 'Unit 5: Faster, higher, stronger', description: 'Comparatives & superlatives, time and money' },
      { title: 'Unit 6: Mind & Body', description: 'Will / won’t (predictions & promises), opposite verbs' },
      { title: 'Unit 7: Success stories', description: 'Uses of the infinitive with to, verbs + infinitive' },
      { title: 'Unit 8: If you don’t ask...', description: 'If + present, will + infinitive (First conditional), confusing verbs' },
      { title: 'Unit 9: What a life!', description: 'Present perfect + for/since, biography vocabulary' },
      { title: 'Unit 10: Being creative', description: 'Passive voice, art and inventions' },
      { title: 'Unit 11: Crime & Mystery', description: 'Past continuous, crime and detective vocabulary' },
      { title: 'Unit 12: Strange but true', description: 'Past perfect, phrasal verbs, review' },
    ]
  },
  {
    id: 'ef-int',
    title: 'English File Intermediate (4th Edition)',
    category: 'General English',
    level: 'B1 - B2',
    coverColor: '#7c3aed', // Purple
    units: [
      { title: 'Unit 1: Eating in... and out', description: 'Present simple & continuous, action & non-action verbs, food' },
      { title: 'Unit 2: Modern families', description: 'Present perfect & past simple, personality adjectives' },
      { title: 'Unit 3: Surviving emergencies', description: 'Narrative tenses (past simple, past continuous, past perfect)' },
      { title: 'Unit 4: No mobile phones!', description: 'Passive voice, modal verbs of obligation & prohibition' },
      { title: 'Unit 5: Sporting superstitions', description: 'Past modals, sport idioms, expressing feelings' },
      { title: 'Unit 6: Behind the scenes', description: 'Passive forms, cinema and filmmaking' },
      { title: 'Unit 7: Every breath you take', description: 'First & second conditionals, climate change & nature' },
      { title: 'Unit 8: High chance of success', description: 'Reported speech, job interviews and career' },
      { title: 'Unit 9: Lucky breaks', description: 'Third conditional, making decisions, idioms' },
      { title: 'Unit 10: Modern wonders', description: 'Relative clauses, science and technological inventions' },
    ]
  },
  {
    id: 'dest-b1',
    title: 'Destination B1: Grammar & Vocabulary',
    category: 'Grammar & Vocabulary',
    level: 'B1 Threshold',
    coverColor: '#d97706', // Amber
    units: [
      { title: 'Unit 1: Present simple, present continuous, stative verbs' },
      { title: 'Unit 2: Past simple, past continuous, used to' },
      { title: 'Unit 3: Fun and games (Vocabulary & Phrasal Verbs)' },
      { title: 'Unit 4: Present perfect simple, present perfect continuous' },
      { title: 'Unit 5: Past perfect simple, past perfect continuous' },
      { title: 'Unit 6: Learning and doing (Vocabulary)' },
      { title: 'Unit 7: Future forms (will, be going to, present continuous)' },
      { title: 'Unit 8: Prepositions of time and place' },
      { title: 'Unit 9: Coming and going (Travel vocabulary)' },
      { title: 'Unit 10: The passive voice (all tenses)' },
      { title: 'Unit 11: Countable & uncountable nouns, articles' },
      { title: 'Unit 12: Friends and relations (Vocabulary)' },
      { title: 'Unit 13: Pronouns and possessives' },
      { title: 'Unit 14: Modals: ability, permission, advice' },
      { title: 'Unit 15: Buying and selling (Money vocabulary)' },
      { title: 'Unit 16: Modals: obligation, necessity, deduction' },
      { title: 'Unit 17: Conditionals: zero, first, second' },
      { title: 'Unit 18: Inventions and discoveries (Science vocabulary)' },
      { title: 'Unit 19: Conditionals: third conditional, wish' },
      { title: 'Unit 20: Relative clauses (defining & non-defining)' },
      { title: 'Unit 21: Sending and receiving (Communication vocabulary)' },
      { title: 'Unit 22: Reported speech, reported questions' },
      { title: 'Unit 23: -ing form and infinitives' },
      { title: 'Unit 24: People and daily life (Vocabulary)' },
      { title: 'Unit 25: Question tags, indirect questions' },
      { title: 'Unit 26: Prepositional phrases and collocation review' },
      { title: 'Unit 27: Working and earning (Employment vocabulary)' },
      { title: 'Unit 28: Final Comprehensive Review & Progress Test' },
    ]
  },
  {
    id: 'dest-b2',
    title: 'Destination B2: Grammar & Vocabulary',
    category: 'Grammar & Vocabulary',
    level: 'B2 Vantage',
    coverColor: '#e11d48', // Rose
    units: [
      { title: 'Unit 1: Present time (Simple, Continuous, Perfect)' },
      { title: 'Unit 2: Past time (Simple, Continuous, Perfect, used to)' },
      { title: 'Unit 3: Travel and transport (Vocab & Phrasal Verbs)' },
      { title: 'Unit 4: Future time / Relative clauses' },
      { title: 'Unit 5: Modals: Ability, possibility, obligation' },
      { title: 'Unit 6: Hobbies, sport and games' },
      { title: 'Unit 7: Clauses of contrast, purpose and reason' },
      { title: 'Unit 8: Passives and causative structures' },
      { title: 'Unit 9: Science and technology' },
      { title: 'Unit 10: Conditionals and wish structures' },
      { title: 'Unit 11: Gerunds and infinitives' },
      { title: 'Unit 12: The media and communication' },
      { title: 'Unit 13: Reported speech & reporting verbs' },
      { title: 'Unit 14: Nouns, articles and determiners' },
      { title: 'Unit 15: People and society' },
      { title: 'Unit 16: Adjectives and adverbs / Inversion' },
      { title: 'Unit 17: Prepositions & Prepositional phrases' },
      { title: 'Unit 18: Law and order' },
      { title: 'Unit 19: Pronouns and substitution' },
      { title: 'Unit 20: Collocations and idioms review' },
      { title: 'Unit 21: Health and fitness' },
      { title: 'Unit 22: Conjunctions and linking devices' },
      { title: 'Unit 23: Phrasal verbs mastery' },
      { title: 'Unit 24: Food and drink' },
      { title: 'Unit 25: Word formation & affixation' },
      { title: 'Unit 26: Confusing words & false friends' },
      { title: 'Unit 27: Business and money' },
      { title: 'Unit 28: Final Comprehensive B2 Exam Simulation' },
    ]
  },
  {
    id: 'ielts-mastery',
    title: 'IELTS Band 6.5+ Comprehensive Booster',
    category: 'IELTS Academic',
    level: 'Intermediate - Advanced',
    coverColor: '#0d9488', // Teal
    units: [
      { title: 'Module 1: IELTS Overview & Strategy Orientation', description: 'Band descriptors, test format, score calculation' },
      { title: 'Module 2: Listening Part 1 & Form Completion', description: 'Spelling, numbers, names, distractor identification' },
      { title: 'Module 3: Reading: Skimming, Scanning & Matching Headings', description: 'Topic sentences, keyword synonyms, timing' },
      { title: 'Module 4: Writing Task 1: Line Graphs & Bar Charts', description: 'Trend vocabulary, overview paragraph, data comparison' },
      { title: 'Module 5: Speaking Part 1: Fluency & Topic Expansion', description: 'Work, study, hometown, hobbies with natural fillers' },
      { title: 'Module 6: Listening Part 2: Maps & Multiple Choice', description: 'Spatial prepositions, navigating diagrams, distractors' },
      { title: 'Module 7: Reading: True / False / Not Given Mastery', description: 'Fact vs opinion, identifying unstated information' },
      { title: 'Module 8: Writing Task 1: Pie Charts, Tables & Maps', description: 'Proportions, static comparisons, before & after transformations' },
      { title: 'Module 9: Speaking Part 2: 2-Minute Monologue Strategy', description: 'PPF method (Past-Present-Future), storytelling structure' },
      { title: 'Module 10: Listening Part 3: Academic Discussion', description: 'Multiple speakers, identifying attitudes and agreement' },
      { title: 'Module 11: Reading: Summary Completion & Matching Information', description: 'Word limit rules, grammar-based predictions' },
      { title: 'Module 12: Writing Task 2: Agree / Disagree & Discussion Essays', description: 'Clear thesis statement, PEEL paragraph structure' },
      { title: 'Module 13: Speaking Part 3: Abstract Ideas & Deep Discussions', description: 'Society, technology, culture, hypothetical structures' },
      { title: 'Module 14: Writing Task 2: Problem-Solution & Direct Questions', description: 'Cause analysis, realistic solutions, conclusion wrap-up' },
      { title: 'Module 15: Listening Part 4: Monologue Lecture Note-Taking', description: 'Signposting language, complex academic terminology' },
      { title: 'Module 16: Full IELTS Mock Exam & Band Evaluation', description: 'Complete 4-skill simulation under exam conditions' },
    ]
  },
  {
    id: 'comm-spoken',
    title: 'Giao Tiếp Tiếng Anh Phản Xạ Thực Chiến',
    category: 'Giao Tiếp & Phản Xạ',
    level: 'A2 - B1+',
    coverColor: '#f59e0b', // Amber-Gold
    units: [
      { title: 'Bài 1: Giới thiệu bản thân, phong thái & ấn tượng đầu tiên' },
      { title: 'Bài 2: Giao tiếp hàng ngày: Hỏi thăm, bắt chuyện Small Talk' },
      { title: 'Bài 3: Gọi món nhà hàng, order cafe & thanh toán lịch sự' },
      { title: 'Bài 4: Mua sắm, hỏi giá, trả giá & đổi trả hàng hóa' },
      { title: 'Bài 5: Hỏi đường, chỉ dẫn địa điểm & phương tiện công cộng' },
      { title: 'Bài 6: Sân bay, thủ tục check-in, khách sạn & du lịch' },
      { title: 'Bài 7: Giao tiếp công sở: Viết email, trao đổi với đồng nghiệp' },
      { title: 'Bài 8: Trả lời điện thoại & đặt lịch hẹn chuyên nghiệp' },
      { title: 'Bài 9: Thuyết trình ngắn & trình bày ý kiến cá nhân' },
      { title: 'Bài 10: Đồng ý, từ chối khéo léo & đàm phán ý kiến' },
      { title: 'Bài 11: Xử lý tình huống khẩn cấp, bệnh viện & nhà thuốc' },
      { title: 'Bài 12: Phỏng vấn xin việc bằng tiếng Anh ấn tượng' },
    ]
  },
  {
    id: 'global-success-10',
    title: 'Tiếng Anh 10 - Global Success',
    category: 'Chương trình THPT',
    level: 'Lớp 10',
    coverColor: '#2563eb', // Blue
    units: [
      { title: 'Unit 1: Family Life', description: 'Present simple vs present continuous, household chores' },
      { title: 'Unit 2: Humans and the Environment', description: 'Future with will and be going to, eco-friendly lifestyle' },
      { title: 'Unit 3: Music', description: 'Compound sentences, to-infinitives and bare infinitives' },
      { title: 'Unit 4: For a Better Community', description: 'Past simple vs past continuous with when/while, volunteering' },
      { title: 'Unit 5: Inventions', description: 'Present perfect, gerunds and to-infinitives' },
      { title: 'Unit 6: Gender Equality', description: 'Passive voice with modals, career choices' },
      { title: 'Unit 7: Vietnam and International Organisations', description: 'Comparative and superlative adjectives' },
      { title: 'Unit 8: New Ways to Learn', description: 'Relative clauses (who, which, that, whose), digital learning' },
      { title: 'Unit 9: Protecting the Environment', description: 'Reported speech (statements & questions)' },
      { title: 'Unit 10: Ecotourism', description: 'Conditional sentences type 1 & 2' },
    ]
  },
  {
    id: 'global-success-11',
    title: 'Tiếng Anh 11 - Global Success',
    category: 'Chương trình THPT',
    level: 'Lớp 11',
    coverColor: '#4f46e5', // Indigo
    units: [
      { title: 'Unit 1: A Long and Healthy Life', description: 'Past simple vs present perfect' },
      { title: 'Unit 2: The Generation Gap', description: 'Modal verbs of obligation and advice' },
      { title: 'Unit 3: Cities of the Future', description: 'Stative verbs in continuous forms, linking verbs' },
      { title: 'Unit 4: ASEAN and Vietnam', description: 'Gerunds as subjects and objects' },
      { title: 'Unit 5: Global Warming', description: 'Present participle and past participle clauses' },
      { title: 'Unit 6: Preserving Our Heritage', description: 'To-infinitive clauses' },
      { title: 'Unit 7: Education Options for School-Leavers', description: 'Perfect gerunds and perfect participle clauses' },
      { title: 'Unit 8: Becoming Independent', description: 'Cleft sentences with It is / was... that / who' },
      { title: 'Unit 9: Social Issues', description: 'Linking words and phrases' },
      { title: 'Unit 10: The Ecosystem', description: 'Compound nouns and compound adjectives' },
    ]
  },
  {
    id: 'global-success-12',
    title: 'Tiếng Anh 12 - Global Success',
    category: 'Chương trình THPT',
    level: 'Lớp 12',
    coverColor: '#0891b2', // Cyan
    units: [
      { title: 'Unit 1: Life Stories We Admire', description: 'Past simple vs past continuous' },
      { title: 'Unit 2: A Multicultural World', description: 'Articles (a/an/the/zero article)' },
      { title: 'Unit 3: Green Living', description: 'Adverbial clauses of manner and result' },
      { title: 'Unit 4: Urbanisation', description: 'Compound adjectives and subjunctive structures' },
      { title: 'Unit 5: The World of Work', description: 'Relative clauses with prepositions' },
      { title: 'Unit 6: Artificial Intelligence', description: 'Active and passive causatives' },
      { title: 'Unit 7: The World of Mass Media', description: 'Reported speech with gerunds and infinitives' },
      { title: 'Unit 8: Wildlife Conservation', description: 'Inversion with negative adverbials' },
      { title: 'Unit 9: Career Paths', description: 'Phrasal verbs in professional contexts' },
      { title: 'Unit 10: Lifelong Learning', description: 'Conditionals in mixed forms' },
    ]
  }
];

// Helper functions for User's Saved Curriculum Library (localStorage)
const SAVED_CURRICULUMS_STORAGE_KEY = 'tutorflow_saved_curriculum_templates';

export const getSavedCurriculumTemplates = (): CurriculumPreset[] => {
  try {
    const raw = localStorage.getItem(SAVED_CURRICULUMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Error reading saved curriculum templates:', e);
    return [];
  }
};

export const saveCurriculumTemplate = (preset: CurriculumPreset): boolean => {
  try {
    const existing = getSavedCurriculumTemplates();
    // If already exists with same ID or Title, update it; otherwise add to top
    const existingIndex = existing.findIndex(p => p.id === preset.id || p.title.toLowerCase().trim() === preset.title.toLowerCase().trim());
    let updated: CurriculumPreset[];
    if (existingIndex >= 0) {
      updated = [...existing];
      updated[existingIndex] = { ...preset, id: existing[existingIndex].id };
    } else {
      updated = [preset, ...existing];
    }
    localStorage.setItem(SAVED_CURRICULUMS_STORAGE_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    console.error('Error saving curriculum template:', e);
    return false;
  }
};

export const deleteSavedCurriculumTemplate = (presetId: string): boolean => {
  try {
    const existing = getSavedCurriculumTemplates();
    const filtered = existing.filter(p => p.id !== presetId);
    localStorage.setItem(SAVED_CURRICULUMS_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  } catch (e) {
    console.error('Error deleting curriculum template:', e);
    return false;
  }
};
