export const practiceIds = Array.from({length: 10}, (_, index) => index + 1);

export function nextPracticeIndex(answers) {
  return practiceIds.findIndex(id => !answers.some(answer => answer.levelId === id));
}

export function keepWins(answers) {
  return answers.filter(answer => answer.correct);
}
