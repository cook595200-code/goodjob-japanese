/**
 * 참 잘했어요 일본어 — 히라가나 46자 + 가타카나 46자 = 총 92자 표준 필순 데이터
 * 일본 문부과학성 표준 필순 기반 (0~100 정규화 원고지 좌표계)
 * 다정한 한국어 엄마 구어체 멘트 뱅크 (기계식 문구 0건)
 */
(function (root) {
  'use strict';

  var MOM_VOICES = {
    coverOpen: [
      '자, 이제 일본어 받아쓰기 좀 해볼까? 소리 잘 들어봐.'
    ],
    firstQuestionIntro: '첫 번째 글자야, 들어봐.',
    writingReady: [
      '소리 잘 듣고, 손끝으로 천천히 한 획씩 써봐.',
      '귀 기울여 들어보고, 공책 칸에 큼직하게 써보자.',
      '급하지 않아, 소리 잘 듣고 차근차근 써볼까?'
    ],
    perfect: [
      '아이구 잘했네!',
      '아이고 이뻐라!',
      '어이구, 우리 아가 일본어 글씨도 참 예쁘게 쓴다!',
      '맞았어! 참 잘했네.',
      '아이고 기특해라!',
      '획순까지 딱 맞았어! 우리 아가 정말 잘 쓰네.'
    ],
    order: [
      '모양은 잘 그렸는데, 쓰는 순서가 살짝 달랐어. 요 화살표 순서대로 쓰면 훨씬 예뻐진다.',
      '아깝다! 이 획부터 먼저 긋는 거야, 한번 봐봐.'
    ],
    wrong: [
      '괜찮아, 처음엔 다 헷갈려. 소리 다시 들어보고 밑그림 따라서 천천히 한번 써보자.'
    ],
    traceSuccess: [
      '옳지, 밑그림 따라 참 반듯하게 잘 썼네!',
      '아이고 잘했다! 이제 손끝에 모양이 착 익었을 거야.'
    ],
    traceRetry: [
      '괜찮아, 빨간 화살표 따라 천천히 한 번 더 그어보자.',
      '천천히 해도 돼, 연한 선 위로 살살 따라 써볼까?'
    ],
    finishUnit: [
      '우와, 벌써 한 줄 다 썼네! 정말 기특하다. 다음 줄도 이어서 해볼까?'
    ],
    finishExam: [
      '우와, 열 문제 종합 시험을 끝까지 다 썼네! 정말 대견하다.'
    ],
    voiceTestKo: '안녕, 엄마랑 일본어 글씨도 한 자씩 천천히 써보자.',
    voiceTestJa: 'あ、い、う、え、お'
  };

  // =========================================================
  // 1부: 히라가나 청음 46자 (50음도 10줄 순서)
  // =========================================================
  var HIRAGANA_ROW_DEFS = [
    {
      rowIndex: 0,
      rowId: 'a',
      rowName: '아행',
      label: 'あ · い · う · え · お',
      title: '1부 히라가나 · 아행 (あ~お)',
      items: [
        {
          char: 'あ', romaji: 'a', koRead: '아',
          hintText: "'아' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[22, 28], [48, 25], [72, 22]] },
            { points: [[46, 12], [44, 42], [46, 70], [50, 84]] },
            { points: [[64, 38], [52, 58], [34, 76], [22, 74], [24, 58], [42, 46], [64, 46], [78, 56], [76, 74], [58, 86]] }
          ]
        },
        {
          char: 'い', romaji: 'i', koRead: '이',
          hintText: "'이' 소리가 나는 글자야",
          strokes: [
            { points: [[24, 24], [22, 54], [28, 76], [38, 78], [46, 68]] },
            { points: [[68, 28], [76, 48], [78, 68]] }
          ]
        },
        {
          char: 'う', romaji: 'u', koRead: '우',
          hintText: "'우' 소리가 나는 글자야",
          strokes: [
            { points: [[38, 16], [52, 22], [62, 28]] },
            { points: [[28, 44], [46, 36], [64, 38], [72, 50], [66, 68], [46, 84]] }
          ]
        },
        {
          char: 'え', romaji: 'e', koRead: '에',
          hintText: "'에' 소리가 나는 글자야",
          strokes: [
            { points: [[36, 16], [52, 22], [62, 26]] },
            { points: [[24, 42], [62, 38], [44, 58], [24, 80], [42, 64], [54, 62], [58, 76], [72, 80], [82, 78]] }
          ]
        },
        {
          char: 'お', romaji: 'o', koRead: '오',
          hintText: "'오' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[22, 30], [42, 28], [58, 25]] },
            { points: [[40, 14], [40, 56], [38, 78], [24, 78], [22, 64], [38, 52], [62, 50], [78, 60], [76, 76], [60, 86]] },
            { points: [[70, 26], [78, 34], [84, 40]] }
          ]
        }
      ]
    },
    {
      rowIndex: 1,
      rowId: 'ka',
      rowName: '카행',
      label: 'か · き · く · け · こ',
      title: '1부 히라가나 · 카행 (か~こ)',
      items: [
        {
          char: 'か', romaji: 'ka', koRead: '카',
          hintText: "'카' 소리가 나는 글자야",
          strokes: [
            { points: [[18, 42], [44, 38], [58, 44], [56, 68], [48, 82], [38, 76]] },
            { points: [[42, 16], [36, 46], [28, 72], [22, 84]] },
            { points: [[70, 30], [80, 44], [86, 56]] }
          ]
        },
        {
          char: 'き', romaji: 'ki', koRead: '키',
          hintText: "'키' 소리가 나는 글자야",
          strokes: [
            { points: [[24, 28], [50, 25], [72, 22]] },
            { points: [[22, 48], [50, 45], [74, 41]] },
            { points: [[44, 14], [52, 36], [62, 60], [66, 66]] },
            { points: [[28, 68], [32, 80], [50, 84], [68, 82]] }
          ],
          variants: [
            {
              label: '3획 손글씨 연결형',
              strokes: [
                { points: [[24, 28], [50, 25], [72, 22]] },
                { points: [[22, 48], [50, 45], [74, 41]] },
                { points: [[44, 14], [54, 40], [64, 62], [42, 66], [30, 74], [42, 84], [68, 82]] }
              ]
            }
          ]
        },
        {
          char: 'く', romaji: 'ku', koRead: '쿠',
          hintText: "'쿠' 소리가 나는 글자야",
          strokes: [
            { points: [[64, 16], [46, 34], [32, 50], [48, 68], [68, 86]] }
          ]
        },
        {
          char: 'け', romaji: 'ke', koRead: '케',
          hintText: "'케' 소리가 나는 글자야",
          strokes: [
            { points: [[24, 20], [20, 50], [24, 78], [32, 72]] },
            { points: [[46, 36], [66, 34], [82, 32]] },
            { points: [[68, 16], [68, 48], [64, 72], [52, 86]] }
          ]
        },
        {
          char: 'こ', romaji: 'ko', koRead: '코',
          hintText: "'코' 소리가 나는 글자야",
          strokes: [
            { points: [[28, 28], [52, 26], [70, 28], [64, 36]] },
            { points: [[24, 66], [34, 76], [56, 78], [76, 74]] }
          ]
        }
      ]
    },
    {
      rowIndex: 2,
      rowId: 'sa',
      rowName: '사행',
      label: 'さ · し · す · せ · そ',
      title: '1부 히라가나 · 사행 (さ~そ)',
      items: [
        {
          char: 'さ', romaji: 'sa', koRead: '사',
          hintText: "'사' 소리가 나는 글자야",
          strokes: [
            { points: [[22, 34], [50, 31], [76, 28]] },
            { points: [[46, 14], [56, 38], [68, 60]] },
            { points: [[26, 66], [32, 78], [52, 84], [70, 82]] }
          ],
          variants: [
            {
              label: '2획 손글씨 연결형',
              strokes: [
                { points: [[22, 34], [50, 31], [76, 28]] },
                { points: [[46, 14], [58, 40], [66, 58], [42, 64], [28, 74], [46, 84], [70, 82]] }
              ]
            }
          ]
        },
        {
          char: 'し', romaji: 'shi', koRead: '시',
          hintText: "'시' 소리가 나는 글자야",
          strokes: [
            { points: [[34, 16], [32, 52], [36, 76], [52, 84], [72, 76], [82, 62]] }
          ]
        },
        {
          char: 'す', romaji: 'su', koRead: '스',
          hintText: "'스' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[20, 28], [52, 26], [82, 24]] },
            { points: [[56, 12], [56, 46], [50, 62], [38, 62], [36, 50], [46, 44], [56, 52], [54, 72], [40, 86]] }
          ]
        },
        {
          char: 'せ', romaji: 'se', koRead: '세',
          hintText: "'세' 소리가 나는 글자야",
          strokes: [
            { points: [[16, 42], [50, 38], [84, 34]] },
            { points: [[66, 18], [66, 46], [62, 62], [52, 62]] },
            { points: [[34, 22], [32, 58], [38, 78], [58, 82], [78, 80]] }
          ]
        },
        {
          char: 'そ', romaji: 'so', koRead: '소',
          hintText: "'소' 소리가 나는 글자야",
          strokes: [
            { points: [[32, 20], [64, 18], [46, 34], [24, 48], [66, 44], [46, 56], [42, 72], [54, 84], [72, 84]] }
          ],
          variants: [
            {
              label: '2획 분리형',
              strokes: [
                { points: [[34, 18], [50, 24], [62, 28]] },
                { points: [[24, 44], [68, 40], [46, 56], [42, 72], [54, 84], [72, 84]] }
              ]
            }
          ]
        }
      ]
    },
    {
      rowIndex: 3,
      rowId: 'ta',
      rowName: '타행',
      label: 'た · ち · つ · て · と',
      title: '1부 히라가나 · 타행 (た~と)',
      items: [
        {
          char: 'た', romaji: 'ta', koRead: '타',
          hintText: "'타' 소리가 나는 글자야",
          strokes: [
            { points: [[18, 32], [36, 30], [50, 28]] },
            { points: [[36, 14], [30, 48], [22, 82]] },
            { points: [[54, 48], [68, 46], [80, 46]] },
            { points: [[52, 72], [64, 80], [82, 80]] }
          ]
        },
        {
          char: 'ち', romaji: 'chi', koRead: '치',
          hintText: "'치' 소리가 나는 글자야",
          strokes: [
            { points: [[24, 30], [52, 28], [76, 26]] },
            { points: [[44, 14], [38, 42], [34, 58], [50, 48], [68, 52], [76, 64], [68, 80], [44, 86]] }
          ]
        },
        {
          char: 'つ', romaji: 'tsu', koRead: '츠',
          hintText: "'츠' 소리가 나는 글자야",
          strokes: [
            { points: [[18, 46], [44, 34], [68, 36], [82, 50], [76, 70], [52, 82]] }
          ]
        },
        {
          char: 'て', romaji: 'te', koRead: '테',
          hintText: "'테' 소리가 나는 글자야",
          strokes: [
            { points: [[20, 28], [56, 24], [78, 24], [54, 42], [44, 62], [52, 78], [72, 84]] }
          ]
        },
        {
          char: 'と', romaji: 'to', koRead: '토',
          hintText: "'토' 소리가 나는 글자야",
          strokes: [
            { points: [[36, 16], [42, 34], [48, 48]] },
            { points: [[74, 34], [50, 48], [32, 64], [34, 78], [56, 84], [78, 82]] }
          ]
        }
      ]
    },
    {
      rowIndex: 4,
      rowId: 'na',
      rowName: '나행',
      label: 'な · に · ぬ · ね · の',
      title: '1부 히라가나 · 나행 (な~の)',
      items: [
        {
          char: 'な', romaji: 'na', koRead: '나',
          hintText: "'나' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[18, 30], [38, 28], [52, 26]] },
            { points: [[36, 14], [30, 42], [22, 64]] },
            { points: [[64, 30], [74, 36], [82, 42]] },
            { points: [[56, 46], [56, 72], [50, 84], [36, 82], [36, 70], [50, 68], [68, 76], [78, 82]] }
          ]
        },
        {
          char: 'に', romaji: 'ni', koRead: '니',
          hintText: "'니' 소리가 나는 글자야",
          strokes: [
            { points: [[24, 20], [20, 50], [24, 80], [32, 74]] },
            { points: [[46, 36], [64, 34], [78, 34]] },
            { points: [[44, 68], [58, 78], [80, 78]] }
          ]
        },
        {
          char: 'ぬ', romaji: 'nu', koRead: '누',
          hintText: "'누' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[28, 24], [32, 50], [42, 72]] },
            { points: [[56, 20], [44, 52], [28, 74], [18, 70], [22, 52], [44, 38], [68, 42], [80, 56], [74, 76], [62, 78], [62, 66], [76, 72], [84, 82]] }
          ]
        },
        {
          char: 'ね', romaji: 'ne', koRead: '네',
          hintText: "'네' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[30, 14], [30, 52], [30, 86]] },
            { points: [[16, 34], [38, 32], [22, 54], [46, 36], [68, 36], [78, 52], [74, 76], [60, 80], [58, 68], [72, 68], [84, 80]] }
          ]
        },
        {
          char: 'の', romaji: 'no', koRead: '노',
          hintText: "'노' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[52, 24], [44, 52], [32, 74], [20, 72], [20, 52], [36, 30], [60, 26], [78, 40], [80, 64], [62, 84]] }
          ]
        }
      ]
    },
    {
      rowIndex: 5,
      rowId: 'ha',
      rowName: '하행',
      label: 'は · ひ · ふ · へ · ほ',
      title: '1부 히라가나 · 하행 (は~ほ)',
      items: [
        {
          char: 'は', romaji: 'ha', koRead: '하',
          hintText: "'하' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[22, 20], [18, 52], [22, 82], [30, 74]] },
            { points: [[44, 34], [64, 32], [80, 30]] },
            { points: [[64, 16], [64, 62], [60, 82], [44, 82], [44, 68], [58, 68], [74, 76], [84, 82]] }
          ]
        },
        {
          char: 'ひ', romaji: 'hi', koRead: '히',
          hintText: "'히' 소리가 나는 글자야",
          strokes: [
            { points: [[18, 32], [36, 26], [24, 54], [28, 76], [48, 82], [66, 72], [72, 46], [72, 26], [78, 52], [86, 74]] }
          ]
        },
        {
          char: 'ふ', romaji: 'fu', koRead: '후',
          hintText: "'후' 소리가 나는 글자야",
          strokes: [
            { points: [[42, 16], [52, 22], [58, 28]] },
            { points: [[42, 40], [56, 48], [62, 64], [54, 80], [42, 76]] },
            { points: [[24, 56], [18, 68], [22, 78]] },
            { points: [[74, 54], [82, 64], [86, 74]] }
          ],
          variants: [
            {
              label: '3획 연결형',
              strokes: [
                { points: [[42, 16], [54, 24], [48, 42], [60, 56], [54, 80], [42, 76]] },
                { points: [[24, 56], [18, 68], [22, 78]] },
                { points: [[74, 54], [82, 64], [86, 74]] }
              ]
            }
          ]
        },
        {
          char: 'へ', romaji: 'he', koRead: '헤',
          hintText: "'헤' 소리가 나는 글자야",
          strokes: [
            { points: [[14, 58], [34, 34], [58, 54], [86, 74]] }
          ]
        },
        {
          char: 'ほ', romaji: 'ho', koRead: '호',
          hintText: "'호' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[20, 20], [18, 52], [22, 82], [28, 74]] },
            { points: [[42, 26], [62, 24], [78, 24]] },
            { points: [[42, 46], [62, 44], [78, 44]] },
            { points: [[62, 26], [62, 66], [58, 82], [42, 82], [42, 68], [56, 68], [74, 76], [84, 82]] }
          ]
        }
      ]
    },
    {
      rowIndex: 6,
      rowId: 'ma',
      rowName: '마행',
      label: 'ま · み · む · め · も',
      title: '1부 히라가나 · 마행 (ま~も)',
      items: [
        {
          char: 'ま', romaji: 'ma', koRead: '마',
          hintText: "'마' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[24, 30], [50, 28], [76, 26]] },
            { points: [[26, 50], [50, 48], [74, 46]] },
            { points: [[52, 14], [52, 66], [48, 82], [32, 82], [32, 68], [48, 68], [68, 76], [80, 82]] }
          ]
        },
        {
          char: 'み', romaji: 'mi', koRead: '미',
          hintText: "'미' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[28, 24], [50, 22], [40, 50], [28, 76], [18, 74], [20, 62], [38, 56], [64, 62], [84, 72]] },
            { points: [[74, 42], [70, 64], [58, 84]] }
          ]
        },
        {
          char: 'む', romaji: 'mu', koRead: '무',
          hintText: "'무' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[20, 32], [38, 30], [54, 28]] },
            { points: [[38, 16], [38, 54], [32, 68], [22, 64], [26, 52], [38, 54], [38, 76], [54, 84], [76, 80], [80, 62]] },
            { points: [[68, 28], [78, 36], [84, 42]] }
          ]
        },
        {
          char: 'め', romaji: 'me', koRead: '메',
          hintText: "'메' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[28, 24], [34, 52], [44, 72]] },
            { points: [[58, 20], [46, 52], [30, 76], [18, 72], [22, 52], [44, 38], [68, 40], [82, 56], [76, 76], [58, 86]] }
          ]
        },
        {
          char: 'も', romaji: 'mo', koRead: '모',
          hintText: "'모' 소리가 나는 글자야",
          strokes: [
            { points: [[46, 14], [40, 48], [38, 74], [52, 84], [70, 80], [78, 64]] },
            { points: [[24, 34], [48, 34], [68, 32]] },
            { points: [[22, 56], [46, 56], [66, 54]] }
          ]
        }
      ]
    },
    {
      rowIndex: 7,
      rowId: 'ya',
      rowName: '야행',
      label: 'や · ゆ · よ',
      title: '1부 히라가나 · 야행 (や~よ)',
      items: [
        {
          char: 'や', romaji: 'ya', koRead: '야',
          hintText: "'야' 소리가 나는 글자야",
          strokes: [
            { points: [[18, 52], [44, 36], [70, 34], [82, 46], [76, 62], [60, 68]] },
            { points: [[50, 18], [58, 26], [64, 32]] },
            { points: [[30, 22], [40, 52], [50, 84]] }
          ]
        },
        {
          char: 'ゆ', romaji: 'yu', koRead: '유',
          hintText: "'유' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[24, 24], [20, 54], [24, 76], [36, 48], [56, 36], [76, 42], [82, 60], [70, 76], [48, 78]] },
            { points: [[56, 18], [58, 52], [54, 74], [42, 86]] }
          ]
        },
        {
          char: 'よ', romaji: 'yo', koRead: '요',
          hintText: "'요' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[50, 34], [66, 32], [80, 30]] },
            { points: [[48, 16], [50, 58], [46, 82], [28, 82], [28, 66], [46, 66], [68, 74], [82, 82]] }
          ]
        }
      ]
    },
    {
      rowIndex: 8,
      rowId: 'ra',
      rowName: '라행',
      label: 'ら · り · る · れ · ろ',
      title: '1부 히라가나 · 라행 (ら~ろ)',
      items: [
        {
          char: 'ら', romaji: 'ra', koRead: '라',
          hintText: "'라' 소리가 나는 글자야",
          strokes: [
            { points: [[38, 16], [52, 22], [62, 28]] },
            { points: [[32, 34], [28, 60], [46, 48], [66, 50], [76, 64], [68, 80], [44, 86]] }
          ]
        },
        {
          char: 'り', romaji: 'ri', koRead: '리',
          hintText: "'리' 소리가 나는 글자야",
          strokes: [
            { points: [[32, 20], [28, 48], [32, 66], [40, 58]] },
            { points: [[66, 18], [68, 52], [62, 74], [48, 86]] }
          ],
          variants: [
            {
              label: '1획 연결형',
              strokes: [
                { points: [[32, 20], [28, 50], [34, 64], [52, 36], [68, 22], [68, 56], [58, 78], [46, 86]] }
              ]
            }
          ]
        },
        {
          char: 'る', romaji: 'ru', koRead: '루',
          hintText: "'루' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[28, 22], [64, 20], [44, 38], [26, 56], [48, 46], [70, 50], [78, 66], [68, 82], [48, 84], [44, 74], [56, 72], [64, 80]] }
          ]
        },
        {
          char: 'れ', romaji: 're', koRead: '레',
          hintText: "'레' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[32, 14], [32, 52], [32, 86]] },
            { points: [[16, 36], [40, 32], [20, 58], [48, 38], [68, 38], [72, 60], [72, 78], [84, 76]] }
          ]
        },
        {
          char: 'ろ', romaji: 'ro', koRead: '로',
          hintText: "'로' 소리가 나는 글자야",
          strokes: [
            { points: [[28, 22], [64, 20], [44, 38], [26, 56], [48, 46], [72, 52], [78, 68], [64, 82], [42, 86]] }
          ]
        }
      ]
    },
    {
      rowIndex: 9,
      rowId: 'wa',
      rowName: '와행·응',
      label: 'わ · を · ん',
      title: '1부 히라가나 · 와행·응 (わ~ん)',
      items: [
        {
          char: 'わ', romaji: 'wa', koRead: '와',
          hintText: "'와' 소리가 나는 글자야",
          loopFriendly: true,
          strokes: [
            { points: [[32, 14], [32, 52], [32, 86]] },
            { points: [[16, 36], [40, 32], [20, 58], [48, 38], [70, 40], [80, 56], [74, 76], [54, 84]] }
          ]
        },
        {
          char: 'を', romaji: 'wo', koRead: '오(조사)',
          hintText: "조사 '오' 소리가 나는 글자야",
          strokes: [
            { points: [[22, 28], [48, 26], [72, 24]] },
            { points: [[46, 14], [38, 36], [30, 50], [46, 44], [54, 54], [54, 68]] },
            { points: [[76, 46], [48, 56], [32, 70], [40, 82], [62, 84], [78, 82]] }
          ]
        },
        {
          char: 'ん', romaji: 'n', koRead: '응',
          hintText: "'응' 소리가 나는 글자야",
          strokes: [
            { points: [[48, 16], [34, 48], [20, 80], [38, 56], [52, 54], [56, 74], [68, 82], [82, 72]] }
          ]
        }
      ]
    }
  ];

  // =========================================================
  // 2부: 가타카나 청음 46자 (50음도 10줄 순서)
  // =========================================================
  var KATAKANA_ROW_DEFS = [
    {
      rowIndex: 0,
      rowId: 'a',
      rowName: '아행',
      label: 'ア · イ · ウ · エ · オ',
      title: '2부 가타카나 · 아행 (ア~オ)',
      items: [
        {
          char: 'ア', romaji: 'a', koRead: '아',
          hintText: "'아' 소리가 나는 가타카나야",
          strokes: [
            { points: [[18, 24], [54, 24], [82, 24], [68, 40], [54, 52]] },
            { points: [[48, 38], [46, 62], [32, 84]] }
          ]
        },
        {
          char: 'イ', romaji: 'i', koRead: '이',
          hintText: "'이' 소리가 나는 가타카나야",
          strokes: [
            { points: [[72, 16], [48, 38], [22, 58]] },
            { points: [[52, 38], [52, 64], [52, 86]] }
          ]
        },
        {
          char: 'ウ', romaji: 'u', koRead: '우',
          hintText: "'우' 소리가 나는 가타카나야",
          strokes: [
            { points: [[50, 14], [50, 26], [50, 32]] },
            { points: [[24, 30], [24, 46], [24, 56]] },
            { points: [[24, 34], [54, 34], [78, 34], [68, 62], [44, 86]] }
          ]
        },
        {
          char: 'エ', romaji: 'e', koRead: '에',
          hintText: "'에' 소리가 나는 가타카나야",
          strokes: [
            { points: [[24, 26], [50, 26], [76, 26]] },
            { points: [[50, 26], [50, 52], [50, 76]] },
            { points: [[16, 76], [50, 76], [84, 76]] }
          ]
        },
        {
          char: 'オ', romaji: 'o', koRead: '오',
          hintText: "'오' 소리가 나는 가타카나야",
          strokes: [
            { points: [[18, 36], [50, 36], [82, 36]] },
            { points: [[58, 16], [58, 52], [58, 84], [46, 78]] },
            { points: [[56, 38], [38, 56], [20, 74]] }
          ]
        }
      ]
    },
    {
      rowIndex: 1,
      rowId: 'ka',
      rowName: '카행',
      label: 'カ · キ · ク · ケ · コ',
      title: '2부 가타카나 · 카행 (カ~コ)',
      items: [
        {
          char: 'カ', romaji: 'ka', koRead: '카',
          hintText: "'카' 소리가 나는 가타카나야",
          strokes: [
            { points: [[20, 36], [52, 36], [76, 36], [72, 64], [64, 82], [52, 76]] },
            { points: [[48, 16], [42, 48], [26, 82]] }
          ]
        },
        {
          char: 'キ', romaji: 'ki', koRead: '키',
          hintText: "'키' 소리가 나는 가타카나야",
          strokes: [
            { points: [[22, 34], [50, 30], [76, 26]] },
            { points: [[16, 58], [50, 54], [84, 50]] },
            { points: [[46, 14], [52, 50], [58, 86]] }
          ]
        },
        {
          char: 'ク', romaji: 'ku', koRead: '쿠',
          hintText: "'쿠' 소리가 나는 가타카나야",
          strokes: [
            { points: [[44, 16], [34, 34], [22, 50]] },
            { points: [[38, 30], [60, 30], [76, 30], [62, 60], [34, 86]] }
          ]
        },
        {
          char: 'ケ', romaji: 'ke', koRead: '케',
          hintText: "'케' 소리가 나는 가타카나야",
          strokes: [
            { points: [[38, 16], [28, 36], [18, 54]] },
            { points: [[32, 36], [58, 36], [84, 36]] },
            { points: [[58, 36], [54, 62], [38, 86]] }
          ]
        },
        {
          char: 'コ', romaji: 'ko', koRead: '코',
          hintText: "'코' 소리가 나는 가타카나야",
          strokes: [
            { points: [[22, 26], [52, 26], [78, 26], [78, 52], [78, 76]] },
            { points: [[22, 76], [50, 76], [78, 76]] }
          ]
        }
      ]
    },
    {
      rowIndex: 2,
      rowId: 'sa',
      rowName: '사행',
      label: 'サ · シ · ス · セ · ソ',
      title: '2부 가타카나 · 사행 (サ~ソ)',
      items: [
        {
          char: 'サ', romaji: 'sa', koRead: '사',
          hintText: "'사' 소리가 나는 가타카나야",
          strokes: [
            { points: [[16, 38], [50, 38], [84, 38]] },
            { points: [[34, 18], [34, 38], [34, 58]] },
            { points: [[64, 16], [64, 48], [58, 72], [44, 86]] }
          ]
        },
        {
          char: 'シ', romaji: 'shi', koRead: '시',
          hintText: "'시' 소리가 나는 가타카나야",
          directionRule: {
            kind: 'shi',
            twin: 'ツ',
            sweepIndex: 2,
            expectedSweep: 'up_right',
            dotLayout: 'vertical',
            wrongTwinMsg: '어이구, 그건 위에서 내려 긋는 ‘츠(ツ)’ 모양이야! ‘시(シ)’는 점을 위아래로 찍고 아래에서 위로 올려 그어야 해.',
            reverseSweepMsg: '모양은 비슷한데, ‘시(シ)’는 마지막 획을 아래에서 오른쪽 위로 치켜올려 그어야 해! 화살표 방향을 봐봐.'
          },
          strokes: [
            { points: [[24, 22], [32, 28], [40, 34]] },
            { points: [[18, 46], [26, 52], [36, 58]] },
            { points: [[26, 82], [56, 66], [84, 34]] }
          ]
        },
        {
          char: 'ス', romaji: 'su', koRead: '스',
          hintText: "'스' 소리가 나는 가타카나야",
          strokes: [
            { points: [[22, 26], [50, 26], [76, 26], [56, 56], [22, 84]] },
            { points: [[54, 56], [68, 70], [82, 84]] }
          ]
        },
        {
          char: 'セ', romaji: 'se', koRead: '세',
          hintText: "'세' 소리가 나는 가타카나야",
          strokes: [
            { points: [[16, 44], [52, 36], [82, 32], [70, 48], [58, 60]] },
            { points: [[38, 16], [38, 52], [40, 76], [56, 82], [80, 80]] }
          ]
        },
        {
          char: 'ソ', romaji: 'so', koRead: '소',
          hintText: "'소' 소리가 나는 가타카나야",
          directionRule: {
            kind: 'so',
            twin: 'ン',
            sweepIndex: 1,
            expectedSweep: 'down_left',
            dotLayout: 'single_steep',
            wrongTwinMsg: '어이구, 아래에서 올려 그으면 ‘응(ン)’이 돼! ‘소(ソ)’는 위에서 아래로 쭉 내려 그어보자.',
            reverseSweepMsg: '아깝다! ‘소(ソ)’는 마지막 긴 획을 오른쪽 위에서 왼쪽 아래로 내려 그어야 해. 화살표 방향을 봐봐.'
          },
          strokes: [
            { points: [[24, 22], [30, 32], [36, 42]] },
            { points: [[78, 22], [62, 56], [30, 84]] }
          ]
        }
      ]
    },
    {
      rowIndex: 3,
      rowId: 'ta',
      rowName: '타행',
      label: 'タ · チ · ツ · テ · ト',
      title: '2부 가타카나 · 타행 (タ~ト)',
      items: [
        {
          char: 'タ', romaji: 'ta', koRead: '타',
          hintText: "'타' 소리가 나는 가타카나야",
          strokes: [
            { points: [[44, 16], [34, 34], [22, 50]] },
            { points: [[38, 28], [60, 28], [76, 28], [60, 58], [30, 86]] },
            { points: [[38, 46], [50, 54], [60, 62]] }
          ]
        },
        {
          char: 'チ', romaji: 'chi', koRead: '치',
          hintText: "'치' 소리가 나는 가타카나야",
          strokes: [
            { points: [[72, 18], [48, 24], [24, 28]] },
            { points: [[16, 50], [50, 50], [84, 50]] },
            { points: [[52, 24], [52, 54], [44, 74], [30, 86]] }
          ]
        },
        {
          char: 'ツ', romaji: 'tsu', koRead: '츠',
          hintText: "'츠' 소리가 나는 가타카나야",
          directionRule: {
            kind: 'tsu',
            twin: 'シ',
            sweepIndex: 2,
            expectedSweep: 'down_left',
            dotLayout: 'horizontal',
            wrongTwinMsg: '어이구, 그건 아래에서 올려 긋는 ‘시(シ)’ 모양이야! ‘츠(ツ)’는 점을 양옆으로 찍고 위에서 아래로 내려 그어야 해.',
            reverseSweepMsg: '아깝다! ‘츠(ツ)’는 마지막 획을 오른쪽 위에서 왼쪽 아래로 내려 그어야 해. 화살표 방향을 봐봐.'
          },
          strokes: [
            { points: [[22, 22], [26, 32], [30, 42]] },
            { points: [[46, 18], [50, 28], [54, 38]] },
            { points: [[80, 24], [64, 58], [30, 84]] }
          ]
        },
        {
          char: 'テ', romaji: 'te', koRead: '테',
          hintText: "'테' 소리가 나는 가타카나야",
          strokes: [
            { points: [[24, 24], [50, 24], [76, 24]] },
            { points: [[16, 46], [50, 46], [84, 46]] },
            { points: [[52, 46], [50, 68], [36, 86]] }
          ]
        },
        {
          char: 'ト', romaji: 'to', koRead: '토',
          hintText: "'토' 소리가 나는 가타카나야",
          strokes: [
            { points: [[38, 14], [38, 50], [38, 86]] },
            { points: [[38, 44], [58, 54], [76, 64]] }
          ]
        }
      ]
    },
    {
      rowIndex: 4,
      rowId: 'na',
      rowName: '나행',
      label: 'ナ · ニ · ヌ · ネ · ノ',
      title: '2부 가타카나 · 나행 (ナ~ノ)',
      items: [
        {
          char: 'ナ', romaji: 'na', koRead: '나',
          hintText: "'나' 소리가 나는 가타카나야",
          strokes: [
            { points: [[16, 38], [50, 38], [84, 38]] },
            { points: [[52, 14], [50, 50], [42, 72], [28, 86]] }
          ]
        },
        {
          char: 'ニ', romaji: 'ni', koRead: '니',
          hintText: "'니' 소리가 나는 가타카나야",
          strokes: [
            { points: [[24, 32], [50, 32], [76, 32]] },
            { points: [[14, 72], [50, 72], [86, 72]] }
          ]
        },
        {
          char: 'ヌ', romaji: 'nu', koRead: '누',
          hintText: "'누' 소리가 나는 가타카나야",
          strokes: [
            { points: [[22, 26], [50, 26], [76, 26], [56, 56], [24, 84]] },
            { points: [[34, 46], [56, 62], [78, 78]] }
          ]
        },
        {
          char: 'ネ', romaji: 'ne', koRead: '네',
          hintText: "'네' 소리가 나는 가타카나야",
          strokes: [
            { points: [[44, 14], [50, 20], [56, 26]] },
            { points: [[22, 34], [50, 34], [74, 34], [50, 52], [20, 70]] },
            { points: [[50, 52], [50, 70], [50, 86]] },
            { points: [[56, 54], [70, 62], [84, 72]] }
          ]
        },
        {
          char: 'ノ', romaji: 'no', koRead: '노',
          hintText: "'노' 소리가 나는 가타카나야",
          strokes: [
            { points: [[72, 18], [56, 52], [28, 84]] }
          ]
        }
      ]
    },
    {
      rowIndex: 5,
      rowId: 'ha',
      rowName: '하행',
      label: 'ハ · ヒ · フ · ヘ · ホ',
      title: '2부 가타카나 · 하행 (ハ~ホ)',
      items: [
        {
          char: 'ハ', romaji: 'ha', koRead: '하',
          hintText: "'하' 소리가 나는 가타카나야",
          strokes: [
            { points: [[38, 24], [28, 52], [16, 78]] },
            { points: [[62, 24], [72, 52], [84, 78]] }
          ]
        },
        {
          char: 'ヒ', romaji: 'hi', koRead: '히',
          hintText: "'히' 소리가 나는 가타카나야",
          strokes: [
            { points: [[32, 46], [56, 40], [78, 34]] },
            { points: [[30, 18], [30, 56], [34, 78], [56, 82], [82, 80]] }
          ]
        },
        {
          char: 'フ', romaji: 'fu', koRead: '후',
          hintText: "'후' 소리가 나는 가타카나야",
          strokes: [
            { points: [[20, 26], [50, 26], [78, 26], [64, 58], [32, 84]] }
          ]
        },
        {
          char: 'ヘ', romaji: 'he', koRead: '헤',
          hintText: "'헤' 소리가 나는 가타카나야",
          strokes: [
            { points: [[14, 58], [36, 32], [60, 54], [86, 74]] }
          ]
        },
        {
          char: 'ホ', romaji: 'ho', koRead: '호',
          hintText: "'호' 소리가 나는 가타카나야",
          strokes: [
            { points: [[18, 36], [50, 36], [82, 36]] },
            { points: [[50, 14], [50, 52], [50, 86]] },
            { points: [[34, 52], [26, 66], [18, 78]] },
            { points: [[66, 52], [74, 66], [82, 78]] }
          ]
        }
      ]
    },
    {
      rowIndex: 6,
      rowId: 'ma',
      rowName: '마행',
      label: 'マ · ミ · ム · メ · モ',
      title: '2부 가타카나 · 마행 (マ~モ)',
      items: [
        {
          char: 'マ', romaji: 'ma', koRead: '마',
          hintText: "'마' 소리가 나는 가타카나야",
          strokes: [
            { points: [[18, 28], [52, 28], [82, 28], [66, 48], [50, 64]] },
            { points: [[40, 56], [54, 70], [66, 82]] }
          ]
        },
        {
          char: 'ミ', romaji: 'mi', koRead: '미',
          hintText: "'미' 소리가 나는 가타카나야",
          strokes: [
            { points: [[28, 22], [50, 26], [70, 32]] },
            { points: [[26, 46], [48, 50], [68, 56]] },
            { points: [[22, 70], [48, 76], [76, 84]] }
          ]
        },
        {
          char: 'ム', romaji: 'mu', koRead: '무',
          hintText: "'무' 소리가 나는 가타카나야",
          strokes: [
            { points: [[50, 18], [34, 48], [20, 76], [48, 74], [74, 70]] },
            { points: [[64, 54], [74, 68], [84, 82]] }
          ]
        },
        {
          char: 'メ', romaji: 'me', koRead: '메',
          hintText: "'메' 소리가 나는 가타카나야",
          strokes: [
            { points: [[68, 16], [50, 52], [24, 84]] },
            { points: [[34, 38], [54, 54], [76, 72]] }
          ]
        },
        {
          char: 'モ', romaji: 'mo', koRead: '모',
          hintText: "'모' 소리가 나는 가타카나야",
          strokes: [
            { points: [[24, 26], [50, 26], [76, 26]] },
            { points: [[16, 52], [50, 52], [84, 52]] },
            { points: [[46, 26], [46, 58], [48, 78], [62, 82], [82, 80]] }
          ]
        }
      ]
    },
    {
      rowIndex: 7,
      rowId: 'ya',
      rowName: '야행',
      label: 'ヤ · ユ · ヨ',
      title: '2부 가타카나 · 야행 (ヤ~ヨ)',
      items: [
        {
          char: 'ヤ', romaji: 'ya', koRead: '야',
          hintText: "'야' 소리가 나는 가타카나야",
          strokes: [
            { points: [[16, 46], [50, 38], [82, 32], [70, 48], [58, 60]] },
            { points: [[36, 16], [46, 52], [56, 86]] }
          ]
        },
        {
          char: 'ユ', romaji: 'yu', koRead: '유',
          hintText: "'유' 소리가 나는 가타카나야",
          strokes: [
            { points: [[26, 30], [50, 30], [72, 30], [68, 56], [64, 76]] },
            { points: [[14, 76], [50, 76], [86, 76]] }
          ]
        },
        {
          char: 'ヨ', romaji: 'yo', koRead: '요',
          hintText: "'요' 소리가 나는 가타카나야",
          strokes: [
            { points: [[24, 24], [52, 24], [76, 24], [76, 52], [76, 78]] },
            { points: [[26, 50], [50, 50], [74, 50]] },
            { points: [[22, 78], [50, 78], [76, 78]] }
          ]
        }
      ]
    },
    {
      rowIndex: 8,
      rowId: 'ra',
      rowName: '라행',
      label: 'ラ · リ · ル · レ · ロ',
      title: '2부 가타카나 · 라행 (ラ~ロ)',
      items: [
        {
          char: 'ラ', romaji: 'ra', koRead: '라',
          hintText: "'라' 소리가 나는 가타카나야",
          strokes: [
            { points: [[28, 22], [50, 22], [72, 22]] },
            { points: [[20, 44], [50, 44], [78, 44], [64, 68], [34, 86]] }
          ]
        },
        {
          char: 'リ', romaji: 'ri', koRead: '리',
          hintText: "'리' 소리가 나는 가타카나야",
          strokes: [
            { points: [[32, 20], [32, 40], [32, 58]] },
            { points: [[68, 18], [68, 50], [60, 72], [42, 86]] }
          ]
        },
        {
          char: 'ル', romaji: 'ru', koRead: '루',
          hintText: "'루' 소리가 나는 가타카나야",
          strokes: [
            { points: [[34, 22], [32, 56], [18, 82]] },
            { points: [[58, 18], [58, 54], [58, 80], [72, 70], [86, 54]] }
          ]
        },
        {
          char: 'レ', romaji: 're', koRead: '레',
          hintText: "'레' 소리가 나는 가타카나야",
          strokes: [
            { points: [[32, 18], [32, 54], [32, 82], [56, 70], [82, 48]] }
          ]
        },
        {
          char: 'ロ', romaji: 'ro', koRead: '로',
          hintText: "'로' 소리가 나는 가타카나야",
          strokes: [
            { points: [[22, 24], [22, 52], [22, 78]] },
            { points: [[22, 24], [52, 24], [78, 24], [78, 52], [78, 78]] },
            { points: [[22, 78], [50, 78], [78, 78]] }
          ]
        }
      ]
    },
    {
      rowIndex: 9,
      rowId: 'wa',
      rowName: '와행·응',
      label: 'ワ · ヲ · ン',
      title: '2부 가타카나 · 와행·응 (ワ~ン)',
      items: [
        {
          char: 'ワ', romaji: 'wa', koRead: '와',
          hintText: "'와' 소리가 나는 가타카나야",
          strokes: [
            { points: [[24, 24], [24, 42], [24, 54]] },
            { points: [[24, 26], [52, 26], [78, 26], [66, 58], [38, 86]] }
          ]
        },
        {
          char: 'ヲ', romaji: 'wo', koRead: '오(조사)',
          hintText: "조사 '오' 소리가 나는 가타카나야",
          strokes: [
            { points: [[22, 24], [52, 24], [78, 24]] },
            { points: [[26, 48], [48, 48], [68, 48]] },
            { points: [[78, 24], [64, 58], [34, 86]] }
          ],
          variants: [
            {
              label: '2획 손글씨형',
              strokes: [
                { points: [[22, 24], [52, 24], [78, 24], [64, 58], [34, 86]] },
                { points: [[26, 48], [48, 48], [68, 48]] }
              ]
            }
          ]
        },
        {
          char: 'ン', romaji: 'n', koRead: '응',
          hintText: "'응' 소리가 나는 가타카나야",
          directionRule: {
            kind: 'n',
            twin: 'ソ',
            sweepIndex: 1,
            expectedSweep: 'up_right',
            dotLayout: 'single_flat',
            wrongTwinMsg: '어이구, 위에서 내려 그으면 ‘소(ソ)’가 돼! ‘응(ン)’은 아래에서 오른쪽 위로 치켜올려 그어야 해.',
            reverseSweepMsg: '모양은 비슷한데, ‘응(ン)’은 마지막 긴 획을 아래에서 오른쪽 위로 올려 그어야 해! 화살표 방향을 봐봐.'
          },
          strokes: [
            { points: [[22, 26], [30, 32], [38, 38]] },
            { points: [[26, 80], [56, 64], [84, 32]] }
          ]
        }
      ]
    }
  ];

  function hydrateRows(rowDefs, script) {
    return rowDefs.map(function (row) {
      var hydratedItems = row.items.map(function (item) {
        return {
          char: item.char,
          script: script,
          rowIndex: row.rowIndex,
          rowId: row.rowId,
          rowName: row.rowName,
          romaji: item.romaji,
          koRead: item.koRead,
          hintText: item.hintText,
          speech: item.char,
          loopFriendly: !!item.loopFriendly,
          directionRule: item.directionRule || null,
          strokes: item.strokes,
          variants: item.variants || []
        };
      });
      return {
        script: script,
        rowIndex: row.rowIndex,
        rowId: row.rowId,
        rowName: row.rowName,
        label: row.label,
        title: row.title,
        items: hydratedItems
      };
    });
  }

  var HIRAGANA_ROWS = hydrateRows(HIRAGANA_ROW_DEFS, 'hiragana');
  var KATAKANA_ROWS = hydrateRows(KATAKANA_ROW_DEFS, 'katakana');

  var HIRAGANA = [];
  HIRAGANA_ROWS.forEach(function (r) { HIRAGANA = HIRAGANA.concat(r.items); });

  var KATAKANA = [];
  KATAKANA_ROWS.forEach(function (r) { KATAKANA = KATAKANA.concat(r.items); });

  var ALL_KANA = HIRAGANA.concat(KATAKANA);

  var CHAR_MAP = {};
  ALL_KANA.forEach(function (item) {
    CHAR_MAP[item.char] = item;
  });

  // 50음도 표 렌더용 5열 매핑 (あ단, い단, う단, え단, お단)
  var GOJUON_SLOTS = [
    [0, 1, 2, 3, 4],       // 아행
    [0, 1, 2, 3, 4],       // 카행
    [0, 1, 2, 3, 4],       // 사행
    [0, 1, 2, 3, 4],       // 타행
    [0, 1, 2, 3, 4],       // 나행
    [0, 1, 2, 3, 4],       // 하행
    [0, 1, 2, 3, 4],       // 마행
    [0, null, 1, null, 2], // 야행: や, -, ゆ, -, よ
    [0, 1, 2, 3, 4],       // 라행
    [0, null, 2, null, 1]  // 와행+응: わ, -, ん, -, を (또는 わ, を, ん)
  ];

  function getRows(script) {
    return script === 'katakana' ? KATAKANA_ROWS : HIRAGANA_ROWS;
  }

  function getRow(script, rowIndex) {
    var rows = getRows(script);
    var safe = Math.max(0, Math.min(rows.length - 1, Number(rowIndex) || 0));
    return rows[safe];
  }

  function getAllByScript(script) {
    return script === 'katakana' ? KATAKANA : HIRAGANA;
  }

  function getCharItem(ch) {
    return CHAR_MAP[ch] || null;
  }

  function pickRandom(list) {
    if (!list || list.length === 0) return '';
    return list[Math.floor(Math.random() * list.length)];
  }

  // 10문제 묶음 종합 시험 생성 (10개 행에서 골고루 1글자씩 추출 후 셔플)
  function getExamItems(script, count) {
    var n = count || 10;
    var rows = getRows(script);
    var picked = [];
    rows.forEach(function (row) {
      var idx = Math.floor(Math.random() * row.items.length);
      picked.push(row.items[idx]);
    });
    // Fisher-Yates shuffle
    for (var i = picked.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = picked[i];
      picked[i] = picked[j];
      picked[j] = tmp;
    }
    return picked.slice(0, n);
  }

  var KanaData = {
    MOM_VOICES: MOM_VOICES,
    HIRAGANA_ROWS: HIRAGANA_ROWS,
    KATAKANA_ROWS: KATAKANA_ROWS,
    HIRAGANA: HIRAGANA,
    KATAKANA: KATAKANA,
    ALL_KANA: ALL_KANA,
    GOJUON_SLOTS: GOJUON_SLOTS,
    getRows: getRows,
    getRow: getRow,
    getAllByScript: getAllByScript,
    getCharItem: getCharItem,
    getExamItems: getExamItems,
    pickRandom: pickRandom
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KanaData;
  } else {
    root.KanaData = KanaData;
  }
})(typeof window !== 'undefined' ? window : globalThis);
