import { Component, type ReactNode } from 'react';
import { Box } from 'lucide-react';

export function SceneLoading() {
  return (
    <div className="scene-load-state" role="status">
      <Box size={28} strokeWidth={1.5} aria-hidden="true" />
      <p>正在准备 3D 分子视图…</p>
    </div>
  );
}

export class SceneLoadBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback) return this.props.fallback;
    return (
      <div className="scene-load-state" role="alert">
        <Box size={28} strokeWidth={1.5} aria-hidden="true" />
        <p>3D 分子视图载入失败，仍可查看反应解析。</p>
        <button type="button" className="workspace-button" onClick={() => window.location.reload()}>重载页面</button>
      </div>
    );
  }
}
