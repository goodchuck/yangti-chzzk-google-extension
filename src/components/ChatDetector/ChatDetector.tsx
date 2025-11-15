import React from "react";
import "./ChatDetector.css";

interface DetectedUser {
  nickname: string;
  message: string;
  color: string;
  badges: string[];
  timestamp: number;
  detectedWords?: string[]; // 감지된 단어들 (선택적)
}

/**
 * 채팅 감지 컴포넌트 (팝업 형태)
 * 라이브 페이지에 직접 삽입되어 window 이벤트로 채팅 메시지 수신
 */
export default function ChatDetector() {
  const [detectWords, setDetectWords] = React.useState<string[]>([]);
  const [inputValue, setInputValue] = React.useState<string>("");
  const [isDetecting, setIsDetecting] = React.useState<boolean>(false);
  const [detectedUsers, setDetectedUsers] = React.useState<
    Map<string, DetectedUser>
  >(new Map());
  const [isMinimized, setIsMinimized] = React.useState<boolean>(false);
  const [position, setPosition] = React.useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // 채팅 메시지 이벤트 리스너
  React.useEffect(() => {
    const handleDetectedMessage = (event: CustomEvent<DetectedUser>) => {
      if (!isDetecting) return;

      const user = event.detail;

      // 메시지에 감지 단어가 포함되어 있는지 확인하고, 어떤 단어들이 매칭되었는지 찾기
      const matchedWords = detectWords.filter((word) =>
        user.message.toLowerCase().includes(word.toLowerCase())
      );

      if (matchedWords.length > 0) {
        setDetectedUsers((prev) => {
          const newMap = new Map(prev);
          // 같은 닉네임이면 최신 메시지와 감지된 단어들을 업데이트
          const existingUser = newMap.get(user.nickname);
          if (existingUser) {
            // 기존 감지된 단어들과 새로운 단어들을 합치기 (중복 제거)
            const existingWords = existingUser.detectedWords || [];
            const allDetectedWords = [
              ...new Set([...existingWords, ...matchedWords]),
            ];
            newMap.set(user.nickname, {
              ...user,
              detectedWords: allDetectedWords,
            });
          } else {
            newMap.set(user.nickname, {
              ...user,
              detectedWords: matchedWords,
            });
          }
          return newMap;
        });
      }
    };

    window.addEventListener(
      "chzzk-plus-detected-message",
      handleDetectedMessage as EventListener
    );

    return () => {
      window.removeEventListener(
        "chzzk-plus-detected-message",
        handleDetectedMessage as EventListener
      );
    };
  }, [isDetecting, detectWords]);

  // 드래그 핸들러
  const handleMouseDown = (e: React.MouseEvent) => {
    if (
      e.target instanceof HTMLElement &&
      e.target.closest(".chat-detector-header")
    ) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
  };

  React.useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragStart.x,
          y: e.clientY - dragStart.y,
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, dragStart]);

  const handleAddWord = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      const trimmedValue = inputValue.trim();
      if (!detectWords.includes(trimmedValue)) {
        setDetectWords([...detectWords, trimmedValue]);
        setInputValue("");
      }
    }
  };

  const handleRemoveWord = (wordToRemove: string) => {
    setDetectWords(detectWords.filter((word) => word !== wordToRemove));
  };

  const handleStartDetection = () => {
    if (detectWords.length === 0) {
      alert("감지할 단어를 입력해주세요!");
      return;
    }
    setIsDetecting(true);
    setDetectedUsers(new Map());
  };

  const handleStopDetection = () => {
    setIsDetecting(false);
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
    <div
      ref={containerRef}
      id="chzzk-chat-detector-popup"
      style={{
        position: "fixed",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 99999,
        minWidth: "400px",
        maxWidth: "500px",
        cursor: isDragging ? "grabbing" : "default",
      }}
    >
      <div className="chat-detector-popup">
        <div
          className="chat-detector-header"
          style={{
            padding: "12px 16px",
            background: "rgba(30, 30, 30, 0.98)",
            borderBottom: "2px solid #4a9eff",
            borderRadius: "8px 8px 0 0",
            cursor: "grab",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            userSelect: "none",
          }}
          onMouseDown={handleMouseDown}
        >
          <h3 className="chat-detector-title">채팅 감지</h3>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              style={{
                background: "transparent",
                border: "none",
                color: "#fff",
                cursor: "pointer",
                fontSize: "18px",
                padding: "4px 8px",
                lineHeight: 1,
              }}
              title={isMinimized ? "확대" : "최소화"}
            >
              {isMinimized ? "□" : "−"}
            </button>
            <button
              onClick={() => {
                const container = document.getElementById(
                  "chzzk-chat-detector-popup"
                );
                if (container) container.remove();
              }}
              style={{
                background: "transparent",
                border: "none",
                color: "#ff4444",
                cursor: "pointer",
                fontSize: "20px",
                padding: "4px 8px",
                lineHeight: 1,
              }}
              title="닫기"
            >
              ×
            </button>
          </div>
        </div>

        {!isMinimized && (
          <div className="chat-detector-content">
            <div className="chat-detector-input-section">
              <label className="chat-detector-label">
                감지할 단어 (엔터로 추가):
              </label>
              <div className="chat-detector-tags-container">
                {detectWords.map((word, index) => (
                  <span key={index} className="chat-detector-tag">
                    {word}
                    {!isDetecting && (
                      <button
                        type="button"
                        onClick={() => handleRemoveWord(word)}
                        className="chat-detector-tag-remove"
                        title="제거"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
                {!isDetecting && (
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleAddWord}
                    placeholder="단어 입력 후 엔터"
                    className="chat-detector-input chat-detector-input-inline"
                  />
                )}
              </div>
            </div>

            <div className="chat-detector-button-group">
              {!isDetecting ? (
                <button
                  type="button"
                  onClick={handleStartDetection}
                  className="chat-detector-button chat-detector-button-start"
                >
                  감지 시작
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopDetection}
                  className="chat-detector-button chat-detector-button-stop"
                >
                  감지 중지
                </button>
              )}
              {detectedUsersArray.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearList}
                  className="chat-detector-button chat-detector-button-clear"
                >
                  목록 초기화
                </button>
              )}
            </div>

            {isDetecting && (
              <div className="chat-detector-status">
                <span className="chat-detector-status-indicator"></span>
                감지 중... ({detectedUsersArray.length}명 감지됨)
              </div>
            )}

            {detectedUsersArray.length > 0 && (
              <div className="chat-detector-detected-list">
                <h4 className="chat-detector-list-title">
                  감지된 사용자 ({detectedUsersArray.length}명)
                </h4>
                <div className="chat-detector-users-scroll">
                  {detectedUsersArray.map((user, index) => (
                    <div
                      key={`${user.nickname}-${index}`}
                      className="chat-detector-user-item"
                    >
                      <div className="chat-detector-user-header">
                        <span
                          className="chat-detector-user-nickname"
                          style={{ color: user.color }}
                        >
                          {user.nickname}
                        </span>
                        {user.badges.length > 0 && (
                          <span className="chat-detector-user-badges">
                            {user.badges.join(", ")}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveUser(user.nickname)}
                          className="chat-detector-remove-button"
                          title="제거"
                        >
                          ×
                        </button>
                      </div>
                      <div className="chat-detector-user-message">
                        {user.message}
                      </div>
                      {user.detectedWords && user.detectedWords.length > 0 && (
                        <div className="chat-detector-detected-words">
                          <span className="chat-detector-detected-label">
                            감지 단어:
                          </span>
                          <div className="chat-detector-detected-words-list">
                            {user.detectedWords.map((word, wordIndex) => (
                              <span
                                key={wordIndex}
                                className="chat-detector-detected-word-badge"
                              >
                                {word}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="chat-detector-user-time">
                        {new Date(user.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
