interface Club {
	id: number;
	title: string;
	titleEn: string;
	logo: string;
	code: string;
	color: string;
	teamId: number;
}

interface Match {
	club: Club;
	homeGoals: number;
	awayGoals: number;
}

export interface Team {
	id: number;
	title: string;
	titleEn: string;
	logo: string;
	code: string;
	color: string;
	teamId: number;
	matches: Match[];
	c_games: number;
	c_games_vic: number;
	c_games_def: number;
	c_games_drw: number;
	c_goal_to: number;
	c_goal_from: number;
	c_goal_tf: number;
	c_point: number;
	c_form: string;
}

function getMatchPoints(teamA: Team, teamB: Team): {pointsA: number; pointsB: number} {
	const matchA = teamA.matches.find((match) => match.club.id === teamB.id);
	const matchB = teamB.matches.find((match) => match.club.id === teamA.id);

	let pointsA = 0;
	let pointsB = 0;

	if (matchA) {
		if (matchA.homeGoals > matchA.awayGoals) {
			pointsA += 3;
		} else if (matchA.homeGoals === matchA.awayGoals) {
			pointsA += 1;
			pointsB += 1;
		} else {
			pointsB += 3;
		}
	}

	if (matchB) {
		if (matchB.homeGoals > matchB.awayGoals) {
			pointsB += 3;
		} else if (matchB.homeGoals === matchB.awayGoals) {
			pointsA += 1;
			pointsB += 1;
		} else {
			pointsA += 3;
		}
	}

	return {pointsA, pointsB};
}

function getGoalDifference(
	teamA: Team,
	teamB: Team,
): {goalDifferenceA: number; goalDifferenceB: number} {
	const matchA = teamA.matches.find((match) => match.club.id === teamB.id);
	const matchB = teamB.matches.find((match) => match.club.id === teamA.id);

	let goalsScoredA = 0;
	let goalsConcededA = 0;
	let goalsScoredB = 0;
	let goalsConcededB = 0;

	if (matchA) {
		goalsScoredA += matchA.homeGoals;
		goalsConcededA += matchA.awayGoals;
		goalsScoredB += matchA.awayGoals;
		goalsConcededB += matchA.homeGoals;
	}

	if (matchB) {
		goalsScoredA += matchB.awayGoals;
		goalsConcededA += matchB.homeGoals;
		goalsScoredB += matchB.homeGoals;
		goalsConcededB += matchB.awayGoals;
	}

	const goalDifferenceA = goalsScoredA - goalsConcededA;
	const goalDifferenceB = goalsScoredB - goalsConcededB;

	return {goalDifferenceA, goalDifferenceB};
}

function compareMatches(teamA: Team, teamB: Team): number {
	const matchA = teamA.matches.find((match) => match.club.id === teamB.id);
	const matchB = teamB.matches.find((match) => match.club.id === teamA.id);

	if (matchA && matchB) {
		const goalsA = matchA.homeGoals + matchA.awayGoals;
		const goalsB = matchB.homeGoals + matchB.awayGoals;

		if (goalsA !== goalsB) {
			return goalsB - goalsA; // Больше голов - выше в списке
		}
	}

	return 0; // Если не найдены матчи или равные результаты
}

export function sortByPointsAndMatches(teams: Team[]): Team[] {
	return teams.sort((a, b) => {
		if (b.c_point !== a.c_point) {
			return b.c_point - a.c_point; // Сортировка по очкам
		}

		// Если очки равны, сортировать по результатам личных встреч
		const matchComparison = compareMatches(a, b);
		if (matchComparison !== 0) {
			return matchComparison;
		}

		// Если результаты личных встреч равны, сортировать по очкам в этих матчах
		const {pointsA, pointsB} = getMatchPoints(a, b);
		if (pointsA !== pointsB) {
			return pointsB - pointsA;
		}

		// Если очки в личных встречах равны, сортировать по разнице голов в личных встречах
		const {goalDifferenceA, goalDifferenceB} = getGoalDifference(a, b);
		if (goalDifferenceA !== goalDifferenceB) {
			return goalDifferenceB - goalDifferenceA;
		}

		// Если разница голов в личных встречах равна, сортировать по разнице голов по всем матчам
		const overallGoalDifferenceA = a.c_goal_to - a.c_goal_from;
		const overallGoalDifferenceB = b.c_goal_to - b.c_goal_from;
		if (overallGoalDifferenceA !== overallGoalDifferenceB) {
			return overallGoalDifferenceB - overallGoalDifferenceA;
		}

		// Если разница голов по всем матчам равна, сортировать по количеству голов
		if (b.c_goal_to !== a.c_goal_to) {
			return b.c_goal_to - a.c_goal_to;
		}

		// Если количество голов равно, сортировать по количеству побед
		return b.c_games_vic - a.c_games_vic;
	});
}
