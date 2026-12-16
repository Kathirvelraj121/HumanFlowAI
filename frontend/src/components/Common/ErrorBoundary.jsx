import { Component } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("UI error:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto mt-24 max-w-md rounded-[20px] border border-border bg-surface p-8 text-center shadow-soft">
        <h2 className="text-lg font-semibold">This page hit an error</h2>
        <p className="mt-2 text-sm text-muted-foreground">{String(this.state.error.message || this.state.error)}</p>
        <Button className="mt-6" onClick={() => { this.setState({ error: null }); window.location.reload(); }}>
          <RefreshCw /> Reload page
        </Button>
      </div>
    );
  }
}
