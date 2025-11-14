console.log('background script loaded');

// 확장 프로그램 아이콘 클릭 시 사이드 패널 열기
chrome.action.onClicked.addListener(async (tab) => {
  try {
    // 사이드 패널 설정 확인 및 열기
    await chrome.sidePanel.setOptions({
      path: 'src/pages/detector/index.html',
      enabled: true
    });
    
    await chrome.sidePanel.open({ windowId: tab.windowId });
    console.log('사이드 패널 열기 성공');
  } catch (error) {
    console.error('사이드 패널 열기 실패:', error);
  }
});

// detector 페이지와 content script 간 메시지 전달
let detectorPort: chrome.runtime.Port | null = null;
let isDetectionActive = false;
let detectionWords: string[] = [];

// detector 페이지 연결
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'detector') {
    detectorPort = port;
    console.log('Detector 페이지 연결됨');

    port.onMessage.addListener((message) => {
      if (message.type === 'START_DETECTION') {
        isDetectionActive = true;
        detectionWords = message.words || [];
        // 모든 탭의 content script에 알림
        chrome.tabs.query({ url: '*://chzzk.naver.com/*' }, (tabs) => {
          tabs.forEach((tab) => {
            if (tab.id) {
              chrome.tabs.sendMessage(tab.id, {
                type: 'START_DETECTION',
                words: detectionWords,
              });
            }
          });
        });
      } else if (message.type === 'STOP_DETECTION') {
        isDetectionActive = false;
        detectionWords = [];
        // 모든 탭의 content script에 알림
        chrome.tabs.query({ url: '*://chzzk.naver.com/*' }, (tabs) => {
          tabs.forEach((tab) => {
            if (tab.id) {
              chrome.tabs.sendMessage(tab.id, {
                type: 'STOP_DETECTION',
              });
            }
          });
        });
      }
    });

    port.onDisconnect.addListener(() => {
      detectorPort = null;
      isDetectionActive = false;
      detectionWords = [];
      console.log('Detector 페이지 연결 해제됨');
    });
  }
});

// content script로부터 메시지 수신 및 detector 페이지로 전달
chrome.runtime.onMessage.addListener(
  (message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) => {
    if (message.type === 'CHAT_MESSAGE_DETECTED' && detectorPort) {
      // detector 페이지로 메시지 전달
      detectorPort.postMessage(message);
      sendResponse({ received: true });
      return true;
    }

    if (message.type === 'DETECTOR_CONNECT') {
      sendResponse({ connected: true });
      return true;
    }

    return true;
  }
);