import { useEffect } from "react";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import { useToast } from "@/hooks/use-toast";

export default function AchievementToast() {
  const { latestUnlock, clearLatestUnlock, currentLevel } = useInvestorProfile();
  const { toast } = useToast();

  useEffect(() => {
    if (!latestUnlock) return;

    toast({
      title: `${latestUnlock.icon} Achievement Unlocked!`,
      description: (
        <div>
          <div className="font-semibold">{latestUnlock.title}</div>
          <div className="text-sm text-muted-foreground">{latestUnlock.description}</div>
          {latestUnlock.xp > 0 && (
            <div className="text-xs text-emerald-600 font-semibold mt-1">+{latestUnlock.xp} XP earned</div>
          )}
        </div>
      ) as any,
      duration: 4000,
    });

    clearLatestUnlock();
  }, [latestUnlock, clearLatestUnlock, toast]);

  return null;
}
