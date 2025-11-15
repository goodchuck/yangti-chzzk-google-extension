import React from "react";
import ReactDOM from "react-dom/client";

/**
 * 컴포넌트 마운트 관리 유틸리티
 * 싱글톤 패턴으로 컴포넌트를 관리하여 중복 마운트 방지
 */
class ComponentManager {
  private mountedComponents: Map<string, ReactDOM.Root> = new Map();

  /**
   * 컴포넌트를 마운트 (이미 마운트되어 있으면 무시)
   * @param id 고유 ID
   * @param container 마운트할 컨테이너
   * @param component React 컴포넌트
   */
  mountComponent(
    id: string,
    container: HTMLElement,
    component: () => JSX.Element
  ): boolean {
    // 이미 마운트되어 있으면 무시
    if (this.mountedComponents.has(id)) {
      console.warn(`[ComponentManager] ${id}는 이미 마운트되어 있습니다.`);
      return false;
    }

    // React 컴포넌트 마운트
    const root = ReactDOM.createRoot(container);
    root.render(React.createElement(component));
    this.mountedComponents.set(id, root);

    console.log(`[ComponentManager] ${id} 마운트 완료`);
    return true;
  }

  /**
   * 컴포넌트 언마운트
   * @param id 고유 ID
   */
  unmountComponent(id: string): boolean {
    const root = this.mountedComponents.get(id);
    if (!root) {
      return false;
    }

    root.unmount();
    this.mountedComponents.delete(id);
    console.log(`[ComponentManager] ${id} 언마운트 완료`);
    return true;
  }

  /**
   * 컴포넌트가 마운트되어 있는지 확인
   */
  isMounted(id: string): boolean {
    return this.mountedComponents.has(id);
  }

  /**
   * 모든 컴포넌트 언마운트
   */
  unmountAll(): void {
    this.mountedComponents.forEach((root, id) => {
      root.unmount();
      console.log(`[ComponentManager] ${id} 언마운트 완료`);
    });
    this.mountedComponents.clear();
  }
}

export const componentManager = new ComponentManager();

