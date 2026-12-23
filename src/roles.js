// The three roles with their weapons, looks, missions and lines.
// kind decides how a weapon works (see attack() in main.js). wait: seconds between shots.
// r/power: damage to buildings; fling: speed given to people and cars; big: one of the two super weapons.
export const roles=[
  {id:'student',name:'대학생',icon:'🎓',text:'시험은 망했고 체력은 남았다. 발로 뛰며 때려 부수는 근접파.',special:'코끼리 돌진',
    caught:'경비 아저씨에게 잡혔어요 · 학생증 압수',
    look:{top:0x121214,sleeve:0xf6f4ee,pants:0x23242a,hair:0x1d1715,skin:0xffd9b8,bag:0x23242a},wear:{jacket:true,nobag:true},
    weapons:[
      {id:'bat',kind:'melee',name:'야구배트',icon:'🏏',text:'과 대항전 4번 타자. 학생도 자동차도 홈런.',wait:.2,reach:3.6,r:1.9,power:.9,fling:27},
      {id:'hammer',kind:'melee',name:'대형 망치',icon:'🔨',text:'등록금으로 지은 벽, 한 방에 하나씩.',wait:.25,reach:4.2,r:3.3,power:2.6,fling:19},
      {id:'ice',kind:'shot',name:'얼죽아 기관총',icon:'🧊',text:'한겨울에도 아이스 아메리카노. 얼음을 난사합니다.',wait:.07,speed:88,r:2.7,power:1.4,fling:15,tint:0x9fe4ff},
      {id:'zip',kind:'lob',name:'과제.zip',icon:'🗂️',text:'밤 11시 59분 제출. 튕기다가 마감과 함께 폭발.',wait:.17,fuse:1.6,r:8,power:3.8,fling:25},
      {id:'rider',kind:'bounce',name:'무임승차 조원',icon:'🛋️',text:'팀플에서 아무것도 안 한 조원을 던집니다. 세 번 튕기며 세 번 폭발.',wait:.32,r:6.2,power:3.4,fling:26},
      {id:'click',kind:'swarm',name:'수강신청 광클',icon:'🖱️',big:true,text:'커서 14개가 목표로 몰려가 0.1초 만에 마감시킵니다.',wait:.55,count:14,spread:9,r:6.6,power:5,fling:26,tint:0x3f8cff},
      {id:'end',kind:'nova',name:'종강 선언',icon:'🎉',big:true,text:'외치는 순간 사방 40m의 수업이 전부 끝납니다. 건물도요.',wait:3.2,r:40,power:9,fling:34,tint:0xffd34d}
    ]},
  {id:'grad',name:'대학원생',icon:'🧪',text:'집에 간 기억이 없다. 연구 장비로 멀리서 녹이는 화력파.',special:'카페인 각성',
    caught:'경비 아저씨에게 잡혔어요 · 이 시간에 또 랩실이에요?',
    look:{top:0xf4f5f2,sleeve:0xf4f5f2,pants:0x4b5059,hair:0x15110f,skin:0xf0d2b4,bag:0x23242a,coat:0xf4f5f2},wear:{nobag:true,coat:true,tired:true,messy:true},
    weapons:[
      {id:'paper',kind:'melee',name:'리젝 논문',icon:'📄',text:'떨어진 논문 뭉치로 양쪽 따귀. 제일 빠른 연타.',wait:.1,reach:3.4,r:2,power:1,fling:18},
      {id:'pipette',kind:'shot',name:'피펫 속사포',icon:'💉',text:'정체불명 시약을 쏩니다. 라벨은 지워졌어요.',wait:.065,speed:80,r:2.6,power:1.5,fling:12,tint:0x7dff5a},
      {id:'can',kind:'cone',name:'에너지드링크 분사',icon:'🥤',text:'하루 네 캔의 힘. 앞쪽을 부채꼴로 쓸어버립니다.',wait:.16,reach:18,r:3.4,power:1.3,fling:23,tint:0xc8ff3d},
      {id:'review',kind:'swarm',name:'리뷰어 2의 지적',icon:'🖍️',text:'빨간펜 7개가 사소한 것까지 쫓아가 지적합니다.',wait:.34,count:7,spread:6,r:4.8,power:3.1,fling:21,tint:0xff3a1a},
      {id:'final',kind:'split',name:'최종_진짜최종',icon:'💾',text:'터지면 진짜최종, 찐최종, 최종v27로 갈라져 또 터집니다.',wait:.36,fuse:1.1,r:6.4,power:3.4,fling:24},
      {id:'hole',kind:'hole',name:'졸업 블랙홀',icon:'🌀',big:true,text:'졸업 날짜를 삼킨 그것. 넓게 빨아들인 뒤 터집니다. 동시에 3개.',wait:.9,r:19,power:8,fling:36,tint:0xa860ff},
      {id:'gpu',kind:'orbit',name:'위성 레이저',icon:'🛰️',big:true,text:'랩실 GPU를 전부 연결했습니다. 조준점을 따라 하늘에서 태웁니다.',wait:4.2,r:8.5,power:6,fling:28,tint:0x49e6ff}
    ]},
  {id:'prof',name:'교수님',icon:'👓',text:'손은 까딱만 한다. 학점과 조교로 하늘에서 내리꽂는 권력파.',special:'기습 퀴즈',
    caught:'경비 아저씨에게 잡혔어요 · 교수님, 체통을 지키세요',
    look:{top:0x3b4256,sleeve:0x3b4256,pants:0x2c3140,hair:0x9a9a9e,skin:0xf2cda8,bag:0x6b4a2e,coat:0x3b4256,tie:0xe8571a},wear:{nobag:true,tie:true,glasses:true,coat:true},
    weapons:[
      {id:'chalk',kind:'shot',name:'분필 저격',icon:'🖊️',text:'졸던 학생을 30년간 맞힌 손목. 백발백중 연사.',wait:.085,speed:120,r:2.7,power:1.7,fling:17,tint:0xfff6e0},
      {id:'roll',kind:'melee',name:'출석부 스매싱',icon:'📋',text:'옆으로 크게 휘두릅니다. 맞으면 결석 처리.',wait:.2,reach:4,r:2.4,power:1.5,fling:29},
      {id:'stamp',kind:'drop',name:'F 도장',icon:'🅵',text:'조준한 곳에 F를 찍습니다. 재수강 확정.',wait:.3,r:6.6,power:4,fling:24,tint:0xff4326},
      {id:'pointer',kind:'beam',name:'레이저 포인터',icon:'🔴',text:'“여기 중요합니다.” 가리킨 곳이 잘려 나갑니다.',wait:.05,r:2.6,power:1.4,fling:15,tint:0xff3b2f},
      {id:'lab',kind:'runners',name:'대학원생 소환',icon:'🧑‍🔬',text:'“자네들, 주말에 시간 되지?” 네 명이 달려가 온몸으로 해냅니다.',wait:.5,count:4,r:6.2,power:3.5,fling:24},
      {id:'rain',kind:'rain',name:'F학점 폭격',icon:'☄️',big:true,text:'상대평가를 폐지했습니다. 전원 F가 쏟아집니다.',wait:1,count:9,spread:17,r:9.5,power:6,fling:34,tint:0xff7a30},
      {id:'close',kind:'press',name:'폐강 도장',icon:'🟥',big:true,text:'수강 인원 미달. 건물만 한 도장이 떨어져 강의동째 폐강.',wait:3.4,r:25,power:12,fling:38,tint:0xff3b2f}
    ]}
]

// What passers-by say about the weapon in the player's hands.
export const eyes={
  bat:['야구부인가?','배트는 왜 들고 다녀…'],hammer:['저 망치 진짜야?','공사하시는 분인가 봐'],ice:['12월에 아아를?','얼죽아는 못 말려'],zip:['그거 오늘까지였어?!','파일명이 과제(3).zip이야'],
  rider:['저 조원 우리 조였는데','드디어 쓸모가 생겼네'],click:['설마 수강신청…?','서버 시간 켜!'],end:['종강이야?!','벌써 종강이라고?'],
  paper:['저 논문 리젝 됐나 봐','심사평이 세 줄이래'],pipette:['저 초록색 뭐야?','보안경 써야 되는 거 아냐?'],can:['오늘 몇 캔째세요?','심장 소리가 여기까지 들려'],review:['리뷰어 2다, 도망쳐','실험 추가하래…'],
  final:['진짜 최종 맞아요?','v27은 뭔데'],hole:['졸업이 빨려 들어간다','저 까만 거 뭐야?'],gpu:['전기세 누가 내?','학습 또 터졌대'],
  chalk:['분필 날아온다!','요즘도 분필 쓰셔?'],roll:['출석 부른다!','저 왔어요, 왔다고요'],stamp:['F만은 제발','재수강인가…'],pointer:['저거 시험에 나온대','눈 조심해!'],
  lab:['조교님 또 끌려간다','대학원 가면 저렇게 돼?'],rain:['상대평가라며!','하늘에서 F가 내려와'],close:['폐강이라고?!','나 그거 전공필수인데']
}
export const talks={
  student:['오늘 학식 뭐야?','팔정도에서 만나자','아 과제 하기 싫다','다음 수업 신공학관이래','108계단 또 올라가야 돼?','중도 자리 있을까','시험 범위 어디까지야?','교수님 휴강 안 하시나',
    '커피 마시러 갈래?','과잠 예쁘지?','수강신청 망했어','팀플 조장 누구야…','만해광장에서 공연한대','졸업은 언제 하지','오늘 공강이다!','에타 봤어?','상록원 줄 엄청 길던데','단풍 진짜 예쁘다',
    '충무로역까지 뛰자','남산 산책 갈 사람','지각이다 지각','출석 불렀어?','코끼리상 앞에서 사진 찍자','나 어제 밤샜어','동아리 들었어?','월공강 만들기 실패','팀플 카톡 읽씹 당함','1교시는 누가 만든 거야'],
  grad:['데이터가 또 이상해…','교수님이 잠깐 보자셔','졸업? 그게 뭐지','오늘도 랩실에서 잤어','실험 다시 해야 돼','집에 가고 싶다','논문 한 줄 썼다','석사만 하려고 했는데','서버 누가 껐어!','햇빛이 이렇게 밝았나'],
  prof:['이건 시험에 나옵니다','자네, 대학원 생각 없나?','질문 없으면 넘어갑니다','그건 자네가 찾아보게','나 때는 말이야','출석은 성적에 들어갑니다','간단한 과제 하나 냈어요','다음 주는 정상 수업입니다']
}
// Extra lines, depending on who the player is.
export const toRole={
  student:['저 사람 우리 과 아니야?','쟤 저번에 팀플 잠수 탄 애다','선배 밥 사주세요!','형 과제 했어요?'],
  grad:['저 선배 며칠째 여기 있대','대학원생이다… 눈 피해','졸업하셨다고 들었는데','저게 내 미래인가','조교님 채점 언제 나와요?'],
  prof:['교수님 안녕하세요!','교수님, 성적 이의신청이요','교수님 휴강 부탁드려요','교수님 추천서 써 주세요','B+만 주세요 제발','교수님이다, 조용히 해']
}
export const ruins=['건물 무너진 거 봤어?','그럼 우리 수업은?','비대면으로 바뀌려나','휴강 공지 떴어?','등록금으로 고치는 거 아니지?']
export const cries={
  student:['아야!','과제 파일!!','내 아메리카노!','교수님 살려주세요','출석은요?!','으악!','학점보다 아프다','저 신입생이에요!','내 노트북!!','시험 끝났는데!'],
  grad:['드디어 쉰다…','내 데이터!!','산재 되나요?','백업 안 했는데!','이제 집에 가나요'],
  prof:['내 안경!','자네 학번 뭔가!','F일세!','연구비가…!','조교! 조교!'],
  guard:['지원 요청!','아이고 허리야','무전기 떨어졌다!']
}
export const guardLines=['거기 서!','학생증 봅시다!','뛰지 마세요!','캠퍼스 안에서 뭐 하는 겁니까!','신고 들어왔어요!']

// Missions come one at a time. type is counted by track() in main.js.
export const missions=[
  {type:'building',n:1,text:'아무 건물이나 한 동 철거'},
  {type:'building',n:3,text:'건물 세 동 철거'},
  {type:'people',n:25,text:'사람 25명 날리기'},
  {type:'car',n:3,text:'자동차 3대 폭파'},
  {type:'tree',n:15,text:'나무 15그루 쓰러뜨리기'},
  {type:'combo',n:60,text:'60콤보 달성',peak:true},
  {type:'air',n:8,text:'공중에서 사람 8명 맞히기'},
  {type:'slam',n:2,text:'높이 뛰어올라 내려찍기 두 번'},
  {type:'guard',n:4,text:'경비원 4명 날리기'},
  {type:'item',n:2,text:'떠 있는 아이템 2개 줍기'},
  {type:'special',n:1,text:'Q 필살기 쓰기'},
  {role:'student',type:'w:bat',n:12,text:'야구배트로 홈런 12개'},
  {role:'student',type:'w:rider',n:12,text:'무임승차 조원으로 12명 날리기'},
  {role:'grad',type:'w:paper',n:12,text:'리젝 논문으로 12명 때리기'},
  {role:'grad',type:'w:can',n:20,text:'에너지드링크로 20명 깨우기'},
  {role:'prof',type:'w:roll',n:12,text:'출석부로 12명 결석 처리'},
  {role:'prof',type:'w:stamp',n:15,text:'F 도장 15명에게 찍기'}
]
// Buildings demolished → grade.
export const grades=[
  [32,'A+','수석 졸업! 졸업식을 할 건물이 없습니다'],[26,'A','장학금 확정. 줄 학교가 없네요'],[20,'B+','교수님이 이름을 외웠습니다'],[14,'B','무난한 철거였습니다'],
  [9,'C+','재수강하기 애매한 점수'],[5,'C','출석은 했네요'],[2,'D','학사경고 직전입니다'],[0,'F','다음 학기에 또 만나요']
]
export const gradeOf=n=>grades.find(g=>n>=g[0])
