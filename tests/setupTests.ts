import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// globals:false 下 testing-library 不自动注册 cleanup，手动挂 afterEach 防 DOM 跨用例污染
afterEach(() => {
  cleanup();
  // MessagePlugin 的 portal 容器独立于组件树，cleanup 不会移除，手动清
  document.querySelectorAll('.t-message__list').forEach((el) => el.remove());
});

// jsdom 缺失的 API 兜底（TDesign Table 依赖 ResizeObserver）
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (!window.ResizeObserver) {
  window.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}
