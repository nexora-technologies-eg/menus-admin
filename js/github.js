/* NEXORA menus hub — GitHub Contents API client.
   The token lives only in this browser (localStorage). It is never written to
   any file, never sent anywhere except api.github.com. */
window.NX_GH = (function () {
  'use strict';
  const API = 'https://api.github.com';
  const KEY = 'nx_gh_token';

  const MSG = {
    401: 'التوكن غير صحيح أو انتهت صلاحيته. اعمل توكن جديد وحطه هنا.',
    403: 'التوكن مش عنده صلاحية كتابة على المستودع ده (لازم Contents: Read and write).',
    404: 'المستودع أو الملف مش موجود، أو التوكن مش مغطّي المستودع ده.',
    409: 'الملف اتعدّل من مكان تاني في نفس اللحظة. اضغط نشر تاني.',
    422: 'GitHub رفض العملية (غالباً تعارض في نسخة الملف). اضغط نشر تاني.'
  };

  let token = '';

  function setToken(t) { token = (t || '').trim(); }
  function getToken() { return token; }
  function saveToken(t) { setToken(t); try { localStorage.setItem(KEY, token); } catch (e) {} }
  function loadToken() { try { token = localStorage.getItem(KEY) || ''; } catch (e) { token = ''; } return token; }
  function clearToken() { token = ''; try { localStorage.removeItem(KEY); } catch (e) {} }

  function b64encode(text) {
    const bytes = new TextEncoder().encode(text);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function b64decode(b64) {
    const bin = atob(String(b64).replace(/\s/g, ''));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function apiError(status, raw) {
    const e = new Error((MSG[status] || 'خطأ من GitHub (' + status + ')') + (raw ? ' — ' + raw : ''));
    e.status = status;
    return e;
  }

  async function api(method, path, body) {
    let res;
    try {
      res = await fetch(API + path, {
        method,
        cache: 'no-store',
        headers: Object.assign({
          Accept: 'application/vnd.github+json',
          Authorization: 'Bearer ' + token,
          'X-GitHub-Api-Version': '2022-11-28'
        }, body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      throw new Error('مش قادر أوصل لـ GitHub. اتأكد من النت وجرب تاني. مفيش حاجة اتضاعت.');
    }
    if (res.ok) return res.status === 204 ? null : res.json();
    let raw = '';
    try { raw = (await res.json()).message || ''; } catch (e) {}
    throw apiError(res.status, raw);
  }

  const repoPath = repo => '/repos/' + repo.split('/').map(encodeURIComponent).join('/');
  const filePath = p => p.split('/').map(encodeURIComponent).join('/');

  async function whoami() { return api('GET', '/user'); }

  async function repoInfo(repo) {
    const r = await api('GET', repoPath(repo));
    return { branch: r.default_branch || 'main', canPush: !(r.permissions && r.permissions.push === false), private: !!r.private };
  }

  async function getFile(repo, path, ref) {
    const r = await api('GET', repoPath(repo) + '/contents/' + filePath(path) + (ref ? '?ref=' + encodeURIComponent(ref) : ''));
    if (!r || !r.sha || typeof r.content !== 'string') throw new Error('رد غير متوقع من GitHub على الملف ' + path);
    return { sha: r.sha, text: b64decode(r.content) };
  }

  async function putFile(repo, path, text, sha, message, branch) {
    const body = { message: message || 'Update menu via Nexora hub', content: b64encode(text) };
    if (sha) body.sha = sha;
    if (branch) body.branch = branch;
    const r = await api('PUT', repoPath(repo) + '/contents/' + filePath(path), body);
    if (!r || !r.content || !r.content.sha) throw new Error('GitHub مأكدش حفظ الملف. اعتبر النشر مش ناجح.');
    return r;
  }

  return { setToken, getToken, saveToken, loadToken, clearToken, api, whoami, repoInfo, getFile, putFile };
})();
