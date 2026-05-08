import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Dashboard] Render error:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '40px 32px', fontFamily: 'system-ui, sans-serif' }}>
          <div style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderLeft: '4px solid #dc2626',
            borderRadius: 12,
            padding: '24px 28px',
            maxWidth: 800,
          }}>
            <h2 style={{ margin: '0 0 8px', color: '#dc2626', fontSize: '1.1rem' }}>
              Erro ao renderizar o dashboard
            </h2>
            <p style={{ margin: '0 0 16px', color: '#374151', fontSize: '0.875rem' }}>
              {this.state.error.message}
            </p>
            <pre style={{
              background: '#fff1f2',
              border: '1px solid #fecaca',
              borderRadius: 8,
              padding: 16,
              overflow: 'auto',
              fontSize: '0.75rem',
              color: '#7f1d1d',
              margin: 0,
              maxHeight: 300,
            }}>
              {this.state.error.stack}
            </pre>
            <button
              style={{
                marginTop: 16,
                padding: '8px 16px',
                background: '#dc2626',
                color: 'white',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
              onClick={() => this.setState({ error: null })}
            >
              Tentar novamente
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
