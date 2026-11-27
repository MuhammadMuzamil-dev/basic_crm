import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ fullScreen = false }) {
  const spinner = (
    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        {spinner}
      </div>
    );
  }
  return <div className="flex items-center justify-center p-8">{spinner}</div>;
}
