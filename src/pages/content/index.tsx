import { createRoot } from "react-dom/client";
import "./style.css";
import { editLivePage } from "../chzzk/live";
import { LAYOUT_WRAP } from "@src/shared/constants/class";
import { componentManager } from "@src/shared/utils/component-manager";
import ChatDetector from "@src/components/ChatDetector/ChatDetector";

// 채팅 감지 컴포넌트 제어 함수들 (전역)
const CHAT_DETECTOR_ID = "chzzk-chat-detector";

const showChatDetectorPopup = () => {
  // document.body가 없으면 에러
  if (!document.body) {
    console.error("[채팅 감지] document.body가 없습니다.");
    return false;
  }

  // 이미 마운트되어 있으면 무시
  if (componentManager.isMounted(CHAT_DETECTOR_ID)) {
    console.log("[채팅 감지] 이미 마운트되어 있음");
    return true;
  }

  // 팝업 컨테이너 생성
  let $popupContainer = document.getElementById(
    "chzzk-chat-detector-popup-container"
  );
  if (!$popupContainer) {
    $popupContainer = document.createElement("div");
    $popupContainer.id = "chzzk-chat-detector-popup-container";
    document.body.appendChild($popupContainer);
  }

  // ComponentManager를 통해 마운트 (중복 방지)
  componentManager.mountComponent(
    CHAT_DETECTOR_ID,
    $popupContainer,
    ChatDetector
  );

  console.log("[채팅 감지] 컴포넌트 마운트 완료");
  return true;
};

const hideChatDetectorPopup = () => {
  // 컴포넌트 언마운트
  componentManager.unmountComponent(CHAT_DETECTOR_ID);

  // 컨테이너 제거
  const $popupContainer = document.getElementById(
    "chzzk-chat-detector-popup-container"
  );
  if ($popupContainer) {
    $popupContainer.remove();
  }

  console.log("[채팅 감지] 컴포넌트 언마운트 완료");
};

// 전역으로 노출 (live.ts에서 사용하기 위해)
(window as any).__chzzk_showChatDetector = showChatDetectorPopup;
(window as any).__chzzk_hideChatDetector = hideChatDetectorPopup;
(window as any).__chzzk_isChatDetectorMounted = () =>
  componentManager.isMounted(CHAT_DETECTOR_ID);

// popup으로부터 메시지 수신 (전역 리스너 - 한 번만 등록)
chrome.runtime.onMessage.addListener(
  (
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ) => {
    console.log("[Content Script] 메시지 수신:", message.type, {
      url: window.location.href,
      hasBody: !!document.body,
    });

    // 라이브 페이지인지 확인
    const isLive = window.location.href.includes("chzzk.naver.com/live/");

    if (message.type === "SHOW_DETECTOR") {
      console.log("[Content Script] SHOW_DETECTOR 처리 시작", { isLive });

      if (!isLive) {
        console.warn("[Content Script] 라이브 페이지가 아님");
        sendResponse({ success: false, error: "라이브 페이지가 아닙니다." });
        return true;
      }

      // document.body 체크
      if (!document.body) {
        console.error(
          "[채팅 감지] document.body가 없습니다. 잠시 후 다시 시도해주세요."
        );
        sendResponse({
          success: false,
          error:
            "페이지가 아직 로드되지 않았습니다. 잠시 후 다시 시도해주세요.",
        });
        return true;
      }

      console.log("[Content Script] showChatDetectorPopup 호출");
      const result = showChatDetectorPopup();
      console.log("[Content Script] showChatDetectorPopup 결과:", result);

      if (result) {
        sendResponse({ success: true, enabled: true });
      } else {
        sendResponse({
          success: false,
          error: "컴포넌트를 마운트할 수 없습니다.",
        });
      }
      return true;
    }

    if (message.type === "HIDE_DETECTOR") {
      console.log("[Content Script] HIDE_DETECTOR 처리");
      hideChatDetectorPopup();
      sendResponse({ success: true, enabled: false });
      return true;
    }

    if (message.type === "CHECK_DETECTOR_STATUS") {
      const isMounted = componentManager.isMounted(CHAT_DETECTOR_ID);
      console.log("[Content Script] CHECK_DETECTOR_STATUS:", isMounted);
      sendResponse({ enabled: isMounted });
      return true;
    }

    console.log("[Content Script] 알 수 없는 메시지 타입:", message.type);
    return true;
  }
);
// document.body가 있을 때만 실행
const initRoot = () => {
  if (!document.body) {
    // document.body가 없으면 대기
    const waitForBody = setInterval(() => {
      if (document.body) {
        clearInterval(waitForBody);
        createRootElement();
      }
    }, 100);
    return;
  }
  createRootElement();
};

const createRootElement = () => {
  // 이미 존재하면 무시
  if (document.querySelector("#__root")) {
    return;
  }

  const div = document.createElement("div");
  div.id = "__root";
  document.body.appendChild(div);

  const rootContainer = document.querySelector("#__root");
  if (!rootContainer) {
    console.error("Can't find Content root element");
    return;
  }

  const root = createRoot(rootContainer);
  root.render(
    <div className="absolute bottom-0 left-0 text-lg text-black bg-amber-400 z-50">
      content script <span className="your-class">loaded</span>
    </div>
  );
};

initRoot();

// content script 로드 확인용
console.log("[Content Script] 스크립트 로드 완료", {
  url: window.location.href,
  hasBody: !!document.body,
  timestamp: new Date().toISOString(),
});

// 메시지 리스너 등록 확인
console.log("[Content Script] 메시지 리스너 등록됨");

try {
  console.log("content script loaded");
  const waitingSPALoaded = setInterval(() => {
    console.log("waitingSPALoaded");
    const isBodyLoaded = !!document.body;
    const $layout = document.querySelector(LAYOUT_WRAP);

    if (isBodyLoaded && $layout !== null) {
      /**
       * 페이지 content 수정
       */

      editLivePage();

      /**
       * [주의]
       * URL이 변경되었지만 JS로 DOM이 변하는 페이지 이동의 경우가 있음
       * /live 페이지에 editLivePage()를 호출하는 것 처럼 global 이 아닌 상황에는 이에 맞게 재호출 해줘야함
       * 중복되어 event나 element를 추가할 수 있으니 id 확인 등으로 재생성 방지해야함
       */
      let lastUrl = location.href;
      const pageChangeOb = new MutationObserver(() => {
        if (location.href !== lastUrl) {
          lastUrl = location.href;

          editLivePage();
        }
      });

      pageChangeOb.observe(document, { subtree: true, childList: true });

      /**
       * [주의]
       * Screen 의 크기를 조절하면 기존의 DOM 이 수정됨. 따라서 다시 그려줘야함
       * 중복되어 event나 element를 추가할 수 있으니 id 확인 등으로 재생성 방지해야함
       */
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      // const screenChangeOb = new MutationObserver((mutationsList) => {
      //   for (const mutation of mutationsList) {
      //     const addedNodes = mutation.addedNodes;
      //     if (addedNodes.length > 0) {
      //       // if (mutationsList.length > 0) {
      //       editGlobalPage();
      //       editLivePage();
      //       editLiveListPage();
      //       editVideoPage();
      //       break;
      //     }
      //   }
      // });
      // screenChangeOb.observe($layout, {
      //   subtree: false,
      //   childList: true,
      // });

      clearInterval(waitingSPALoaded);
    }
  }, 500);
} catch (e) {
  console.error(e);
}
