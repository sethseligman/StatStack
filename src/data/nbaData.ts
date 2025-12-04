import type { BasePlayerData } from '../core/types/challenge';

export interface NBAData extends BasePlayerData {
  points: number;
  teams: string[];
}

// Nickname mappings for NBA players
const NBA_NICKNAMES: Record<string, string> = {
  "King James": "LeBron James",
  "LBJ": "LeBron James",
  "The King": "LeBron James",
  
  "MJ": "Michael Jordan",
  "His Airness": "Michael Jordan",
  "The GOAT": "Michael Jordan",
  
  "Kobe": "Kobe Bryant",
  "The Black Mamba": "Kobe Bryant",
  "Mamba": "Kobe Bryant",
  
  "The Mailman": "Karl Malone",
  "The Glove": "Gary Payton",
  "The Answer": "Allen Iverson",
  "AI": "Allen Iverson",
  
  "The Dream": "Hakeem Olajuwon",
  "The Admiral": "David Robinson",
  "The Big Fundamental": "Tim Duncan",
  "TD": "Tim Duncan",
  
  "Shaq": "Shaquille O'Neal",
  "The Big Diesel": "Shaquille O'Neal",
  "The Big Aristotle": "Shaquille O'Neal",
  
  "The Truth": "Paul Pierce",
  "The Big Ticket": "Kevin Garnett",
  "KG": "Kevin Garnett",
  
  "The Worm": "Dennis Rodman",
  "The Human Highlight Film": "Dominique Wilkins",
  
  "Magic": "Magic Johnson",
  "The Logo": "Jerry West",
  "The Big O": "Oscar Robertson",
  
  "Dr. J": "Julius Erving",
  "The Iceman": "George Gervin",
  "The Pearl": "Earl Monroe",
  
  "The Chief": "Robert Parish",
  "The Hick from French Lick": "Larry Bird",
  "Larry Legend": "Larry Bird",
  
  "The Microwave": "Vinnie Johnson"
};

// Function to find closest match
export const findClosestMatch = (input: string): string | null => {
  const normalizedInput = input.toLowerCase().replace(/'/g, '');

  // Check for nickname match (case-insensitive, exact)
  const nicknameEntry = Object.entries(NBA_NICKNAMES).find(([nickname]) => nickname.toLowerCase() === normalizedInput);
  if (nicknameEntry) {
    return nicknameEntry[1];
  }

  // First try exact match
  if (nbaDatabase[input]) {
    return input;
  }

  // Then try match without apostrophes
  const matches = Object.keys(nbaDatabase).filter(name => {
    const normalizedName = name.toLowerCase().replace(/'/g, '');
    return normalizedName === normalizedInput;
  });

  if (matches.length === 1) {
    return matches[0];
  }

  // If no exact match, try fuzzy matching
  const fuzzyMatches = Object.keys(nbaDatabase).filter(name => {
    const normalizedName = name.toLowerCase().replace(/'/g, '');
    return normalizedName.includes(normalizedInput) || normalizedInput.includes(normalizedName);
  });

  if (fuzzyMatches.length === 1) {
    return fuzzyMatches[0];
  }

  return null;
};

export const nbaDatabase: Record<string, NBAData> = {
  // 38,000+ Points
  "LeBron James": {
    name: "LeBron James",
    points: 40017,
    teams: ["Cavaliers", "Heat", "Lakers"]
  },

  // 30,000+ Points
  "Kareem Abdul-Jabbar": {
    name: "Kareem Abdul-Jabbar",
    points: 38387,
    teams: ["Bucks", "Lakers"]
  },
  "Karl Malone": {
    name: "Karl Malone",
    points: 36928,
    teams: ["Jazz", "Lakers"]
  },

  // 25,000+ Points
  "Kobe Bryant": {
    name: "Kobe Bryant",
    points: 33643,
    teams: ["Lakers"]
  },
  "Michael Jordan": {
    name: "Michael Jordan",
    points: 32292,
    teams: ["Bulls", "Wizards"]
  },
  "Dirk Nowitzki": {
    name: "Dirk Nowitzki",
    points: 31560,
    teams: ["Mavericks"]
  },
  "Wilt Chamberlain": {
    name: "Wilt Chamberlain",
    points: 31419,
    teams: ["Warriors", "76ers", "Lakers"]
  },
  "Shaquille O'Neal": {
    name: "Shaquille O'Neal",
    points: 28596,
    teams: ["Magic", "Lakers", "Heat", "Suns", "Cavaliers", "Celtics"]
  },

  // 20,000+ Points
  "Moses Malone": {
    name: "Moses Malone",
    points: 27409,
    teams: ["Bulls", "Rockets", "76ers", "Bucks", "Hawks", "Spurs"]
  },
  "Elvin Hayes": {
    name: "Elvin Hayes",
    points: 27313,
    teams: ["Rockets", "Bullets"]
  },
  "Hakeem Olajuwon": {
    name: "Hakeem Olajuwon",
    points: 26946,
    teams: ["Rockets", "Raptors"]
  },
  "Kevin Garnett": {
    name: "Kevin Garnett",
    points: 26071,
    teams: ["Timberwolves", "Celtics", "Nets"]
  },
  "Paul Pierce": {
    name: "Paul Pierce",
    points: 26397,
    teams: ["Celtics", "Nets", "Wizards", "Clippers"]
  },
  "John Havlicek": {
    name: "John Havlicek",
    points: 26395,
    teams: ["Celtics"]
  },
  "Tim Duncan": {
    name: "Tim Duncan",
    points: 26496,
    teams: ["Spurs"]
  },
  "Dominique Wilkins": {
    name: "Dominique Wilkins",
    points: 26668,
    teams: ["Hawks", "Clippers", "Celtics", "Spurs", "Magic"]
  },
  "Oscar Robertson": {
    name: "Oscar Robertson",
    points: 26710,
    teams: ["Royals", "Bucks"]
  },
  "Jerry West": {
    name: "Jerry West",
    points: 25192,
    teams: ["Lakers"]
  },

  // 15,000+ Points
  "Reggie Miller": {
    name: "Reggie Miller",
    points: 25279,
    teams: ["Pacers"]
  },
  "Alex English": {
    name: "Alex English",
    points: 25613,
    teams: ["Bucks", "Pacers", "Nuggets", "Mavericks"]
  },
  "Carmelo Anthony": {
    name: "Carmelo Anthony",
    points: 28289,
    teams: ["Nuggets", "Knicks", "Thunder", "Rockets", "Trail Blazers", "Lakers"]
  },
  "Vince Carter": {
    name: "Vince Carter",
    points: 25728,
    teams: ["Raptors", "Nets", "Magic", "Suns", "Mavericks", "Grizzlies", "Kings", "Hawks"]
  },
  "Ray Allen": {
    name: "Ray Allen",
    points: 24505,
    teams: ["Bucks", "SuperSonics", "Celtics", "Heat"]
  },
  "Allen Iverson": {
    name: "Allen Iverson",
    points: 24368,
    teams: ["76ers", "Nuggets", "Pistons", "Grizzlies"]
  },
  "Charles Barkley": {
    name: "Charles Barkley",
    points: 23757,
    teams: ["76ers", "Suns", "Rockets"]
  },
  "Robert Parish": {
    name: "Robert Parish",
    points: 23334,
    teams: ["Warriors", "Celtics", "Hornets", "Bulls"]
  },
  "Adrian Dantley": {
    name: "Adrian Dantley",
    points: 23177,
    teams: ["Braves", "Lakers", "Jazz", "Pistons", "Mavericks", "Bucks"]
  },
  "Elgin Baylor": {
    name: "Elgin Baylor",
    points: 23149,
    teams: ["Lakers"]
  },

  // 10,000+ Points
  "Larry Bird": {
    name: "Larry Bird",
    points: 21791,
    teams: ["Celtics"]
  },
  "Hal Greer": {
    name: "Hal Greer",
    points: 21586,
    teams: ["Nationals", "76ers"]
  },
  "Walt Bellamy": {
    name: "Walt Bellamy",
    points: 20941,
    teams: ["Packers", "Knicks", "Pistons", "Hawks", "Jazz"]
  },
  "Bob Pettit": {
    name: "Bob Pettit",
    points: 20880,
    teams: ["Hawks"]
  },
  "David Robinson": {
    name: "David Robinson",
    points: 20790,
    teams: ["Spurs"]
  },
  "George Gervin": {
    name: "George Gervin",
    points: 20708,
    teams: ["Spurs", "Bulls"]
  },
  "Mitch Richmond": {
    name: "Mitch Richmond",
    points: 20497,
    teams: ["Warriors", "Kings", "Wizards", "Lakers"]
  },
  "Tom Chambers": {
    name: "Tom Chambers",
    points: 20049,
    teams: ["Clippers", "SuperSonics", "Suns", "Jazz", "Hornets", "76ers"]
  },

  // Active Players (10,000+ Points)
  "Kevin Durant": {
    name: "Kevin Durant",
    points: 28610,
    teams: ["SuperSonics", "Thunder", "Warriors", "Nets", "Suns"]
  },
  "James Harden": {
    name: "James Harden",
    points: 25576,
    teams: ["Thunder", "Rockets", "Nets", "76ers", "Clippers"]
  },
  "Russell Westbrook": {
    name: "Russell Westbrook",
    points: 25098,
    teams: ["Thunder", "Rockets", "Wizards", "Lakers", "Clippers"]
  },
  "Stephen Curry": {
    name: "Stephen Curry",
    points: 23250,
    teams: ["Warriors"]
  },
  "Chris Paul": {
    name: "Chris Paul",
    points: 22136,
    teams: ["Hornets", "Clippers", "Rockets", "Thunder", "Suns", "Warriors"]
  },
  "Damian Lillard": {
    name: "Damian Lillard",
    points: 20052,
    teams: ["Trail Blazers", "Bucks"]
  },
  "DeMar DeRozan": {
    name: "DeMar DeRozan",
    points: 23472,
    teams: ["Raptors", "Spurs", "Bulls"]
  },
  "LaMarcus Aldridge": {
    name: "LaMarcus Aldridge",
    points: 20558,
    teams: ["Trail Blazers", "Spurs", "Nets"]
  },
  "Blake Griffin": {
    name: "Blake Griffin",
    points: 14343,
    teams: ["Clippers", "Pistons", "Nets", "Celtics"]
  },
  "Dwight Howard": {
    name: "Dwight Howard",
    points: 19485,
    teams: ["Magic", "Lakers", "Rockets", "Hawks", "Hornets", "Wizards", "76ers"]
  },

  // More Active Players
  "Anthony Davis": {
    name: "Anthony Davis",
    points: 16847,
    teams: ["Hornets", "Pelicans", "Lakers"]
  },
  "Giannis Antetokounmpo": {
    name: "Giannis Antetokounmpo",
    points: 18628,
    teams: ["Bucks"]
  },
  "Joel Embiid": {
    name: "Joel Embiid",
    points: 12734,
    teams: ["76ers"]
  },
  "Nikola Jokic": {
    name: "Nikola Jokic",
    points: 14047,
    teams: ["Nuggets"]
  },
  "Luka Doncic": {
    name: "Luka Doncic",
    points: 10867,
    teams: ["Mavericks"]
  },
  "Jayson Tatum": {
    name: "Jayson Tatum",
    points: 11286,
    teams: ["Celtics"]
  },
  "Devin Booker": {
    name: "Devin Booker",
    points: 14025,
    teams: ["Suns"]
  },
  "Donovan Mitchell": {
    name: "Donovan Mitchell",
    points: 12006,
    teams: ["Jazz", "Cavaliers"]
  },
  "Trae Young": {
    name: "Trae Young",
    points: 10276,
    teams: ["Hawks"]
  },
  "Ja Morant": {
    name: "Ja Morant",
    points: 8084,
    teams: ["Grizzlies"]
  },

  // Historical Players
  "Julius Erving": {
    name: "Julius Erving",
    points: 30026,
    teams: ["76ers", "Nets"]
  },
  "Earl Monroe": {
    name: "Earl Monroe",
    points: 17454,
    teams: ["Bullets", "Knicks"]
  },
  "Dave Bing": {
    name: "Dave Bing",
    points: 18327,
    teams: ["Pistons", "Bullets", "Celtics"]
  },
  "Pete Maravich": {
    name: "Pete Maravich",
    points: 15948,
    teams: ["Hawks", "Jazz", "Celtics"]
  },
  "Rick Barry": {
    name: "Rick Barry",
    points: 18395,
    teams: ["Warriors", "Nets", "Rockets"]
  },
  "Nate Archibald": {
    name: "Nate Archibald",
    points: 16481,
    teams: ["Royals", "Kings", "Celtics", "Bucks"]
  },
  "Bob Lanier": {
    name: "Bob Lanier",
    points: 19248,
    teams: ["Pistons", "Bucks"]
  },
  "Wes Unseld": {
    name: "Wes Unseld",
    points: 10624,
    teams: ["Bullets"]
  },
  "Bill Walton": {
    name: "Bill Walton",
    points: 6215,
    teams: ["Trail Blazers", "Clippers", "Celtics"]
  },
  
  // More Historical Players
  "Magic Johnson": {
    name: "Magic Johnson",
    points: 17707,
    teams: ["Lakers"]
  },
  "Isiah Thomas": {
    name: "Isiah Thomas",
    points: 18822,
    teams: ["Pistons"]
  },
  "John Stockton": {
    name: "John Stockton",
    points: 19711,
    teams: ["Jazz"]
  },
  "Patrick Ewing": {
    name: "Patrick Ewing",
    points: 24815,
    teams: ["Knicks", "SuperSonics", "Magic"]
  },
  "Scottie Pippen": {
    name: "Scottie Pippen",
    points: 18940,
    teams: ["Bulls", "Rockets", "Trail Blazers"]
  },
  
  // More Active Players
  "Bradley Beal": {
    name: "Bradley Beal",
    points: 15516,
    teams: ["Wizards", "Suns"]
  },
  "Kyle Lowry": {
    name: "Kyle Lowry",
    points: 15183,
    teams: ["Grizzlies", "Rockets", "Raptors", "Heat"]
  },
  "Gordon Hayward": {
    name: "Gordon Hayward",
    points: 13032,
    teams: ["Jazz", "Celtics", "Hornets", "Thunder"]
  },
  "Mike Conley": {
    name: "Mike Conley",
    points: 14336,
    teams: ["Grizzlies", "Jazz", "Timberwolves"]
  },
  "Al Horford": {
    name: "Al Horford",
    points: 13947,
    teams: ["Hawks", "Celtics", "76ers", "Thunder"]
  },
  "DeAndre Jordan": {
    name: "DeAndre Jordan",
    points: 10020,
    teams: ["Clippers", "Mavericks", "Knicks", "Nets", "Lakers", "76ers", "Nuggets"]
  },
  "Rudy Gay": {
    name: "Rudy Gay",
    points: 17142,
    teams: ["Grizzlies", "Raptors", "Kings", "Spurs", "Jazz", "Warriors"]
  },
  "Jeff Green": {
    name: "Jeff Green",
    points: 12331,
    teams: ["SuperSonics", "Thunder", "Celtics", "Grizzlies", "Clippers", "Magic", "Cavaliers", "Rockets", "Jazz", "Nuggets"]
  },
  "Thaddeus Young": {
    name: "Thaddeus Young",
    points: 12066,
    teams: ["76ers", "Timberwolves", "Nets", "Bulls", "Pacers", "Spurs", "Raptors"]
  },
  "Taj Gibson": {
    name: "Taj Gibson",
    points: 8234,
    teams: ["Bulls", "Thunder", "Timberwolves", "Knicks", "Wizards"]
  }
};

// Function to normalize team names
export const normalizeTeamName = (team: string): string => {
  // Remove city/state prefix and just keep the team name
  const parts = team.split(' ');
  return parts[parts.length - 1];
};

// Function to handle historical team transitions
export const areTeamsHistoricallyLinked = (team1: string, team2: string): boolean => {
  const normalizedTeam1 = normalizeTeamName(team1);
  const normalizedTeam2 = normalizeTeamName(team2);

  // Check direct match
  if (normalizedTeam1 === normalizedTeam2) return true;

  // Check historical links (only actual name changes)
  const historicalLinks: { [key: string]: string } = {
    'Thunder': 'SuperSonics',
    'Pelicans': 'Hornets',
    'Wizards': 'Bullets',
    'Kings': 'Royals',
    'Nets': 'Nets'
  };

  return (historicalLinks[normalizedTeam1] === normalizedTeam2 || 
          historicalLinks[normalizedTeam2] === normalizedTeam1);
};

export function validateNBA(playerName: string, team: string | null): NBAData | null {
  if (!team) return null;
  // Try to find the closest match for the player name
  const matchedName = findClosestMatch(playerName);
  if (!matchedName) return null;
  
  const player = nbaDatabase[matchedName];
  if (!player) return null;
  
  // Normalize team names for comparison
  const normalizedCurrentTeam = normalizeTeamName(team);
  const normalizedPlayerTeams = player.teams.map(normalizeTeamName);
  
  // Check if any of the player's teams match historically with the current team
  const isTeamMatch = normalizedPlayerTeams.some(playerTeam => 
    areTeamsHistoricallyLinked(playerTeam, normalizedCurrentTeam));
  
  if (!isTeamMatch) return null;
  
  return player;
}

// Function to format NBA player display name
export function formatNBADisplayName(input: string, fullName: string): string {
  const normalizedInput = input.toLowerCase().trim();
  
  // If input is a recognized nickname, show "Full Name / 'Nickname'"
  const nicknameEntry = Object.entries(NBA_NICKNAMES).find(([nickname]) => 
    nickname.toLowerCase() === normalizedInput
  );
  if (nicknameEntry) {
    return `${fullName} / '${nicknameEntry[0]}'`;
  }
  
  // If input is a last name, just show the full name
  const lastNameMatch = Object.entries(nbaDatabase).find(([fullName]) => {
    const lastName = fullName.split(' ').pop()?.toLowerCase();
    return lastName === normalizedInput;
  });
  if (lastNameMatch) {
    return lastNameMatch[0];
  }

  // For exact matches, show full name only
  if (normalizedInput === fullName.toLowerCase()) {
    return fullName;
  }

  // For any other case, show the full name
  return fullName;
}

export function findHighestScoringNBA(team: string | null, usedPlayers: string[]): NBAData | null {
  if (!team) return null;
  
  let highestPlayer: NBAData | null = null;
  let highestPoints = -1;

  for (const [name, data] of Object.entries(nbaDatabase)) {
    if (data.teams.includes(team) && !usedPlayers.includes(name)) {
      if (data.points > highestPoints) {
        highestPoints = data.points;
        highestPlayer = data;
      }
    }
  }

  return highestPlayer;
}

// Function to find matching NBA players based on input text
export function findMatchingNBAPlayers(input: string, team: string | null, usedPlayers: string[]): { name: string; points: number }[] {
  const normalizedInput = input.toLowerCase().trim();
  if (!normalizedInput || !team) return [];

  const normalizedTeam = normalizeTeamName(team);
  
  return Object.entries(nbaDatabase)
    .filter(([name, data]) => {
      // Skip if player is already used
      if (usedPlayers.includes(name)) return false;
      
      // Skip if player has 0 points
      if (data.points === 0) return false;
      
      // Check if player played for this team
      const normalizedPlayerTeams = data.teams.map(normalizeTeamName);
      if (!normalizedPlayerTeams.includes(normalizedTeam)) return false;
      
      // Check if name matches input
      const normalizedName = name.toLowerCase();
      return normalizedName.includes(normalizedInput);
    })
    .map(([name, data]) => ({ name, points: data.points }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
