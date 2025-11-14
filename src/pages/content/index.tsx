import { createRoot } from "react-dom/client";
import "./style.css";
import { editLivePage } from "../chzzk/live";
import { LAYOUT_WRAP } from "@src/shared/constants/class";
const div = document.createElement("div");
div.id = "__root";
document.body.appendChild(div);

const rootContainer = document.querySelector("#__root");
if (!rootContainer) throw new Error("Can't find Content root element");
const root = createRoot(rootContainer);
root.render(
  <div className="absolute bottom-0 left-0 text-lg text-black bg-amber-400 z-50">
    content script <span className="your-class">loaded</span>
  </div>
);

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
