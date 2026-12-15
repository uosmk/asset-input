/* 공개돼도 되는 값만 둬요. 비밀번호·키·시트 번호는 여기에 넣지 않아요.
   CLIENT_ID: 구글 로그인 버튼용 앱 번호(구글이 공개용으로 만든 값)
   API_URL: Apps Script 새 배포 주소. 이 주소는 로그인 증명이 맞을 때만 값을 돌려줘요. */
window.APP_CONFIG = Object.freeze({
  CLIENT_ID: '904391813708-21d3esg9jan4vg0qvra368qk8fpnjnn0.apps.googleusercontent.com',
  API_URL: 'https://script.google.com/macros/s/AKfycbwG99_9wXRtmJtmWzyAJhIuvy8bTF55RJ5XlSWqVIaIpWVYxmdh_kaVoAqzlCD-tXSHjQ/exec'
});
