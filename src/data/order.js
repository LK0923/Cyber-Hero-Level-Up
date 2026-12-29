export function applyOptionOrder(level, order) {
  if (!order) return level;
  const optionIds = order.map((index) => level.optionIds[index]);
  const answerId = level.optionIds[level.answerIndex];
  return {
    ...level,
    options: order.map((index) => level.options[index]),
    optionIds,
    optionFeedback: order.map((index) => level.optionFeedback[index]),
    answerIndex: optionIds.indexOf(answerId),
  };
}
