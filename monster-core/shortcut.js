(() => {
  'use strict';
  let pendingPrompt = null;
  let installed = false;
  const dialog = document.querySelector('#shortcutDialog');
  const instructions = document.querySelector('#shortcutInstructions');
  const download = document.querySelector('#shortcutDownload');

  const inApp = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isWindows = /Windows/i.test(navigator.userAgent);
  const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const openDialog = () => {
    if (!dialog.open) {
      // A native modal also handles keyboard focus and Escape.
      dialog.showModal();
    }
  };
  function status(message) {
    instructions.replaceChildren(Object.assign(document.createElement('p'), {textContent: message}));
    download.hidden = true;
    openDialog();
  }
  function manualInstructions() {
    const p = document.createElement('p');
    const list = document.createElement('ol');
    let steps;
    if (isAppleMobile) {
      p.textContent = '아이폰·아이패드는 Safari에서 추가할 수 있어요.';
      steps = ['Safari에서 이 게임을 열기', '공유 버튼 누르기', '홈 화면에 추가를 선택하고 추가 누르기'];
    } else if (isAndroid) {
      p.textContent = '안드로이드에서는 브라우저 메뉴를 이용해 홈 화면에 추가할 수 있어요.';
      steps = ['Chrome 또는 삼성 인터넷에서 이 게임 열기', '브라우저 메뉴(⋮ 또는 ☰) 누르기', '홈 화면에 추가 또는 앱 설치를 누르고 확인'];
    } else {
      p.textContent = isWindows ? '브라우저에서 설치하거나 바로가기 파일을 받을 수 있어요.' : '브라우저에서 설치 기능을 제공한다면 바로가기를 만들 수 있어요.';
      steps = ['Chrome·Edge의 주소창 설치 아이콘 또는 브라우저 메뉴 열기','앱 설치 또는 바로가기 만들기 메뉴 선택','브라우저가 표시하는 설치 안내를 따라 완료하기'];
      if (isWindows) steps.push('설치 메뉴가 없다면 아래 파일을 내려받아 바탕화면으로 옮기기');
    }
    for (const step of steps) list.append(Object.assign(document.createElement('li'), {textContent:step}));
    instructions.replaceChildren(p,list);
    download.hidden = !isWindows;
    openDialog();
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pendingPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    pendingPrompt = null;
    installed = true;
    // Only show a completion message after the browser confirms installation.
    status('설치 완료! 바탕화면 또는 앱 목록에서 몬스터 코어 3D를 찾아봐.');
  });
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-shortcut="install"]');
    if (!button) return;
    if (inApp() || installed) {
      status('이미 앱으로 설치되어 있어요. 바탕화면 또는 앱 목록에서 실행할 수 있습니다.');
      return;
    }
    if (!pendingPrompt) {
      manualInstructions();
      return;
    }
    const prompt = pendingPrompt;
    pendingPrompt = null;
    if (dialog.open) dialog.close();
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted' && !installed) status('설치를 선택했어요. 브라우저의 설치 안내를 완료해 주세요.');
    } catch {
      manualInstructions();
    }
  });
  download.addEventListener('click', () => {
    // Download an ordinary .url Internet Shortcut. Web pages cannot place it silently on the desktop.
    const url = new URL('./', window.location.href);
    const blob = new Blob(['[InternetShortcut]\r\nURL=' + url.href + '\r\n'], {type:'application/internet-shortcut'});
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = '몬스터 코어 3D.url';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  });
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./shortcut-sw.js', {scope:'./'}).catch(() => {
      // In-app/embedded browsers can block this; manual instructions still work.
    });
  }
})();
