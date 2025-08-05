export function getStartAndEndOfDay(
	date: Date | string | null = null,
	offsetDays: number = 0,
): {start: Date; end: Date} {
	const today =
		date instanceof Date ? date : typeof date === "string" ? new Date(date) : new Date();
	today.setHours(0, 0, 0, 0); // Устанавливаем время на начало текущего дня
	today.setDate(today.getDate() + offsetDays);

	const start = new Date(today);
	const end = new Date(today);
	end.setDate(end.getDate() + 1);

	return {start, end};
}
