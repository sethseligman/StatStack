# NBA Career Points Challenge

This challenge tests players' knowledge of NBA players and their career point totals.

## Game Rules

- Players are presented with NBA teams one at a time
- For each team, they must guess an NBA player who played for that team
- The player's career points are added to their score
- The goal is to achieve the highest possible score by selecting high-scoring players
- Each player can only be used once per game

## Data Structure

The challenge uses the `nbaData.ts` file which contains:
- NBA player names and their career point totals
- Teams each player has played for
- Nickname mappings for popular players
- Validation functions to ensure players actually played for the specified teams

## Key Features

- **Nickname Support**: Players can use nicknames like "MJ", "Kobe", "Shaq", "King James"
- **Team Validation**: Ensures players actually played for the specified team
- **Historical Team Support**: Handles team name changes (e.g., SuperSonics → Thunder)
- **Fuzzy Matching**: Allows for partial name matches and handles typos

## Scoring

- Players are scored based on the career points of the NBA players they select
- Higher career point totals = higher scores
- The challenge includes both active and retired players
- Point totals range from 0 to over 40,000 points

## Example Players

- **LeBron James**: 40,017 points (Cavaliers, Heat, Lakers)
- **Kareem Abdul-Jabbar**: 38,387 points (Bucks, Lakers)
- **Karl Malone**: 36,928 points (Jazz, Lakers)
- **Kobe Bryant**: 33,643 points (Lakers)
- **Michael Jordan**: 32,292 points (Bulls, Wizards)




