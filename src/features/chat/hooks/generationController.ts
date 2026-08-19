let active: AbortController | null = null;

export function startGenerationController() {
  active?.abort();
  active = new AbortController();
  return active;
}

export function abortGeneration() {
  active?.abort();
}

export function clearGenerationController(controller: AbortController) {
  if (active === controller) active = null;
}
