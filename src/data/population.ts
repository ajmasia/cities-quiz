import data from "./population.json" with { type: "json" };

/** The year of every figure, on 1 July. */
export const POPULATION_YEAR = data.year;

/** The people of each country, by its code. docs/data.md says where they come from. */
export const population: Readonly<Record<string, number>> = data.people;
