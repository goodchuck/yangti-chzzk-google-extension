import React from "react";
// import "@src/views/test/test-component.css";

interface DetectedUser {
  nickname: string;
  message: string;
  color: string;
  badges: string[];
  timestamp: number;
}

/**
 * 채팅 감지 컴포넌트 (독립 페이지 버전)
 * content script와 chrome.runtime 메시지로 통신
 */
export default function Detector() {
  const [detectWords, setDetectWords] = React.useState<string>("");
  const [isDetecting, setIsDetecting] = React.useState<boolean>(false);
  const [detectedUsers, setDetectedUsers] = React.useState<
    Map<string, DetectedUser>
  >(new Map());
  const [isConnected, setIsConnected] = React.useState<boolean>(false);
  const [isLivePage, setIsLivePage] = React.useState<boolean>(false);
  const portRef = React.useRef<chrome.runtime.Port | null>(null);

  // 현재 탭이 라이브 페이지인지 확인
  const checkLivePage = React.useCallback(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id && tabs[0]?.url) {
        const isLive = tabs[0].url.includes("chzzk.naver.com/live/");
        setIsLivePage(isLive);

        if (isLive) {
          // 라이브 페이지인 경우 content script 연결 확인
          chrome.tabs.sendMessage(
            tabs[0].id,
            { type: "DETECTOR_CONNECT" },
            (response) => {
              if (chrome.runtime.lastError) {
                setIsConnected(false);
              } else {
                setIsConnected(true);
              }
            }
          );
        } else {
          setIsConnected(false);
        }
      }
    });
  }, []);

  // background script와의 연결 설정
  React.useEffect(() => {
    // 현재 탭이 라이브 페이지인지 확인
    checkLivePage();

    // 탭 변경 감지
    const handleTabUpdate = () => {
      checkLivePage();
    };
    chrome.tabs.onUpdated.addListener(handleTabUpdate);
    chrome.tabs.onActivated.addListener(handleTabUpdate);

    // background script에 Port로 연결
    const port = chrome.runtime.connect({ name: "detector" });
    portRef.current = port;

    // background script로부터 메시지 수신
    port.onMessage.addListener((message: any) => {
      if (message.type === "CHAT_MESSAGE_DETECTED") {
        if (!isDetecting || !isLivePage) {
          return;
        }

        const user = message.data as DetectedUser;
        const wordList = detectWords
          .split(",")
          .map((w) => w.trim())
          .filter((w) => w.length > 0);

        // 메시지에 감지 단어가 포함되어 있는지 확인
        const hasDetectedWord = wordList.some((word) =>
          user.message.toLowerCase().includes(word.toLowerCase())
        );

        if (hasDetectedWord) {
          setDetectedUsers((prev) => {
            const newMap = new Map(prev);
            // 같은 닉네임이면 최신 메시지로 업데이트
            newMap.set(user.nickname, user);
            return newMap;
          });
        }
      }
    });

    port.onDisconnect.addListener(() => {
      setIsConnected(false);
      portRef.current = null;
    });

    return () => {
      chrome.tabs.onUpdated.removeListener(handleTabUpdate);
      chrome.tabs.onActivated.removeListener(handleTabUpdate);
      if (portRef.current) {
        portRef.current.disconnect();
        portRef.current = null;
      }
    };
  }, [isDetecting, detectWords, isLivePage, checkLivePage]);

  const handleStartDetection = () => {
    if (!isLivePage) {
      alert(
        "라이브 페이지에서만 사용할 수 있습니다. chzzk 라이브 페이지를 열어주세요."
      );
      return;
    }

    if (!detectWords.trim()) {
      alert("감지할 단어를 입력해주세요!");
      return;
    }
    setIsDetecting(true);
    setDetectedUsers(new Map()); // 새로 시작할 때 리스트 초기화

    // background script에 감지 시작 알림 (Port를 통해)
    if (portRef.current) {
      portRef.current.postMessage({
        type: "START_DETECTION",
        words: detectWords
          .split(",")
          .map((w) => w.trim())
          .filter((w) => w.length > 0),
      });
    }
  };

  const handleStopDetection = () => {
    setIsDetecting(false);

    // background script에 감지 중지 알림 (Port를 통해)
    if (portRef.current) {
      portRef.current.postMessage({
        type: "STOP_DETECTION",
      });
    }
  };

  const handleClearList = () => {
    setDetectedUsers(new Map());
  };

  const handleRemoveUser = (nickname: string) => {
    setDetectedUsers((prev) => {
      const newMap = new Map(prev);
      newMap.delete(nickname);
      return newMap;
    });
  };

  const detectedUsersArray = Array.from(detectedUsers.values());

  return (
    <div className="test-component" style={{ padding: "20px", margin: 0 }}>
      <div className="test-component-header">
        <h3 className="test-component-title">채팅 감지</h3>
        {!isLivePage && (
          <div
            style={{
              marginTop: "8px",
              padding: "12px",
              background: "rgba(255, 68, 68, 0.15)",
              borderRadius: "4px",
              fontSize: "13px",
              color: "#ff4444",
              fontWeight: "500",
            }}
          >
            ⚠️ 라이브 페이지에서만 사용할 수 있습니다.
            <br />
            chzzk 라이브 페이지를 열어주세요.
          </div>
        )}
        {isLivePage && !isConnected && (
          <div
            style={{
              marginTop: "8px",
              padding: "8px",
              background: "rgba(255, 165, 0, 0.1)",
              borderRadius: "4px",
              fontSize: "12px",
              color: "#ffa500",
            }}
          >
            ⏳ 라이브 페이지 연결 중...
          </div>
        )}
        {isLivePage && isConnected && (
          <div
            style={{
              marginTop: "8px",
              padding: "8px",
              background: "rgba(74, 158, 255, 0.1)",
              borderRadius: "4px",
              fontSize: "12px",
              color: "#4a9eff",
            }}
          >
            ✅ 라이브 페이지 연결됨
          </div>
        )}
      </div>

      <div className="test-component-input-section">
        <label className="test-component-label">
          감지할 단어 (쉼표로 구분):
        </label>
        <input
          type="text"
          value={detectWords}
          onChange={(e) => setDetectWords(e.target.value)}
          placeholder="예: 안녕, 하이, ㅎㅇ"
          className="test-component-input"
          disabled={isDetecting}
        />
      </div>

      <div className="test-component-button-group">
        {!isDetecting ? (
          <button
            type="button"
            onClick={handleStartDetection}
            className="test-component-button test-component-button-start"
            disabled={!isLivePage || !isConnected}
          >
            감지 시작
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopDetection}
            className="test-component-button test-component-button-stop"
          >
            감지 중지
          </button>
        )}
        {detectedUsersArray.length > 0 && (
          <button
            type="button"
            onClick={handleClearList}
            className="test-component-button test-component-button-clear"
          >
            목록 초기화
          </button>
        )}
      </div>

      {isDetecting && (
        <div className="test-component-status">
          <span className="test-component-status-indicator"></span>
          감지 중... ({detectedUsersArray.length}명 감지됨)
        </div>
      )}

      {detectedUsersArray.length > 0 && (
        <div className="test-component-detected-list">
          <h4 className="test-component-list-title">
            감지된 사용자 ({detectedUsersArray.length}명)
          </h4>
          <div className="test-component-users">
            {detectedUsersArray.map((user, index) => (
              <div
                key={`${user.nickname}-${index}`}
                className="test-component-user-item"
              >
                <div className="test-component-user-header">
                  <span
                    className="test-component-user-nickname"
                    style={{ color: user.color }}
                  >
                    {user.nickname}
                  </span>
                  {user.badges.length > 0 && (
                    <span className="test-component-user-badges">
                      {user.badges.join(", ")}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveUser(user.nickname)}
                    className="test-component-remove-button"
                    title="제거"
                  >
                    ×
                  </button>
                </div>
                <div className="test-component-user-message">
                  {user.message}
                </div>
                <div className="test-component-user-time">
                  {new Date(user.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
