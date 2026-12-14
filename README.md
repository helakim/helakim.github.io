# Kyung Tae Kim — Portfolio (Dark Tech)

## 구조

```
site-local/
├── index.html                    # 페이지 (Home · About · Skills · Projects · Contact)
├── README.md
└── assets/
    ├── css/style.css             # 다크/라이트 테마, 레이아웃
    ├── js/main.js                # 테마 전환, 사진 로드 실패 처리, 프로젝트 3×3(TBD) 생성
    └── images/
        └── default-background.jpg   # 메인(Hero) 배경 사진
```

## 로컬에서 보기

`index.html`을 브라우저로 더블클릭해도 열립니다.
로컬 서버로 보려면 폴더에서:

```bash
cd site-local
python3 -m http.server 8000
# → http://localhost:8000
```

## 자주 바꿀 곳

| 바꿀 것 | 위치 |
|:--|:--|
| 배경 사진 | `assets/images/default-background.jpg` 교체 (같은 파일명) |
| 사진 위 어둡기 | `style.css` → `--scrim` (다크/라이트 각각) |
| 포인트 색 | `style.css` → `--accent`, `--accent-2` |
| About 문단 · 태그 | `index.html` → `#about` |
| Skills 카드 | `index.html` → `#skills` 안의 `<article class="skill">` |
| 프로젝트 카드 수 | `main.js` → `const n = 9;` |
| 기본 테마 | `index.html` 첫 줄 `<html data-theme="dark">` |

## GitHub Pages 배포

1. 이 폴더 내용을 `helakim.github.io` 저장소 루트에 복사
2. Hugo를 계속 쓰려면 `static/` 아래에 두거나, Hugo 대신 이 정적 파일만 올리려면
   저장소 Settings › Pages › Source를 "Deploy from a branch" / `main` / `/ (root)`로 설정
