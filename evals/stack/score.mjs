// Keep exact sequence comparisons visible even when the scenario permits bookkeeping.
export function evaluate({ expected, preparation = [], followUp = [] }, actions) {
  if (!Array.isArray(actions)) throw Error("Expected an action array");
  const matches = sequence => sequence.length === actions.length &&
    sequence.every((action, i) => actions[i] === action);
  const exact = matches(expected);
  const pass = exact || matches([...preparation, ...expected]) ||
    matches([...expected, ...followUp]);
  return { pass, exact };
}
