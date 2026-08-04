import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type AppErrorBoundaryProps = {
  children: React.ReactNode;
};

type AppErrorBoundaryState = {
  hasError: boolean;
  error?: Error;
};

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error) {
    // Keep a breadcrumb for debugging when users report "white screen".
    try {
      localStorage.setItem(
        "app_last_error",
        JSON.stringify({
          message: error.message,
          stack: error.stack,
          at: new Date().toISOString(),
        })
      );
    } catch {
      // ignore
    }

    // Still log to console for devtools
    // eslint-disable-next-line no-console
    console.error("App crashed:", error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearError = () => {
    this.setState({ hasError: false, error: undefined });
  };

  private handleCopyDetails = async () => {
    const details = {
      message: this.state.error?.message,
      stack: this.state.error?.stack,
      lastError: (() => {
        try {
          return JSON.parse(localStorage.getItem("app_last_error") || "null");
        } catch {
          return null;
        }
      })(),
    };

    try {
      await navigator.clipboard.writeText(JSON.stringify(details, null, 2));
    } catch {
      // ignore
    }
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle>Something went wrong</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              The app hit an unexpected error. This is what was causing the blank
              screen. You can reload, or copy the details and send them to me.
            </p>

            {this.state.error?.message && (
              <div className="rounded-md border p-3">
                <p className="text-sm font-medium">Error</p>
                <p className="text-sm text-muted-foreground break-words">
                  {this.state.error.message}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button onClick={this.handleReload}>Reload</Button>
              <Button variant="outline" onClick={this.handleClearError}>
                Try again
              </Button>
              <Button variant="outline" onClick={this.handleCopyDetails}>
                Copy details
              </Button>
            </div>

            {this.state.error?.stack && (
              <details className="rounded-md border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  Technical details
                </summary>
                <pre className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">
                  {this.state.error.stack}
                </pre>
              </details>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }
}
