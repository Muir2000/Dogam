FROM nginx:1.27-alpine

# 기본 nginx 설정 제거 후 프로젝트 설정 적용
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/dogam.conf

# 프론트엔드 정적 파일 (Dogam.html + *.jsx) 복사
# 빌드 단계 없음 — Babel Standalone 이 브라우저에서 JSX 를 런타임 변환한다.
COPY frontend/ /usr/share/nginx/html/

# 위키(.md) — 인앱 문서 뷰어가 /wiki/ 에서 fetch 해 marked 로 렌더(단일 소스 재사용)
COPY Wiki/ /usr/share/nginx/html/wiki/

# 읽기 권한 보정 — Windows 호스트에서 COPY 한 파일이 "others read" 비트가
# 빠진 채 들어오면 nginx 워커(user nginx)가 열 수 없어 403(Permission denied)이 난다.
# a+rX = 모든 사용자 읽기 + 디렉터리에만 실행(traverse) 비트 부여.
RUN chmod -R a+rX /usr/share/nginx/html

# 업로드 이미지를 nginx 가 직접 서빙할 마운트 포인트
RUN mkdir -p /app/uploads

# nginx 워커를 root 로 실행 — Synology 등 NAS 볼륨의 확장 ACL 이 컨테이너의
# nginx(uid 101) 접근을 막아 업로드 이미지가 stat() 13(Permission denied)→404 가 되는 문제 해결.
# (api 컨테이너가 root 로 같은 볼륨에 정상 기록하므로 root 는 접근 가능)
RUN sed -i 's/^user .*/user root;/' /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
