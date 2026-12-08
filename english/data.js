/* Quokka Buddy — 학습 콘텐츠
   초등 3학년 눈높이 5개 테마. 각 turn.expect 는 "이 중 한 묶음이 모두 나오면 정답" 규칙.
   '|' 로 동의어(발음 인식 변형)를 묶었습니다. */

const THEMES = [
  {
    id: 'zoo',
    emoji: '🦘',
    title: '호주 동물원',
    en: 'Zoo & Animals',
    intro: '쿼카와 함께 호주 동물원에 가 봐요!',
    vocab: [
      { w: 'koala',     ko: '코알라',        ex: 'The koala is sleeping.' },
      { w: 'kangaroo',  ko: '캥거루',        ex: 'The kangaroo can jump.' },
      { w: 'wombat',    ko: '웜뱃',          ex: 'The wombat is big and slow.' },
      { w: 'emu',       ko: '에뮤(큰 새)',   ex: 'The emu is a big bird.' },
      { w: 'zoo',       ko: '동물원',        ex: 'We are at the zoo.' },
      { w: 'animal',    ko: '동물',          ex: 'What is your favorite animal?' },
      { w: 'cute',      ko: '귀여운',        ex: 'Koalas are so cute!' },
      { w: 'jump',      ko: '점프하다',      ex: 'The kangaroo is jumping.' }
    ],
    turns: [
      {
        q: 'Hi! I am Quokka. We are at the zoo! What animals do you want to see?',
        qKo: '동물원에서 어떤 동물을 보고 싶어?',
        sample: 'I want to see koalas!',
        sampleKo: '나는 코알라를 보고 싶어요!',
        expect: [['koala'], ['kangaroo'], ['wombat'], ['emu'], ['animal']],
        words: ['koala', 'kangaroo']
      },
      {
        q: 'Koalas sleep a lot. Do you like koalas?',
        qKo: '코알라는 잠을 많이 자. 너는 코알라가 좋아?',
        sample: 'Yes, I like koalas. They are cute!',
        sampleKo: '응, 나는 코알라가 좋아. 정말 귀여워!',
        expect: [['like'], ['cute'], ['yes']],
        words: ['koala', 'cute']
      },
      {
        q: 'Look! A kangaroo is jumping. What is the kangaroo doing?',
        qKo: '봐! 캥거루가 뛰고 있어. 캥거루가 뭘 하고 있지?',
        sample: 'The kangaroo is jumping!',
        sampleKo: '캥거루가 점프하고 있어요!',
        expect: [['jump'], ['hop']],
        words: ['kangaroo', 'jump']
      },
      {
        q: 'Wombats are big and slow. What is your favorite animal?',
        qKo: '웜뱃은 크고 느려. 네가 가장 좋아하는 동물은 뭐야?',
        sample: 'My favorite animal is the emu.',
        sampleKo: '내가 가장 좋아하는 동물은 에뮤야.',
        expect: [['favorite'], ['emu'], ['wombat'], ['koala'], ['kangaroo']],
        words: ['wombat', 'emu', 'animal']
      },
      {
        q: 'It is time to go home. Can you say goodbye to the animals?',
        qKo: '이제 집에 갈 시간이야. 동물들에게 인사해 볼까?',
        sample: 'Goodbye, koalas! See you later!',
        sampleKo: '안녕, 코알라들아! 나중에 또 봐!',
        expect: [['goodbye'], ['bye'], ['see you']],
        words: ['koala', 'zoo']
      }
    ]
  },
  {
    id: 'airport',
    emoji: '✈️',
    title: '공항 & 비행기',
    en: 'Airport',
    intro: '호주로 가는 비행기! 공항에서 쓰는 영어를 배워요.',
    vocab: [
      { w: 'airport',   ko: '공항',        ex: 'We are at the airport.' },
      { w: 'airplane',  ko: '비행기',      ex: 'The airplane is very big.' },
      { w: 'passport',  ko: '여권',        ex: 'Here is my passport.' },
      { w: 'suitcase',  ko: '여행 가방',   ex: 'My suitcase is blue.' },
      { w: 'window',    ko: '창가',        ex: 'I want a window seat.' },
      { w: 'seat',      ko: '좌석',        ex: 'This is my seat.' },
      { w: 'fly',       ko: '날다, 타고 가다', ex: 'We fly to Australia.' },
      { w: 'excited',   ko: '신나는',      ex: 'I am so excited!' }
    ],
    turns: [
      {
        q: 'We are at the airport now. Where are we?',
        qKo: '우리는 지금 공항에 있어. 우리가 어디에 있지?',
        sample: 'We are at the airport.',
        sampleKo: '우리는 공항에 있어요.',
        expect: [['airport']],
        words: ['airport']
      },
      {
        q: 'May I see your passport, please?',
        qKo: '여권을 보여 줄 수 있니?',
        sample: 'Here is my passport.',
        sampleKo: '여기 제 여권이에요.',
        expect: [['passport'], ['here']],
        words: ['passport']
      },
      {
        q: 'Do you want a window seat or an aisle seat?',
        qKo: '창가 자리가 좋아, 아니면 통로 쪽 자리가 좋아?',
        sample: 'I want a window seat, please.',
        sampleKo: '창가 자리로 주세요.',
        expect: [['window'], ['aisle'], ['seat']],
        words: ['window', 'seat']
      },
      {
        q: 'What do you want to drink on the airplane?',
        qKo: '비행기에서 어떤 음료를 마시고 싶어?',
        sample: 'I want apple juice, please.',
        sampleKo: '사과 주스로 주세요.',
        expect: [['juice'], ['water'], ['milk'], ['drink']],
        words: ['airplane']
      },
      {
        q: 'Are you excited to fly to Australia?',
        qKo: '호주로 비행기 타고 가는 거 신나?',
        sample: 'Yes! I am so excited!',
        sampleKo: '응! 정말 신나!',
        expect: [['excited'], ['happy'], ['yes']],
        words: ['excited', 'fly']
      }
    ]
  },
  {
    id: 'cafe',
    emoji: '🍦',
    title: '카페 & 간식 주문',
    en: 'Cafe Order',
    intro: '카페에서 아이스크림을 주문해 봐요!',
    vocab: [
      { w: 'ice cream',  ko: '아이스크림',  ex: 'I want an ice cream, please.' },
      { w: 'chocolate',  ko: '초콜릿',      ex: 'Chocolate, please!' },
      { w: 'vanilla',    ko: '바닐라',      ex: 'I like vanilla ice cream.' },
      { w: 'strawberry', ko: '딸기',        ex: 'Strawberry is sweet.' },
      { w: 'cone',       ko: '콘(아이스크림 콘)', ex: 'A cone, please.' },
      { w: 'menu',       ko: '메뉴',        ex: 'Can I see the menu?' },
      { w: 'delicious',  ko: '맛있는',      ex: 'It is delicious!' },
      { w: 'please',     ko: '부탁해요(정중한 말)', ex: 'Water, please.' }
    ],
    turns: [
      {
        q: 'Welcome to the cafe! What would you like?',
        qKo: '카페에 온 걸 환영해! 무엇을 드릴까?',
        sample: 'I would like an ice cream, please.',
        sampleKo: '아이스크림 하나 주세요.',
        expect: [['ice cream'], ['icecream'], ['ice cream cone']],
        words: ['ice cream', 'please']
      },
      {
        q: 'What flavor? We have chocolate, vanilla and strawberry.',
        qKo: '무슨 맛으로 할래? 초콜릿, 바닐라, 딸기가 있어.',
        sample: 'Chocolate, please!',
        sampleKo: '초콜릿으로 주세요!',
        expect: [['chocolate'], ['vanilla'], ['strawberry']],
        words: ['chocolate', 'vanilla', 'strawberry']
      },
      {
        q: 'Would you like a cup or a cone?',
        qKo: '컵에 담아 줄까, 콘에 담아 줄까?',
        sample: 'A cone, please.',
        sampleKo: '콘에 담아 주세요.',
        expect: [['cone'], ['cup']],
        words: ['cone']
      },
      {
        q: 'Here you are. That is five dollars.',
        qKo: '여기 있어요. 오천 원이에요.',
        sample: 'Here you are. Thank you!',
        sampleKo: '여기요. 고마워요!',
        expect: [['thank'], ['here you are']],
        words: ['please']
      },
      {
        q: 'How does it taste?',
        qKo: '맛이 어때?',
        sample: 'It is delicious!',
        sampleKo: '정말 맛있어!',
        expect: [['delicious'], ['yummy'], ['sweet'], ['good']],
        words: ['delicious']
      }
    ]
  },
  {
    id: 'school',
    emoji: '🏫',
    title: '학교 & 친구',
    en: 'School & Friends',
    intro: '학교에서 새 친구에게 말을 걸어 봐요!',
    vocab: [
      { w: 'friend',    ko: '친구',      ex: 'She is my best friend.' },
      { w: 'teacher',   ko: '선생님',    ex: 'My teacher is very kind.' },
      { w: 'classroom', ko: '교실',      ex: 'This is our classroom.' },
      { w: 'library',   ko: '도서관',    ex: 'I read books in the library.' },
      { w: 'lunch',     ko: '점심',      ex: 'We eat lunch at school.' },
      { w: 'play',      ko: '놀다',      ex: 'Let us play together!' },
      { w: 'music',     ko: '음악',      ex: 'I like music class.' },
      { w: 'art',       ko: '미술',      ex: 'My favorite subject is art.' }
    ],
    turns: [
      {
        q: 'Hi! I am your new friend. What is your name?',
        qKo: '안녕! 나는 네 새 친구야. 이름이 뭐야?',
        sample: 'My name is Alice.',
        sampleKo: '내 이름은 앨리스야.',
        expect: [['my name'], ['name is'], ['i am alice']],
        words: ['friend']
      },
      {
        q: 'How are you today?',
        qKo: '오늘 기분이 어때?',
        sample: 'I am fine, thank you!',
        sampleKo: '나는 잘 지내, 고마워!',
        expect: [['fine'], ['good'], ['great'], ['happy']],
        words: ['friend']
      },
      {
        q: 'What is your favorite subject?',
        qKo: '가장 좋아하는 과목은 뭐야?',
        sample: 'My favorite subject is art.',
        sampleKo: '내가 가장 좋아하는 과목은 미술이야.',
        expect: [['art'], ['music'], ['math'], ['english'], ['favorite']],
        words: ['art', 'music']
      },
      {
        q: 'Let us play together at lunch time. Do you want to play?',
        qKo: '점심시간에 같이 놀자. 같이 놀래?',
        sample: 'Yes, let us play together!',
        sampleKo: '응, 같이 놀자!',
        expect: [['play'], ['yes'], ['together']],
        words: ['play', 'lunch']
      },
      {
        q: 'What did you learn at school today?',
        qKo: '오늘 학교에서 뭘 배웠어?',
        sample: 'I learned about animals.',
        sampleKo: '나는 동물에 대해 배웠어.',
        expect: [['learn'], ['about'], ['library'], ['classroom']],
        words: ['classroom', 'library']
      }
    ]
  },
  {
    id: 'weekend',
    emoji: '🏠',
    title: '주말 & 가족',
    en: 'Weekend & Family',
    intro: '주말에 가족과 무엇을 했는지 이야기해요.',
    vocab: [
      { w: 'weekend',  ko: '주말',       ex: 'What did you do this weekend?' },
      { w: 'family',   ko: '가족',       ex: 'I went with my family.' },
      { w: 'park',     ko: '공원',       ex: 'Let us go to the park.' },
      { w: 'movie',    ko: '영화',       ex: 'We watched a movie.' },
      { w: 'picnic',   ko: '소풍, 피크닉', ex: 'We had a picnic.' },
      { w: 'grandma',  ko: '할머니',     ex: 'I visited my grandma.' },
      { w: 'cook',     ko: '요리하다',   ex: 'My mom cooks dinner.' },
      { w: 'happy',    ko: '행복한',     ex: 'I am happy today.' }
    ],
    turns: [
      {
        q: 'What did you do this weekend?',
        qKo: '이번 주말에 뭐 했어?',
        sample: 'I went to the zoo with my family.',
        sampleKo: '가족과 동물원에 갔어.',
        expect: [['went'], ['weekend'], ['park'], ['zoo'], ['family']],
        words: ['weekend', 'family']
      },
      {
        q: 'Who did you go with?',
        qKo: '누구와 함께 갔어?',
        sample: 'I went with my mom.',
        sampleKo: '엄마와 함께 갔어.',
        expect: [['with'], ['mom'], ['mum'], ['dad'], ['family']],
        words: ['family']
      },
      {
        q: 'What did you see there?',
        qKo: '거기서 무엇을 봤어?',
        sample: 'I saw a big kangaroo!',
        sampleKo: '큰 캥거루를 봤어!',
        expect: [['saw'], ['see'], ['kangaroo'], ['koala']],
        words: ['park']
      },
      {
        q: 'That sounds fun! What do you want to do next weekend?',
        qKo: '정말 재미있었겠다! 다음 주말에는 뭐 하고 싶어?',
        sample: 'I want to go to the park.',
        sampleKo: '공원에 가고 싶어.',
        expect: [['want'], ['park'], ['movie'], ['picnic']],
        words: ['weekend', 'park']
      },
      {
        q: 'Shall we have a picnic with your family?',
        qKo: '우리 가족과 소풍 갈까?',
        sample: 'Yes! Let us have a picnic!',
        sampleKo: '응! 소풍 가자!',
        expect: [['picnic'], ['yes'], ['let us']],
        words: ['picnic']
      }
    ]
  }
];

/* 단어 사전 (word -> 정보) : 레벨 업·퀴즈 오답 보기용 */
const VOCAB = {};
THEMES.forEach(function (t) {
  t.vocab.forEach(function (v) {
    VOCAB[v.w] = { w: v.w, ko: v.ko, ex: v.ex, themeId: t.id };
  });
});
