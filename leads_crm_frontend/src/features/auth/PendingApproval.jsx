import { useCallback, useEffect, useState } from "react";
import { Clock, LogOut, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/auth/useAuth";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const POLL_MS = 20 * 1000;

export default function PendingApprovalPage() {
  const { user, refreshUser, logout } = useAuth();
  const [checking, setChecking] = useState(false);

  const check = useCallback(
    async ({ manual = false } = {}) => {
      setChecking(true);
      try {
        const updated = await refreshUser();
        if (updated.isApproved) {
          toast.success("Your account has been approved. Welcome!");
        } else if (manual) {
          toast.info("Still waiting for approval");
        }
      } catch (error) {
        if (error?.response?.status === 401) {
          // The account no longer exists or the session ended
          toast.error(
            "Your session ended. If your signup was not approved, you can sign up again.",
          );
        } else if (manual) {
          toast.error(getErrorMessage(error));
        }
      } finally {
        setChecking(false);
      }
    },
    [refreshUser],
  );

  // Check automatically; once approved, the app takes over by itself
  useEffect(() => {
    const id = setInterval(() => check(), POLL_MS);
    return () => clearInterval(id);
  }, [check]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Waiting for approval</CardTitle>
          <CardDescription>
            Hi {user?.name}, your account ({user?.email}) has been created. An
            admin needs to approve it before you can use Leads CRM.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            This page checks automatically. You&apos;ll be notified here as soon
            as you&apos;re approved.
          </p>
          <div className="flex justify-center gap-2">
            <Button
              variant="outline"
              onClick={() => check({ manual: true })}
              disabled={checking}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${checking ? "animate-spin" : ""}`}
              />
              Check status
            </Button>
            <Button variant="ghost" onClick={logout}>
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
