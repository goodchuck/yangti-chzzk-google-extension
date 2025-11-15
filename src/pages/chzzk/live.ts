import {
  CHATTING_TOOLS,
  PLAYER_LAYOUT_ID,
  WEBPLAYER_VIDEO,
} from "@src/shared/constants/class";
import { ONLIVE_REFRESH } from "@src/shared/constants/storage";
import { waitingElement } from "@src/shared/utils/dom";
import { log } from "@src/shared/utils/log";
import { isLivePage } from "@src/shared/utils/page";
import { traceOpenLive } from "@src/shared/utils/trace";
import ChatDetector from "@src/components/ChatDetector/ChatDetector";
import { componentManager } from "@src/shared/utils/component-manager";
export const editLivePage = async () => {
  if (!isLivePage()) return;

  // Live 페이지 인데, 생방송 중이 아님.
  const webPlayerVideo = await waitingElement(WEBPLAYER_VIDEO);
  if (!webPlayerVideo) {
    chrome.storage.local.get([ONLIVE_REFRESH], (res) => {
      if (res[ONLIVE_REFRESH]) {
        traceOpenLive();
      }
    });

    return;
  }
  // 영상 Layout이 발견이 되었다면 content를 수정할 준비가 되었음.
  const $playerLayout = document.getElementById(PLAYER_LAYOUT_ID);
  if (!$playerLayout) {
    return;
  }

  const $chatToolsList = await waitingElement(CHATTING_TOOLS);
  if (!$chatToolsList) return;

  // 채팅 입력 액션 영역에 감지하기 버튼 추가
  const addDetectorButton = async () => {
    const inputAction = await waitingElement(
      ".live_chatting_input_action__SfGhd"
    );
    if (!inputAction) {
      setTimeout(addDetectorButton, 500);
      return;
    }

    // 이미 버튼이 추가되었는지 확인
    if (inputAction.querySelector(".chzzk-detector-toggle-btn")) {
      console.log("이미 버튼이 추가되었습니다.");
      return;
    }

    // 버튼 생성
    const detectorButton = document.createElement("button");
    detectorButton.className = "chzzk-detector-toggle-btn";
    detectorButton.textContent = "감지하기";
    detectorButton.style.cssText = `
      padding: 6px 12px;
      margin-left: 8px;
      background: #4a9eff;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: all 0.2s;
    `;

    // 버튼 상태 관리
    const updateButtonState = () => {
      const isMounted =
        (window as any).__chzzk_isChatDetectorMounted?.() || false;
      if (isMounted) {
        detectorButton.textContent = "감지 숨기기";
        detectorButton.style.background = "#ff4444";
      } else {
        detectorButton.textContent = "감지하기";
        detectorButton.style.background = "#4a9eff";
      }
    };

    // 초기 상태 설정
    updateButtonState();

    // 버튼 클릭 이벤트
    detectorButton.addEventListener("click", () => {
      const isMounted =
        (window as any).__chzzk_isChatDetectorMounted?.() || false;

      if (isMounted) {
        (window as any).__chzzk_hideChatDetector?.();
      } else {
        (window as any).__chzzk_showChatDetector?.();
      }

      // 상태 업데이트 (약간의 지연 후)
      setTimeout(updateButtonState, 100);
    });

    // 버튼 호버 효과
    detectorButton.addEventListener("mouseenter", () => {
      const isMounted =
        (window as any).__chzzk_isChatDetectorMounted?.() || false;
      if (isMounted) {
        detectorButton.style.background = "#ee3333";
      } else {
        detectorButton.style.background = "#3a8eef";
      }
    });

    detectorButton.addEventListener("mouseleave", () => {
      updateButtonState();
    });

    // 버튼을 입력 액션 영역의 마지막에 추가
    inputAction.appendChild(detectorButton);

    // 주기적으로 상태 확인 (다른 곳에서 토글했을 경우 대비)
    setInterval(updateButtonState, 1000);

    log("[채팅 감지] 감지하기 버튼 추가 완료");
  };

  // 감지하기 버튼 추가
  addDetectorButton();

  // 채팅 메시지 읽기 및 콘솔 출력
  const observeChatMessages = async () => {
    const chatContainer = await waitingElement(
      ".live_chatting_list_wrapper__a5XTV"
    );
    if (!chatContainer) {
      setTimeout(observeChatMessages, 500);
      return;
    }

    const chatObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node: Node) => {
          if (
            !(node instanceof Element) ||
            !node.classList.contains("live_chatting_list_item__0SGhw")
          ) {
            return;
          }

          // 닉네임 추출
          const nicknameElement = node.querySelector(".name_text__yQG50");
          const nickname = nicknameElement?.textContent?.trim() || "알 수 없음";

          // 메시지 텍스트 추출
          const messageElement = node.querySelector(
            ".live_chatting_message_text__DyleH"
          );
          const message = messageElement?.textContent?.trim() || "";

          // 배지 정보 추출 (구독, 팬 등)
          const badges: string[] = [];
          const badgeImages = node.querySelectorAll(
            ".badge_container__a64XB img"
          );
          badgeImages.forEach((img) => {
            const alt = (img as HTMLImageElement).alt;
            const src = (img as HTMLImageElement).src;
            if (alt) badges.push(alt);
            else if (src.includes("subscription")) badges.push("구독");
            else if (src.includes("fan")) badges.push("팬");
            else if (src.includes("cheese")) badges.push("치즈");
          });

          // 닉네임 색상 추출
          const nicknameStyle = window.getComputedStyle(
            nicknameElement as Element
          );
          const nicknameColor = nicknameStyle.color || "알 수 없음";

          // 메시지가 있는 경우에만 상세 출력
          if (message) {
            // console.log(
            //   `%c[채팅] ${nickname}: ${message}`,
            //   `color: ${nicknameColor}; font-weight: bold;`
            // );

            // 채팅 감지 팝업에 메시지 전달 (CustomEvent)
            const detectedMessageEvent = new CustomEvent(
              "chzzk-plus-detected-message",
              {
                detail: {
                  nickname,
                  message,
                  color: nicknameColor,
                  badges,
                  timestamp: Date.now(),
                },
              }
            );
            window.dispatchEvent(detectedMessageEvent);
          }

          log(`[채팅] ${nickname}: ${message}`);
        });
      });
    });

    chatObserver.observe(chatContainer, {
      childList: true,
      subtree: true,
    });

    // console.log(
    //   "%c[채팅 관찰] ✅ 채팅 메시지 관찰 시작",
    //   "color: #00ff00; font-weight: bold;"
    // );

    // 기존 메시지들도 읽어서 출력
    const existingMessages = chatContainer.querySelectorAll(
      ".live_chatting_list_item__0SGhw"
    );
    // console.log(
    //   `%c[채팅 관찰] 📋 기존 메시지 ${existingMessages.length}개 발견`,
    //   "color: #0099ff; font-weight: bold;"
    // );

    // 기존 메시지들 출력
    existingMessages.forEach((messageNode) => {
      const nicknameElement = messageNode.querySelector(".name_text__yQG50");
      const nickname = nicknameElement?.textContent?.trim() || "알 수 없음";

      const messageElement = messageNode.querySelector(
        ".live_chatting_message_text__DyleH"
      );
      const message = messageElement?.textContent?.trim() || "";

      // 배지 정보 추출
      const badges: string[] = [];
      const badgeImages = messageNode.querySelectorAll(
        ".badge_container__a64XB img"
      );
      badgeImages.forEach((img) => {
        const alt = (img as HTMLImageElement).alt;
        const src = (img as HTMLImageElement).src;
        if (alt) badges.push(alt);
        else if (src.includes("subscription")) badges.push("구독");
        else if (src.includes("fan")) badges.push("팬");
        else if (src.includes("cheese")) badges.push("치즈");
      });

      if (message) {
        const nicknameStyle = window.getComputedStyle(
          nicknameElement as Element
        );
        const nicknameColor = nicknameStyle.color || "알 수 없음";

        // console.log(
        //   `%c[채팅] ${nickname}: ${message}`,
        //   `color: ${nicknameColor}; font-weight: bold;`
        // );

        // 기존 메시지도 감지 컴포넌트에 전달 (선택적)
        // const detectedMessageEvent = new CustomEvent(
        //   "chzzk-plus-detected-message",
        //   {
        //     detail: {
        //       nickname,
        //       message,
        //       color: nicknameColor,
        //       badges,
        //       timestamp: Date.now(),
        //     },
        //   }
        // );
        // window.dispatchEvent(detectedMessageEvent);
      }
    });
  };

  // 채팅 메시지 관찰 시작
  observeChatMessages();
  log("LIVE PAGE 설정");
};
