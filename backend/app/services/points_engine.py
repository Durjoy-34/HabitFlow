import math

BASE_CHECKIN_POINTS = 10
STREAK_BONUS_CAP = 30
WEEKLY_CONSISTENCY_BONUS = 20

def calculate_checkin_points(current_streak: int, is_weekly_goal_met: bool = False) -> int:
    streak_bonus = min(current_streak, STREAK_BONUS_CAP)
    points = BASE_CHECKIN_POINTS + streak_bonus
    if is_weekly_goal_met:
        points += WEEKLY_CONSISTENCY_BONUS
    return points

def calculate_level(total_points: int) -> int:
    if total_points <= 0:
        return 1
    # Level formula: level 1 at 0, level 2 at 50, level 3 at 200, level 4 at 450...
    return max(1, int(math.sqrt(total_points / 50.0)) + 1)

def points_for_next_level(current_level: int) -> int:
    # Points required to reach level (current_level + 1)
    target_level = current_level + 1
    return 50 * ((target_level - 1) ** 2)
