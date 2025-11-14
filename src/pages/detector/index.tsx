import React from 'react';
import { createRoot } from 'react-dom/client';
import '@pages/detector/index.css';
import '@assets/styles/tailwind.css';
import Detector from '@pages/detector/Detector';

function init() {
  const rootContainer = document.querySelector("#__root");
  if (!rootContainer) throw new Error("Can't find Detector root element");
  const root = createRoot(rootContainer);
  root.render(<Detector />);
}

init();

