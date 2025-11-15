import React from "react";

export default function Popup() {
  const [isLivePage, setIsLivePage] = React.useState<boolean>(false);
  const [isDetectorEnabled, setIsDetectorEnabled] =
    React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  // 메시지 전송 헬퍼 함수 (재시도 포함)
  const sendMessageWithRetry = (
    tabId: number,
    message: any,
    retries: number = 10,
    delay: number = 300
  ): Promise<any> => {
    return new Promise((resolve, reject) => {
      const attempt = (remainingRetries: number) => {
        chrome.tabs.sendMessage(tabId, message, (response) => {
          if (chrome.runtime.lastError) {
            const error = chrome.runtime.lastError.message || "알 수 없는 오류";
            console.log(
              `[Popup] 메시지 전송 실패 (남은 시도: ${remainingRetries}/${retries}):`,
              error
            );

            if (
              remainingRetries > 0 &&
              (error.includes("Receiving end does not exist") ||
                error.includes("Could not establish connection"))
            ) {
              // content script가 아직 로드되지 않음 - 재시도
              console.log(
                `[Popup] ${delay}ms 후 재시도... (남은 시도: ${
                  remainingRetries - 1
                })`
              );
              setTimeout(() => {
                attempt(remainingRetries - 1);
              }, delay);
            } else {
              reject(new Error(error));
            }
          } else {
            console.log(
              `[Popup] 메시지 전송 성공 (${
                retries - remainingRetries + 1
              }번째 시도)`
            );
            resolve(response);
          }
        });
      };
      attempt(retries);
    });
  };

  // 현재 탭 정보 확인
  React.useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]?.url) {
        const isLive = tabs[0].url.includes("chzzk.naver.com/live/");
        setIsLivePage(isLive);

        if (isLive && tabs[0].id) {
          // 채팅 감지 컴포넌트 상태 확인 (재시도 포함)
          try {
            const response = await sendMessageWithRetry(tabs[0].id, {
              type: "CHECK_DETECTOR_STATUS",
            });
            setIsDetectorEnabled(response?.enabled || false);
          } catch (error) {
            console.log(
              "[Popup] 상태 확인 실패 (content script 미로드):",
              error
            );
            setIsDetectorEnabled(false);
          }
        }
        setIsLoading(false);
      } else {
        setIsLoading(false);
      }
    });
  }, []);

  const handleToggleDetector = async () => {
    console.log("[Popup] 토글 버튼 클릭됨", { isLivePage, isDetectorEnabled });

    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      console.log("[Popup] 현재 탭 정보:", tabs);

      if (!tabs[0]?.id) {
        console.error("[Popup] 탭 ID를 가져올 수 없습니다.");
        alert("탭 정보를 가져올 수 없습니다.");
        return;
      }

      if (!isLivePage) {
        console.warn("[Popup] 라이브 페이지가 아닙니다.");
        alert("라이브 페이지에서만 사용할 수 있습니다.");
        return;
      }

      const newState = !isDetectorEnabled;
      const messageType = newState ? "SHOW_DETECTOR" : "HIDE_DETECTOR";

      console.log(`[Popup] ${messageType} 메시지 전송 (탭 ID: ${tabs[0].id})`);

      try {
        // 로딩 상태 표시 (선택사항)
        setIsLoading(true);

        const response = await sendMessageWithRetry(tabs[0].id, {
          type: messageType,
        });

        console.log("[Popup] 응답 받음:", response);
        setIsLoading(false);

        if (response?.success !== false) {
          setIsDetectorEnabled(newState);
          console.log(`[Popup] 상태 업데이트: ${newState ? "ON" : "OFF"}`);
        } else {
          console.error("[Popup] 실패 응답:", response);
          alert(response?.error || "컴포넌트를 켤 수 없습니다.");
        }
      } catch (error: any) {
        setIsLoading(false);
        console.error("[Popup] 메시지 전송 최종 실패:", error);

        // 사용자에게 친화적인 메시지 표시
        const errorMessage = error.message || "알 수 없는 오류";
        if (
          errorMessage.includes("Receiving end does not exist") ||
          errorMessage.includes("Could not establish connection")
        ) {
          alert(
            "content script가 아직 로드되지 않았습니다.\n\n" +
              "해결 방법:\n" +
              "1. 페이지를 새로고침해주세요 (F5 또는 Ctrl+R)\n" +
              "2. 잠시 후 다시 시도해주세요\n" +
              "3. 확장 프로그램을 다시 로드해주세요"
          );
        } else {
          alert(`오류: ${errorMessage}`);
        }
      }
    });
  };

  return (
    <div className="popup-container">
      <div className="popup-header">
        <h1 className="popup-title">채팅 감지</h1>
        <div
          className={`popup-status ${
            isLivePage ? "status-active" : "status-inactive"
          }`}
        >
          {isLivePage ? "✓ 라이브 페이지" : "라이브 페이지 아님"}
        </div>
      </div>

      <div className="popup-content">
        {isLoading ? (
          <div className="popup-loading">로딩 중...</div>
        ) : !isLivePage ? (
          <div className="popup-message">
            <p>채팅 감지 기능을 사용하려면</p>
            <p>chzzk 라이브 페이지를 열어주세요.</p>
          </div>
        ) : (
          <div className="popup-controls">
            <div className="popup-toggle-section">
              <label className="popup-toggle-label">채팅 감지 컴포넌트</label>
              <button
                className={`popup-toggle-button ${
                  isDetectorEnabled ? "toggle-on" : "toggle-off"
                }`}
                onClick={handleToggleDetector}
              >
                <span className="toggle-slider"></span>
                <span className="toggle-text">
                  {isDetectorEnabled ? "ON" : "OFF"}
                </span>
              </button>
            </div>

            {isDetectorEnabled && (
              <div className="popup-info">
                <p>✓ 라이브 페이지에 채팅 감지 팝업이 표시됩니다.</p>
                <p>팝업에서 감지할 단어를 설정할 수 있습니다.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="popup-footer">
        <a
          href="https://chzzk.naver.com/lives"
          target="_blank"
          rel="noopener noreferrer"
          className="popup-link"
        >
          라이브 목록 보기 →
        </a>
      </div>
    </div>
  );
}
