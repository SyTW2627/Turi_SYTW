export interface IBadge {
  _id: string;
  name: string;
  description: string;
  iconUrl: string;
}

export interface IUserProfile {
  _id: string;
  username: string;
  avatarUrl?: string;
  email: string;
  role: 'tourist' | 'admin' | 'business';
  level: number;
  xp: number;
  nextLevelXp: number;
  rankName: string;
  islandRanking: number;
  consecutiveDays: number;
  visitedMunicipalities: string[];
  unlockedBadges: IBadge[];
  coins: number;
}