# 동국대 부쉬기

동국대학교 서울캠퍼스를 돌아다니며 건물, 나무, 자동차를 마음껏 부수는 비공식 3D 웹게임 초안입니다. 캠퍼스는 [동국대 디오라마](https://github.com/gomgi851/dongguk-diorama) 모형을 사용합니다.

![팔정도에 모인 학생들](docs/plaza.jpg)

![무너지는 명진관](docs/collapse.jpg)

## 실행

Node.js가 필요합니다.

```
npm install
npm run dev
```

http://127.0.0.1:4182 을 여세요. `docs/index.html`은 서버 없이 브라우저로 바로 열 수 있는 완성본입니다. 캠퍼스를 만드는 동안 몇 초 걸립니다.

## 조작

| 키 | 동작 |
| --- | --- |
| WASD / Shift | 이동 / 달리기 |
| Space 연타 | 5단 점프 (마지막은 착지하며 땅을 내려찍기) |
| 마우스 / 클릭 또는 F | 시점 / 공격 |
| 1–9, 0, 휠, Tab | 무기 선택 |
| Q | 코끼리 돌진 (게이지 100%) |
| M / Esc 또는 P | 소리 / 일시정지 |

휴대폰에서는 왼쪽을 끌어 이동하고 오른쪽을 끌어 시점을 바꿉니다.

무기는 맨주먹, 야구배트, 대형 해머, 바주카, 전공책 폭탄, 확성기, 레이저 캐논, 미사일 난사, 블랙홀, F학점 운석 열 가지입니다.

## 규칙

- 건물 32동은 칸 단위로 부서집니다. 받쳐 줄 칸이 없거나 한 층이 58% 넘게 사라지면 그 위가 무너집니다.
- 한 건물을 70% 넘게 부수면 철거 완료로 셉니다.
- 학생 340명(휴대폰은 140명)이 돌아다닙니다. 맞으면 날아갔다가 다시 일어나 도망가고, 가까이 가면 수업이나 들고 있는 무기 이야기를 합니다. 절반쯤은 과잠을 입고 있습니다.
- 자동차는 도로를 달리거나 길가에 서 있고, 세게 두 번 맞으면 폭발합니다.
- **부처님상은 어떤 방법으로도 부서지지 않습니다.** 파괴 대상에 넣지 않으며 `npm test`가 이 규칙을 검사합니다.

![코끼리 돌진](docs/elephant.jpg)

## 코드

- `src/smash.js` 건물을 칸으로 나누고 붕괴를 계산
- `src/world.js` 지형 높이, 충돌, 나무, 조명, 부처님상 보호
- `src/fx.js` 파편, 먼지, 잔해, 드러난 교실, 효과음
- `src/people.js` 캐릭터와 과잠, 학생 행동
- `src/cars.js` 자동차
- `src/main.js` 이동, 무기, 화면 표시
- `src/campus/` 디오라마에서 가져온 캠퍼스 모형. 나무만 가벼운 모형으로 바꿨습니다.

화질은 시작 화면에서 바꿀 수 있습니다. 자동이면 초당 50프레임 아래로 떨어질 때 해상도와 효과를 단계적으로 줄입니다.

`npm run build`는 `docs/index.html`을 다시 만듭니다.

## 아직 없는 것

- 가로등, 벤치, 나무줄기, 주차장의 차는 부술 수 있지만 몸으로는 통과합니다.
- 정각교 위로는 걸을 수 없습니다.
- 기록 저장, 배경 음악, 밤 풍경은 없습니다.

## 출처

동국대학교와 관계없는 팬 게임이며 등장하는 인물과 사건은 허구입니다. 건물 윤곽과 길은 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)의 자료이고 `src/campus/footprints.js`는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)을 따릅니다. 고도는 [AWS Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)(Mapzen, USGS, NOAA)입니다. Three.js는 MIT([전문](docs/THREE-LICENSE.txt)), Neo둥근모는 [SIL OFL 1.1](src/fonts/LICENSE.txt)입니다.
