import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
      <p className="text-5xl font-bold">404</p>
      <p className="text-muted-foreground">This page doesn&apos;t exist.</p>
      <Link to="/leads" className={buttonVariants()}>
        Go to leads
      </Link>
    </div>
  );
}
