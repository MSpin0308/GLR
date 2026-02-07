import React from 'react';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

class PageErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error(`[${this.props.pageName || 'Page'} Error]:`, error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <MissionLayout>
          <div className="flex items-center justify-center h-[60vh]">
            <div className="max-w-md w-full text-center">
              <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                <AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
              
              <h2 className="text-xl font-bold text-white mb-2">
                {this.props.pageName || 'Page'} Error
              </h2>
              <p className="text-white/60 mb-6">
                Something went wrong loading this page. This might be a temporary issue.
              </p>
              
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <div className="mb-6 p-4 rounded-lg bg-black/30 border border-white/10 text-left overflow-auto max-h-32">
                  <p className="text-red-400 text-sm font-mono">{this.state.error.toString()}</p>
                </div>
              )}
              
              <div className="flex gap-3 justify-center">
                <Button
                  onClick={this.handleRetry}
                  className="bg-white/10 hover:bg-white/20 text-white"
                  data-testid="page-error-retry-btn"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Try Again
                </Button>
                <Button
                  onClick={() => window.location.href = '/'}
                  className="bg-blue-600 hover:bg-blue-500"
                  data-testid="page-error-home-btn"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Dashboard
                </Button>
              </div>
            </div>
          </div>
        </MissionLayout>
      );
    }

    return this.props.children;
  }
}

export default PageErrorBoundary;
