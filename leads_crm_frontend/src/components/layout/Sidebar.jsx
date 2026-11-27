import { NavLink } from "react-router-dom";
import { Target, ListChecks, UserCog, LogOut } from "lucide-react";
import { useAuth } from "@/auth/useAuth";
import { useUsers } from "@/features/users/hooks/useUsers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { to: "/leads", label: "Leads", icon: Target },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/users", label: "Users", icon: UserCog, adminOnly: true },
];

// onNavigate lets the mobile drawer close itself when a link is clicked
export default function Sidebar({ onNavigate }) {
  const { isAdmin, logout } = useAuth();

  // Admins see how many signups are waiting (re-checked every 30 seconds)
  const { data } = useUsers({ enabled: isAdmin, refetchInterval: 30 * 1000 });
  const pendingCount = (data?.users ?? []).filter(
    (u) => u.isApproved === false,
  ).length;

  const handleLogout = () => {
    onNavigate?.();
    logout();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Target className="h-4 w-4" />
        </div>
        <span className="font-semibold">Leads CRM</span>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {links
          .filter((link) => !link.adminOnly || isAdmin)
          .map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
              {to === "/users" && pendingCount > 0 && (
                <span className="ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-xs font-medium text-white">
                  {pendingCount}
                </span>
              )}
            </NavLink>
          ))}
      </nav>

      <div className="border-t p-3">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Log out
        </Button>
      </div>
    </div>
  );
}
