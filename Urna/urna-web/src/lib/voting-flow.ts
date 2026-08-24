export function getPostVoteRoute(
  currentStageIndex: number,
  totalStages: number,
): string | null {
  return currentStageIndex + 1 >= totalStages ? "/agradecimento" : null;
}
