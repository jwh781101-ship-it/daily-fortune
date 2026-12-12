/* 오늘의 포춘쿠키 — 오늘의 추천 음악 데이터
   운세 지수(1~5점)에 따라 4가지 분위기로 나눠서 K-POP 1곡 + POP 1곡을 골라요.
   id: 유튜브 영상 ID(없으면 유튜브 검색으로 연결) */
window.MUSIC = { "up": { "k": [ 
  { "t": "Dynamite", "a": "BTS", "id": "gdZLi9oWNZg" }, 
  { "t": "Hype Boy", "a": "NewJeans", "id": "9wUKhEgnllc" }, 
  { "t": "Super Shy", "a": "NewJeans", "id": "ArmDp-zijuc" }, 
  { "t": "LOVE DIVE", "a": "IVE", "id": "Y8JFxS1HlDo" }, 
  { "t": "I AM", "a": "IVE", "id": "6ZUIwj3FgUY" }, 
  { "t": "Feel Special", "a": "TWICE", "id": "3ymwOvzhwHs" }, 
  { "t": "Cheer Up", "a": "TWICE", "id": "c7rCyll5AeY" }, 
  { "t": "Gee", "a": "소녀시대", "id": "U7mPqycQ0tQ" }, 
  { "t": "Next Level", "a": "aespa", "id": "4TWR90KJl84" }, 
  { "t": "Kill This Love", "a": "BLACKPINK", "id": "2S24-y0Ij3Y" } ], "p": [ 
  { "t": "Happy", "a": "Pharrell Williams", "id": "ZbZSe6N_BXs" }, 
  { "t": "Can't Stop the Feeling!", "a": "Justin Timberlake", "id": "ru0K8uYEZWw" }, 
  { "t": "Uptown Funk", "a": "Mark Ronson ft. Bruno Mars", "id": "OPf0YbXqDm0" }, 
  { "t": "Shake It Off", "a": "Taylor Swift", "id": "nfWlot6h_JM" }, 
  { "t": "Good as Hell", "a": "Lizzo", "id": "SmbmeOgWsqE" }, 
  { "t": "Levitating", "a": "Dua Lipa", "id": "TUVcZfQe-Kw" }, 
  { "t": "Good Time", "a": "Owl City & Carly Rae Jepsen", "id": "H7HmzwI67ec" }, 
  { "t": "Walking on Sunshine", "a": "Katrina and the Waves", "id": "iPUmE-tne5U" } ] }, "bright": { "k": [ 
  { "t": "Butter", "a": "BTS", "id": "WMweEpGlu_U" }, 
  { "t": "Ditto", "a": "NewJeans", "id": "pSUydWEqKwE" }, 
  { "t": "ETA", "a": "NewJeans", "id": "jOTfBlKSQYY" }, 
  { "t": "Spicy", "a": "aespa", "id": "Os_heh8vPfs" }, 
  { "t": "Candy", "a": "NCT DREAM", "id": "zuoSn3ObMz4" }, 
  { "t": "Celebrity", "a": "IU", "id": "0-q1KafFCLU" }, 
  { "t": "Palette", "a": "IU", "id": "d9IxdwEFk1c" }, 
  { "t": "Permission to Dance", "a": "BTS", "id": "CuklIb9d3fI" } ], "p": [ 
  { "t": "Sunflower", "a": "Post Malone & Swae Lee", "id": "3E78T8h5EhA" }, 
  { "t": "As It Was", "a": "Harry Styles", "id": "H5v3kku4y6Q" }, 
  { "t": "Watermelon Sugar", "a": "Harry Styles", "id": "E07s5ZYygMg" }, 
  { "t": "Treasure", "a": "Bruno Mars", "id": "nPvuNsRccVw" }, 
  { "t": "Count on Me", "a": "Bruno Mars", "id": null }, 
  { "t": "Sugar", "a": "Maroon 5", "id": "09R8_2nJtjg" }, 
  { "t": "Blinding Lights", "a": "The Weeknd", "id": "4NRXx6U8ABQ" }, 
  { "t": "Dance Monkey", "a": "Tones and I", "id": "q0hyYWKXF0Q" } ] }, "calm": { "k": [ 
  { "t": "봄날", "a": "BTS", "id": "xEeFrLSkMm8" }, 
  { "t": "밤편지", "a": "아이유", "id": "BzYnNdJhZQw" }, 
  { "t": "Love wins all", "a": "IU", "id": "JleoAppaxi0" }, 
  { "t": "Blueming", "a": "IU", "id": "D1PvIWdJ8xo" }, 
  { "t": "모든 날, 모든 순간", "a": "폴킴", "id": null }, 
  { "t": "비도 오고 그래서", "a": "헤이즈", "id": "afxLaQiLu-o" }, 
  { "t": "사건의 지평선", "a": "윤하", "id": "BBdC1rl5sKY" }, 
  { "t": "사랑은 은하수 다방에서", "a": "10cm", "id": "f06dSoQPX2U" } ], "p": [ 
  { "t": "Perfect", "a": "Ed Sheeran", "id": "2Vv-BfVoq4g" }, 
  { "t": "Photograph", "a": "Ed Sheeran", "id": "nSDgHBxUbVQ" }, 
  { "t": "Banana Pancakes", "a": "Jack Johnson", "id": "YdgoG8hTMUw" }, 
  { "t": "Better Together", "a": "Jack Johnson", "id": "fqxNYjDFJUk" }, 
  { "t": "Yellow", "a": "Coldplay", "id": "yKNxeF4KMsY" }, 
  { "t": "Riptide", "a": "Vance Joy", "id": "uJ_1HMAGb4k" }, 
  { "t": "Put Your Records On", "a": "Corinne Bailey Rae", "id": "rjOhZZyn30k" }, 
  { "t": "Sunday Morning", "a": "Maroon 5", "id": "S2Cti12XBw4" } ] }, "comfort": { "k": [ 
  { "t": "수고했어, 오늘도", "a": "옥상달빛", "id": "U3e4AOd-DzE" }, 
  { "t": "괜찮아도 괜찮아", "a": "도경수", "id": "j2aQ_NqeTNw" }, 
  { "t": "오늘도 빛나는 너에게", "a": "마크툽", "id": "kNYA3H1jSSs" }, 
  { "t": "Love Poem", "a": "IU", "id": "kcx0a2OAhN0" }, 
  { "t": "Answer: Love Myself", "a": "BTS", "id": null }, 
  { "t": "Magic Shop", "a": "BTS", "id": "38k5zr1e0HI" }, 
  { "t": "그대라는 시", "a": "태연", "id": null }, 
  { "t": "Spring Day", "a": "BTS", "id": "xEeFrLSkMm8" } ], "p": [ 
  { "t": "Fix You", "a": "Coldplay", "id": "k4V3Mo61fJM" }, 
  { "t": "Lean on Me", "a": "Bill Withers", "id": "fOZ-MySzAac" }, 
  { "t": "Three Little Birds", "a": "Bob Marley", "id": "HNBCVM4KbUM" }, 
  { "t": "Don't Worry Be Happy", "a": "Bobby McFerrin", "id": "d-diB65scQU" }, 
  { "t": "Here Comes the Sun", "a": "The Beatles", "id": "KQetemT1sWc" }, 
  { "t": "Stronger", "a": "Kelly Clarkson", "id": "Xn676-fLq7I" }, 
  { "t": "Rise Up", "a": "Andra Day", "id": "lwgr_IMeEgA" }, 
  { "t": "Unwritten", "a": "Natasha Bedingfield", "id": "b7k0a5hYnSI" } ] }
};
window.MUSIC_MOOD = {
  up: { icon: "🚀", name: "에너지 만렙", why: "운이 활짝 열린 날이라 기분을 더 끌어올려 줄 신나는 노래로 골랐어요." },
  bright: { icon: "☀️", name: "산뜻하고 경쾌", why: "좋은 흐름이 이어지는 날이라 가볍게 발걸음을 맞춰 줄 밝은 노래로 골랐어요." },
  calm: { icon: "🍃", name: "차분하고 편안", why: "천천히 가도 좋은 날이라 마음을 가라앉혀 주는 잔잔한 노래로 골랐어요." },
  comfort: { icon: "🫶", name: "토닥토닥 위로", why: "조금 조심스러운 날이라 마음을 다독여 줄 따뜻한 노래로 골랐어요." }
};
