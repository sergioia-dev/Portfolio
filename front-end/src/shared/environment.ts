const variables = {
  OWNER_ID: import.meta.env.VITE_OWNER_ID,
  API_URL: import.meta.env.VITE_API_URL,
};

const missing = Object.entries(variables)
  .filter(([, value]) => !value)
  .map(([name]) => `VITE_${name}`);

if (missing.length > 0) {
  throw new Error(
    `Environment variables misconfigured, add them to front-end-2/.env :\n${missing
      .map((name) => ` - ${name}`)
      .join("\n")}`,
  );
}

export const { OWNER_ID, API_URL } = variables;
