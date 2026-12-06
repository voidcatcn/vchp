/** Vitest/happy-dom cannot drive cross-framework React islands; production browsers always use them. */
export const isTestRuntime = import.meta.env.MODE === "test";
