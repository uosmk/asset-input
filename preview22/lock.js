/* 잠금 도구 (화면 17~): 기기 열쇠·비밀번호 증명·지문(WebAuthn PRF)·이 기기 기록.
   - 비밀번호 원문은 어디에도 남기지 않아요. 15만 번 뒤섞은 증명(PBKDF2-SHA256)만 만들어 서버로 보내고, 서버는 그 해시만 적어 둬요.
   - 증명을 만들 때 이 기기 열쇠를 소금으로 써서, 서버 기록이 새도 비밀번호를 거꾸로 찾을 수 없어요.
   - 비밀번호가 맞는지는 서버가 확인하고, 5번 틀리면 서버가 이 기기의 로그인 유지를 지워요.
   - 지문은 폰이 지문 확인 뒤에만 내주는 비밀값(PRF)을 써요. 이 기능이 없는 폰에서는 지문을 켜지 않아요.
   - 이 기기에 남는 것(localStorage): 기기 열쇠, 만료일, 지문 등록 번호와 소금. 혼자서는 들어갈 수 없는 값이에요. */
(function () {
  'use strict';
  var KEY = 'asset-input.session';
  var ITER = 150000;
  var enc = new TextEncoder();
  function b64u(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) { s += String.fromCharCode(b[i]); }
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(s) {
    var t = atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(t.length);
    for (var i = 0; i < t.length; i++) { b[i] = t.charCodeAt(i); }
    return b;
  }
  function rand(n) { var b = new Uint8Array(n); crypto.getRandomValues(b); return b; }
  var OK43 = /^[A-Za-z0-9_-]{43}$/;

  function read() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || s.v !== 1 || !OK43.test(s.sid) || typeof s.exp !== 'number') { return null; }
      if (s.exp <= Date.now()) { localStorage.removeItem(KEY); return null; }
      if (s.bio && !(typeof s.bio.id === 'string' && s.bio.id.length <= 1400 && OK43.test(s.bio.salt))) { s.bio = null; }
      return s;
    } catch (e) { return null; }
  }
  function write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) { /* 없으면 그대로 */ } }

  function newSid() { return b64u(rand(32)); }
  function pinProof(pin, sid) {
    if (!/^[0-9]{6}$/.test(pin) || !OK43.test(sid)) { return Promise.reject(new Error('bad')); }
    return crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      var salt = new Uint8Array(enc.encode('asset-input/pin/v1/').length + 32);
      salt.set(enc.encode('asset-input/pin/v1/'), 0); salt.set(unb64u(sid), salt.length - 32);
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: ITER }, k, 256);
    }).then(b64u);
  }

  /* 지문: 이 폰이 지원하는지(지원 여부를 모르면 '아마도'로 보고 켤 때 확인) */
  function bioMaybe() {
    if (!window.PublicKeyCredential || !navigator.credentials || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) { return Promise.resolve(false); }
    return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function (has) {
      if (!has) { return false; }
      if (typeof PublicKeyCredential.getClientCapabilities !== 'function') { return true; }
      return PublicKeyCredential.getClientCapabilities().then(function (c) { return !c || c['extension:prf'] !== false; }, function () { return true; });
    }, function () { return false; });
  }
  function prfOut(cred) {
    var x = cred && cred.getClientExtensionResults ? cred.getClientExtensionResults() : null;
    var f = x && x.prf && x.prf.results && x.prf.results.first;
    return f && f.byteLength >= 32 ? b64u(new Uint8Array(f).slice(0, 32)) : null;
  }
  /* signal: 지문 창이 뜨지 않고 멈춰 있을 때 앱이 기다림을 끝낼 수 있게 */
  function withSignal(o, signal) { if (signal) { o.signal = signal; } return o; }
  function bioGet(bio, signal) {
    return navigator.credentials.get(withSignal({ publicKey: {
      challenge: rand(32), timeout: 60000, userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: unb64u(bio.id), transports: ['internal'] }], /* 이 폰에 있는 열쇠만: 다른 기기를 찾는 단계를 건너뛰어요 */
      hints: ['client-device'],
      extensions: { prf: { eval: { first: unb64u(bio.salt) } } }
    } }, signal)).then(function (c) {
      var o = prfOut(c);
      if (!o) { throw new Error('noprf'); }
      return o;
    });
  }
  /* 지문 등록: 폰에 이 앱 전용 패스키를 하나 만들고, 지문 확인 뒤에만 나오는 비밀값을 받아요. */
  function bioCreate(signal) {
    var salt = rand(32);
    return navigator.credentials.create(withSignal({ publicKey: {
      rp: { name: '자산 기록' },
      user: { id: rand(16), name: '자산 기록 잠금', displayName: '자산 기록 잠금' },
      challenge: rand(32), timeout: 60000, attestation: 'none',
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'required', requireResidentKey: true },
      extensions: { prf: { eval: { first: salt } } }
    } }, signal)).then(function (c) {
      var x = c.getClientExtensionResults ? c.getClientExtensionResults() : {};
      if (!x.prf || x.prf.enabled === false) { throw new Error('noprf'); }
      var bio = { id: b64u(c.rawId), salt: b64u(salt) };
      var o = prfOut(c);
      return o ? { bio: bio, proof: o } : bioGet(bio, signal).then(function (p) { return { bio: bio, proof: p }; }); /* 만들 때 값을 안 주는 폰은 한 번 더 지문 */
    });
  }

  window.LockKit = Object.freeze({ read: read, write: write, clear: clear, newSid: newSid, pinProof: pinProof, bioMaybe: bioMaybe, bioCreate: bioCreate, bioGet: bioGet });
})();
