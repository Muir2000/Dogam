# 이미지 업로드 / 서빙 트러블슈팅

업로드한 이미지가 화면에서 **깨진 이미지(X박스)** 로 나오던 문제의 원인과 조치 기록.
증상은 하나였지만 환경에 따라 **서로 다른 3가지 원인**이 겹쳐 있었다.

## 구성 요약

```
업로드:  브라우저 → (nginx /api 프록시) → api(Hono): sharp 로 WebP 저장
         파일 → /app/data/uploads/YYYY/MM/uuid.webp  (호스트 ./data/uploads 볼륨)
         DB items.image_url = "/uploads/YYYY/MM/uuid.webp"

서빙:    브라우저 <img src="/uploads/..."> → nginx 가 볼륨에서 직접 정적 서빙
         nginx 컨테이너: 같은 볼륨이 /app/uploads 에 :ro 로 마운트
```

업로드(쓰기)는 api 가, 서빙(읽기)은 nginx 가 담당한다 — **두 컨테이너가 같은 호스트 볼륨**을 본다.

---

## 진단 방법 (재현 시 이 순서로)

```bash
# 1) 파일이 양쪽 컨테이너에 실제로 있는지
docker compose exec api   ls -l /app/data/uploads/2026/06/
docker compose exec dogam ls -l /app/uploads/2026/06/

# 2) nginx 가 IPv4 로 실제 응답하는 코드 (localhost 는 IPv6(::1) 로 빠질 수 있어 127.0.0.1 사용)
docker compose exec dogam wget -S -O /dev/null http://127.0.0.1/uploads/2026/06/<파일>.webp

# 3) 실패 시 nginx 에러 로그의 정확한 경로/원인 (open()/stat() ... failed (errno))
docker compose logs --tail=20 dogam | grep -iE "error|stat\(\)|open\(\)"

# 4) 현재 컨테이너에 적용된 설정 확인 (재빌드 여부 판별)
docker compose exec dogam grep -n -A7 uploads /etc/nginx/conf.d/dogam.conf
```

> 핵심 교훈: nginx 의 `[crit] ... failed (errno)` 한 줄이 모든 것을 말해준다.
> `(2: No such file)` = 경로 문제, `(13: Permission denied)` = 권한/ACL 문제.

---

## 원인 1 — nginx `alias` + `try_files` 경로 이중 결합 (404)

`location /uploads/ { alias /app/uploads/; try_files $uri =404; }` 구성은 nginx 의 알려진 버그로,
`try_files $uri` 가 location 접두사를 떼지 않고 alias 에 그대로 이어 붙인다:

```
요청 /uploads/2026/06/x.webp  →  /app/uploads/uploads/2026/06/x.webp  (없음 → 404)
```

이미지를 실제로 올리기 전엔 드러나지 않던 잠복 버그였다.

**조치**: `alias` 대신 `root` 사용. `root` 는 `루트 + 전체 URI` 로 올바르게 결합한다.
```nginx
location ^~ /uploads/ {
    root /app;            # /uploads/2026/06/x.webp → /app/uploads/2026/06/x.webp
    try_files $uri =404;
}
```
또한 `^~` 로 정규식 캐싱 location(`~* \.(png|webp|...)$`)보다 **우선 매칭**시켜야 업로드 경로가
캐싱 location 으로 새지 않는다.

## 원인 2 — 정적 파일 읽기 권한 (Windows COPY, 403)

별개로, `Dogam.html`/`*.jsx` 가 **Windows 호스트에서 `COPY`** 되며 "others read" 비트가 빠져
nginx 워커가 못 읽고 403 (`open() ... failed (13: Permission denied)`) 이 났던 적이 있다.

**조치**: 이미지 빌드 시 권한 보정.
```dockerfile
RUN chmod -R a+rX /usr/share/nginx/html
```
(이건 **이미지에 구워진 파일**이라 chmod 가 유효. 볼륨 파일에는 적용되지 않음 — 원인 3 참조.)

## 원인 3 — NAS 확장 ACL 이 nginx uid 차단 (stat 13 → 404)  ★ 최종 원인

Synology/UGREEN NAS 에서 파일이 `/app/uploads/...` 에 분명히 있고 모드비트도 `rwxrwxrwx(777)`
인데도 nginx 로그에:
```
[crit] stat() "/app/uploads/2026/06/x.webp" failed (13: Permission denied)
```
→ NAS 볼륨의 **확장 ACL** 이 컨테이너의 nginx 워커(user `nginx`, uid 101) 접근을 막는다.
표시되는 POSIX 모드비트와 무관하게 ACL 이 우선한다. (api 는 **root** 로 실행되어 같은 볼륨에
정상 기록·접근하므로 업로드 자체는 성공했다.)

**조치**: nginx 워커도 **root** 로 실행해 ACL 을 우회.
```dockerfile
RUN sed -i 's/^user .*/user root;/' /etc/nginx/nginx.conf
```
단일 목적·내부망 컨테이너라 안전하며, root 가 해당 볼륨에 접근 가능함은 api 가 이미 증명한다.
(대안: 호스트 볼륨 ACL 에 uid 101 읽기 권한 부여 — Synology 에선 ACL 관리가 까다로워 비권장.)

---

## 부수 문제 — 업로드 401 (만료 토큰)

이미지 업로드(`frontend/atoms.jsx`)가 `apiFetch` 가 아닌 생 `fetch` 로 Bearer 토큰을 직접 붙여,
**액세스 토큰(15분) 만료 시 401 → 자동 갱신 없이** 실패하고 거대한 base64 데이터 URL 로 폴백했다.

**조치**: 업로드를 `window.apiFetch("/uploads", { method:"POST", body: FormData })` 경유로 변경
(401 시 refresh 토큰으로 자동 갱신·재시도). 이를 위해 `app.jsx` 에서 `window.apiFetch` 노출.

---

## 최종 상태 (정상 동작 구성)

| 위치 | 설정 |
|------|------|
| `nginx.conf` | `location ^~ /uploads/ { root /app; try_files $uri =404; }` |
| `Dockerfile`(nginx) | `chmod -R a+rX /usr/share/nginx/html` + `sed … user root;` |
| `docker-compose.yml` | api: `./data/uploads:/app/data/uploads` (rw) · dogam: `./data/uploads:/app/uploads:ro` |
| `frontend/atoms.jsx` | 업로드를 `window.apiFetch` 로 (401 자동 갱신) |

검증: `wget http://127.0.0.1/uploads/<경로>` 가 `200`, 브라우저는 **Ctrl+F5**(이전 404 캐시 제거) 후 정상 표시.

> 설정/Dockerfile 변경은 이미지에 반영되므로 반드시 **`docker compose up -d --build`** 로 재빌드.
> `up` 만 하면 옛 이미지가 재사용되어 수정이 적용되지 않는다.
